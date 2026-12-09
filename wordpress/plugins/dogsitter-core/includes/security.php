<?php
/**
 * Uloga `customer` i zaštita (KORACI 5.1).
 */

defined( 'ABSPATH' ) || exit;

/** Greška za REST odgovore. */
function dogsitter_error( $code, $message, $status ) {
	return new WP_Error( $code, $message, array( 'status' => $status ) );
}

/**
 * Tekst iz baze u običan tekst. WordPress sprema `&` kao `&amp;` u naslovima (kupci nemaju pravo `unfiltered_html`)
 * i u imenima korisnika (uvijek). API i e-mailovi vraćaju običan tekst; React ga ionako escapea.
 */
function dogsitter_plain( $text ) {
	return html_entity_decode( (string) $text, ENT_QUOTES | ENT_HTML5, 'UTF-8' );
}

const DOGSITTER_MAX_MAILS_PER_DAY = 5; // PRAVILO: najviše e-mailova dnevno po računu i vrsti (potvrda adrese, nova lozinka)

/** Ima li račun još slobodnih e-mailova danas? `$key` je meta ključ s vremenima slanja. */
function dogsitter_mail_quota_left( $user_id, $key ) {
	$recent = array_filter( (array) get_user_meta( $user_id, $key, true ), function ( $t ) {
		return (int) $t > time() - DAY_IN_SECONDS;
	} );
	return count( $recent ) < DOGSITTER_MAX_MAILS_PER_DAY;
}

/** Bilježi slanje e-maila (i briše zapise starije od 24 sata). */
function dogsitter_mail_quota_record( $user_id, $key ) {
	$recent   = array_filter( (array) get_user_meta( $user_id, $key, true ), function ( $t ) {
		return (int) $t > time() - DAY_IN_SECONDS;
	} );
	$recent[] = time();
	update_user_meta( $user_id, $key, array_values( $recent ) );
}

/** Je li korisnik kupac (uloga `customer`)? Uloga se čita samo iz baze, nikad iz zahtjeva. */
function dogsitter_is_customer( $user_id = 0 ) {
	$user = $user_id ? get_userdata( $user_id ) : wp_get_current_user();
	return $user && $user->exists() && in_array( 'customer', (array) $user->roles, true );
}

/** Uloga u planu: `owner` (administrator) ili `customer`. */
function dogsitter_plan_role( $user ) {
	if ( user_can( $user, 'manage_options' ) ) {
		return 'owner';
	}
	return in_array( 'customer', (array) $user->roles, true ) ? 'customer' : 'other';
}

// Uloga `customer`: samo `read`.
add_action( 'init', function () {
	if ( ! get_role( 'customer' ) ) {
		add_role( 'customer', 'Kunde', array( 'read' => true ) );
	}
} );

// Bez pristupa wp-adminu i bez admin trake (osim za administratora).
add_action( 'admin_init', function () {
	if ( ! wp_doing_ajax() && ! current_user_can( 'manage_options' ) ) {
		wp_safe_redirect( home_url( '/' ) );
		exit;
	}
} );
add_filter( 'show_admin_bar', function ( $show ) {
	return current_user_can( 'manage_options' ) ? $show : false;
} );

// Popis autora ne smije otkriti korisničko ime (/?author=1 → /author/admin).
add_action( 'template_redirect', function () {
	if ( is_author() ) {
		global $wp_query;
		$wp_query->set_404();
		status_header( 404 );
		nocache_headers();
	}
}, 1 ); // prije redirect_canonical (prioritet 10), koji bi preusmjerio na /author/<korisničko ime>

/**
 * REST zaštita. Radi se na `rest_pre_dispatch` (a ne uklanjanjem ruta) da odgovor bude
 * 401 za anonimne i 403 za prijavljene, a ne 404. Poredak ruta se normalizira (mala slova),
 * jer WordPress rute prepoznaje bez obzira na velika/mala slova.
 *
 * - /wp/v2/users*: samo administrator (inače je popis korisnika javan, a kupac bi mogao
 *   mijenjati vlastite podatke, npr. e-mail, u obilasku potvrde e-maila).
 * - /wp/v2/dog, inquiry, day_off: svi osim administratora smiju samo GET na popis
 *   (WordPress za njih vraća `[]`). Pojedinačni zapisi i pisanje idu preko dogsitter/v1/my/...
 *   (inače bi kupac preko svojeg zapisa vidio polja „samo owner“ u ključu `acf`).
 */
add_filter( 'rest_pre_dispatch', function ( $result, $server, $request ) {
	if ( null !== $result ) {
		return $result;
	}
	// CORS preflight (OPTIONS) nema podataka za prijavu; ne smije dobiti 401, inače preglednik blokira pravi zahtjev.
	if ( 'OPTIONS' === $request->get_method() ) {
		return $result;
	}
	$route = strtolower( rtrim( $request->get_route(), '/' ) );
	if ( current_user_can( 'manage_options' ) ) {
		return $result;
	}
	$status = is_user_logged_in() ? 403 : 401;
	// WP_REST_Response (a ne WP_Error): WordPress /batch/v1 ruši se (500) na WP_Error iz rest_pre_dispatch.
	$forbidden = new WP_REST_Response( array( 'code' => 'rest_forbidden', 'message' => 'Nicht erlaubt.', 'data' => array( 'status' => $status ) ), $status );

	if ( preg_match( '#^/wp/v2/users(/|$)#', $route ) ) {
		return $forbidden;
	}
	if ( preg_match( '#^/wp/v2/(dog|inquiry|day_off)(/.*)?$#', $route, $m ) ) {
		$samo_popis = ( 'GET' === $request->get_method() ) && '' === ( $m[2] ?? '' );
		if ( ! $samo_popis ) {
			return $forbidden;
		}
	}
	return $result;
}, 10, 3 );

/**
 * Otkazan upit („storniert“) je konačan: ne može se potvrditi, ni izravno ni zaobilazno preko drugog statusa.
 * 1) REST (dashboard): zahtjev se odbija s 409 prije ikakvog spremanja.
 * 2) Ostali putovi (wp-admin, WP-CLI): promjena se odmah vraća na „storniert“.
 */
function dogsitter_status_slugs( $inquiry_id ) {
	$slugs = wp_get_object_terms( $inquiry_id, 'inquiry_status', array( 'fields' => 'slugs' ) );
	return is_wp_error( $slugs ) ? array() : $slugs;
}

/** Je li se status mijenja s otkazanog upita (ili se upravo vraća takva promjena)? */
function dogsitter_is_status_change_blocked( $old_tt_ids ) {
	if ( ! empty( $GLOBALS['dogsitter_restoring_status'] ) ) {
		return true;
	}
	$cancelled = get_term_by( 'slug', 'storniert', 'inquiry_status' );
	return $cancelled && in_array( (int) $cancelled->term_taxonomy_id, array_map( 'intval', (array) $old_tt_ids ), true );
}

add_filter( 'rest_pre_insert_inquiry', function ( $prepared, $request ) {
	$id    = (int) ( $prepared->ID ?? 0 );
	$terms = $request->get_param( 'inquiry_status' );
	if ( ! $id || null === $terms || ! in_array( 'storniert', dogsitter_status_slugs( $id ), true ) ) {
		return $prepared;
	}
	$cancelled = get_term_by( 'slug', 'storniert', 'inquiry_status' );
	if ( $cancelled && array( (int) $cancelled->term_id ) === wp_parse_id_list( $terms ) ) {
		return $prepared; // status ostaje isti (npr. mijenja se samo napomena)
	}
	return dogsitter_error( 'inquiry_cancelled', 'Diese Anfrage wurde storniert und kann nicht mehr geändert werden.', 409 );
}, 10, 2 );

/**
 * PRAVILO (odlučeno 10.12.2026.): upit za uslugu koja traži upoznavanje ne može se potvrditi dok pas nema obavljeno upoznavanje
 * i „Passt zu Meda“ = ja (npr. kad je kupac u međuvremenu izmijenio psa i upoznavanje je poništeno). Provodi se na REST-u (dashboard).
 */
add_filter( 'rest_pre_insert_inquiry', function ( $prepared, $request ) {
	$id        = (int) ( $prepared->ID ?? 0 );
	$terms     = $request->get_param( 'inquiry_status' );
	$confirmed = get_term_by( 'slug', 'bestaetigt', 'inquiry_status' );
	if ( ! $id || null === $terms || ! $confirmed || ! in_array( (int) $confirmed->term_id, wp_parse_id_list( $terms ), true ) ) {
		return $prepared;
	}
	if ( in_array( 'bestaetigt', dogsitter_status_slugs( $id ), true ) ) {
		return $prepared; // već potvrđen: mijenja se samo nešto drugo
	}
	$service_id = (int) get_field( 'service', $id );
	$dog_id     = (int) get_field( 'dog', $id );
	if ( get_field( 'requires_meet_and_greet', $service_id ) && ( ! get_field( 'meet_and_greet_done', $dog_id ) || 'yes' !== get_field( 'compatible_with_meda', $dog_id ) ) ) {
		return dogsitter_error( 'meet_and_greet_required', 'Dieser Hund hat das Kennenlernen nicht (mehr) bestanden. Die Anfrage kann nicht bestätigt werden.', 409 );
	}
	return $prepared;
}, 11, 2 );

// Prioritet 5: prije slanja e-maila kupcu (mail.php, prioritet 10).
add_action( 'set_object_terms', function ( $object_id, $terms, $tt_ids, $taxonomy, $append, $old_tt_ids ) {
	if ( 'inquiry_status' !== $taxonomy || 'inquiry' !== get_post_type( $object_id ) ) {
		return;
	}
	$slugs = dogsitter_status_slugs( $object_id );
	// Kod dodavanja (`$append`) WordPress ne šalje stare vrijednosti, pa se gleda što je sada na zapisu.
	$cancelled = dogsitter_is_status_change_blocked( $old_tt_ids ) || ( $append && in_array( 'storniert', $slugs, true ) );
	if ( ! $cancelled || array( 'storniert' ) === $slugs ) {
		return; // nije otkazan ili nema što vraćati
	}
	$GLOBALS['dogsitter_restoring_status'] = true;
	wp_set_object_terms( $object_id, 'storniert', 'inquiry_status' );
	$GLOBALS['dogsitter_restoring_status'] = false;
}, 5, 6 );

/**
 * CORS: samo adresa frontenda (jezgra WordPressa inače odgovara bilo kojem `Origin`-u, uz credentials).
 * Zamjena za `rest_send_cors_headers`; zahtjevi s tuđih adresa ne dobivaju nikakva CORS zaglavlja.
 */
add_action( 'rest_api_init', function () {
	remove_filter( 'rest_pre_serve_request', 'rest_send_cors_headers' );
	add_filter( 'rest_pre_serve_request', function ( $value ) {
		header( 'Vary: Origin', false ); // predmemorije ne smiju miješati odgovore za različite Origin-e
		$origin = get_http_origin();
		$parts  = wp_parse_url( dogsitter_frontend_url() );
		$allowed = ( $parts['scheme'] ?? 'https' ) . '://' . ( $parts['host'] ?? '' ) . ( isset( $parts['port'] ) ? ':' . $parts['port'] : '' );
		if ( $origin && hash_equals( strtolower( $allowed ), strtolower( rtrim( $origin, '/' ) ) ) ) {
			header( 'Access-Control-Allow-Origin: ' . esc_url_raw( $origin ) );
			header( 'Access-Control-Allow-Methods: OPTIONS, GET, POST, PUT, PATCH, DELETE' );
			header( 'Access-Control-Allow-Credentials: true' );
			header( 'Access-Control-Expose-Headers: X-WP-Total, X-WP-TotalPages, Link' );
			header( 'Access-Control-Allow-Headers: Authorization, X-WP-Nonce, Content-Disposition, Content-MD5, Content-Type' );
		}
		return $value;
	} );
}, 15 );

// XML-RPC nije potreban (dodatna površina za napade na lozinke): xmlrpc.php ne odgovara ni na što, a „X-Pingback“ se ne šalje.
add_filter( 'xmlrpc_enabled', '__return_false' );
add_filter( 'wp_headers', function ( $headers ) {
	unset( $headers['X-Pingback'] );
	return $headers;
} );
if ( defined( 'XMLRPC_REQUEST' ) && XMLRPC_REQUEST ) {
	status_header( 403 );
	header( 'Content-Type: text/plain; charset=utf-8' );
	echo 'XML-RPC ist deaktiviert.';
	exit;
}

/**
 * Brisanje korisnika briše i njegove pse i upite (inače bi ostali osobni podaci bez vlasnika; GDPR).
 * Ako vlasnica u wp-adminu izričito odabere „sadržaj dodijeli drugome“ (`$reassign`), WordPress ga prebacuje na tog korisnika i ne diramo ga.
 */
add_action( 'delete_user', function ( $user_id, $reassign = null ) {
	if ( null !== $reassign && 0 !== (int) $reassign ) {
		return;
	}
	$ids = get_posts( array(
		'post_type'   => array( 'dog', 'inquiry' ),
		'post_status' => 'any',
		'author'      => (int) $user_id,
		'numberposts' => -1,
		'fields'      => 'ids',
	) );
	foreach ( $ids as $id ) {
		wp_delete_post( $id, true );
	}
}, 10, 2 );

/**
 * wp-login.php (javno na WordPress adresi) ne smije otkrivati postoji li račun:
 * - neuspjela prijava ima uvijek isti tekst,
 * - „Passwort vergessen“ za nepoznatu adresu ide na istu stranicu „E-Mail prüfen“ kao za poznatu.
 */
add_filter( 'login_errors', function () {
	return 'Anmeldedaten sind nicht korrekt.';
} );
add_action( 'lostpassword_post', function ( $errors, $user_data ) {
	if ( ! $user_data ) {
		wp_safe_redirect( '/wp-login.php?checkemail=confirm' );
		exit;
	}
}, 10, 2 );
