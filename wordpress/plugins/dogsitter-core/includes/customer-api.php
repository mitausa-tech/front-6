<?php
/**
 * Što kupac smije: psi, upiti i dostupnost (KORACI 5.4). Sve ide kroz dogsitter/v1, a ne /wp/v2.
 *
 * Pravila koja PLAN 2.3 ne propisuje (ograničenja količine itd.) označena su s „PRAVILO“
 * i navedena u izvješću faze 5, da ih vlasnica može odbiti.
 */

defined( 'ABSPATH' ) || exit;

const DOGSITTER_MAX_DOGS         = 10;  // PRAVILO: najviše pasa po kupcu
const DOGSITTER_MAX_OPEN_INQUIRY = 10;  // PRAVILO: najviše otvorenih (neu) upita po kupcu
const DOGSITTER_MAX_RANGE_DAYS   = 60;  // PRAVILO: najdulji upit u danima
const DOGSITTER_MAX_TEXT         = 2000;
const DOGSITTER_FREE_CANCEL_HOURS = 24;     // PRAVILO (odlučeno 10.12.2026.): potvrđeni termin kupac može otkazati besplatno najkasnije 24 h prije početka
const DOGSITTER_LATE_CANCEL_PERCENT = 50;   // PRAVILO (odlučeno 10.12.2026.): kasnije otkazivanje = 50 % cijene
const DOGSITTER_MAX_INQUIRIES_PER_DAY = 20; // PRAVILO: najviše novih upita po kupcu u 24 sata (svaki šalje e-mail vlasnici)

function dogsitter_customer_permission() {
	if ( ! is_user_logged_in() ) {
		return dogsitter_error( 'rest_forbidden', 'Anmeldung erforderlich.', 401 );
	}
	return dogsitter_is_customer() ? true : dogsitter_error( 'rest_forbidden', 'Nur für Kundenkonten.', 403 );
}

/* ------------------------------------------------------------------ psi */

/** Pas kupca ili null (drugi kupac i nepostojeći zapis izgledaju isto: bez curenja podataka). */
function dogsitter_get_own( $id, $post_type ) {
	$post = get_post( (int) $id );
	if ( ! $post || $post->post_type !== $post_type || (int) $post->post_author !== get_current_user_id() || 'private' !== $post->post_status ) {
		return null;
	}
	return $post;
}

/** Podaci psa za kupca. Polje `owner_notes` se NIKAD ne vraća. */
function dogsitter_dog_out( $post ) {
	$size = wp_get_object_terms( $post->ID, 'dog_size', array( 'fields' => 'slugs' ) );
	return array(
		'id'                   => $post->ID,
		'name'                 => dogsitter_plain( $post->post_title ),
		'birth_year'           => ( $v = get_field( 'birth_year', $post->ID ) ) ? (int) $v : null,
		'breed'                => (string) get_field( 'breed', $post->ID ),
		'sex'                  => (string) get_field( 'sex', $post->ID ),
		'neutered'             => (bool) get_field( 'neutered', $post->ID ),
		'size'                 => is_wp_error( $size ) || ! $size ? '' : $size[0],
		'vaccinated_until'     => (string) get_field( 'vaccinated_until', $post->ID ),
		'health_notes'         => (string) get_field( 'health_notes', $post->ID ),
		'behavior_notes'       => (string) get_field( 'behavior_notes', $post->ID ),
		'meet_and_greet_done'  => (bool) get_field( 'meet_and_greet_done', $post->ID ),
		'compatible_with_meda' => (string) ( get_field( 'compatible_with_meda', $post->ID ) ?: 'pending' ),
	);
}

/** Podaci psa koje unosi kupac, kako su spremljeni (za usporedbu prije i poslije spremanja). */
function dogsitter_dog_customer_data( $post_id ) {
	$data = dogsitter_dog_out( get_post( $post_id ) );
	unset( $data['id'], $data['meet_and_greet_done'], $data['compatible_with_meda'] );
	// Drukčiji prijelomi redaka, rubni razmaci ili HTML entiteti (npr. nakon izmjene u wp-adminu) nisu izmjena.
	return array_map( function ( $v ) {
		return is_string( $v ) ? trim( str_replace( "\r\n", "\n", dogsitter_plain( $v ) ) ) : $v;
	}, $data );
}

/**
 * Upoznavanje vrijedi samo za podatke koje je vlasnica vidjela, pa ga svaka izmjena kupca poništava.
 * Ocjena „no“ ostaje: ona nije odobrenje.
 */
function dogsitter_reset_approval( $post_id ) {
	update_field( 'field_meet_and_greet_done', 0, $post_id );
	if ( 'yes' === get_field( 'compatible_with_meda', $post_id ) ) {
		update_field( 'field_compatible_with_meda', 'pending', $post_id );
	}
}

/**
 * Provjerava i sprema polja psa koja kupac smije mijenjati. Polja „samo owner“
 * (meet_and_greet_done, compatible_with_meda, owner_notes) se ignoriraju.
 * Prvo se provjere sva polja, pa se tek onda sprema (odbijen zahtjev ne mijenja ništa).
 * Vraća WP_Error ili true.
 */
function dogsitter_save_dog( $post_id, WP_REST_Request $req, $is_new ) {
	$p = $req->get_json_params();
	if ( ! is_array( $p ) ) {
		$p = $req->get_body_params();
	}
	$has = function ( $k ) use ( $p ) {
		return array_key_exists( $k, $p );
	};
	$fields = array();
	$name   = null;
	$size   = null;

	if ( $has( 'name' ) || $is_new ) {
		$name = sanitize_text_field( (string) ( $p['name'] ?? '' ) );
		if ( '' === $name || mb_strlen( $name ) > 60 ) {
			return dogsitter_error( 'invalid_name', 'Bitte geben Sie einen Namen an (max. 60 Zeichen).', 400 );
		}
	}
	// Prazna vrijednost briše neobavezno polje (godina, cijepljenje, veličina); izostavljeno polje ostaje kako jest.
	$is_empty = function ( $k ) use ( $p ) {
		return '' === $p[ $k ] || null === $p[ $k ];
	};
	if ( $has( 'birth_year' ) ) {
		if ( $is_empty( 'birth_year' ) ) {
			$fields['field_birth_year'] = '';
		} else {
			$y = (int) $p['birth_year'];
			if ( $y < 1990 || $y > (int) gmdate( 'Y' ) ) {
				return dogsitter_error( 'invalid_birth_year', 'Ungültiges Geburtsjahr.', 400 );
			}
			$fields['field_birth_year'] = $y;
		}
	}
	if ( $has( 'breed' ) ) {
		$fields['field_breed'] = mb_substr( sanitize_text_field( (string) $p['breed'] ), 0, 80 );
	}
	if ( $has( 'sex' ) ) {
		if ( ! in_array( $p['sex'], array( 'male', 'female' ), true ) ) {
			return dogsitter_error( 'invalid_sex', 'Ungültiges Geschlecht.', 400 );
		}
		$fields['field_sex'] = $p['sex'];
	}
	if ( $has( 'neutered' ) ) {
		$fields['field_neutered'] = filter_var( $p['neutered'], FILTER_VALIDATE_BOOLEAN ) ? 1 : 0;
	}
	if ( $has( 'vaccinated_until' ) ) {
		if ( $is_empty( 'vaccinated_until' ) ) {
			$fields['field_vaccinated_until'] = '';
		} else {
			$d = DateTimeImmutable::createFromFormat( '!Y-m-d', (string) $p['vaccinated_until'] );
			if ( ! $d || $d->format( 'Y-m-d' ) !== $p['vaccinated_until'] ) {
				return dogsitter_error( 'invalid_date', 'Ungültiges Datum (JJJJ-MM-TT).', 400 );
			}
			$fields['field_vaccinated_until'] = $d->format( 'Ymd' ); // ACF sprema datum kao Ymd
		}
	}
	foreach ( array( 'health_notes', 'behavior_notes' ) as $k ) {
		if ( $has( $k ) ) {
			$t = sanitize_textarea_field( (string) $p[ $k ] );
			if ( mb_strlen( $t ) > DOGSITTER_MAX_TEXT ) {
				return dogsitter_error( 'text_too_long', 'Text zu lang.', 400 );
			}
			$fields[ 'field_' . $k ] = $t;
		}
	}
	if ( $has( 'size' ) ) {
		if ( $is_empty( 'size' ) ) {
			$size = ''; // briše veličinu
		} elseif ( ! in_array( $p['size'], array( 'klein', 'mittel', 'gross' ), true ) ) {
			return dogsitter_error( 'invalid_size', 'Ungültige Größe.', 400 );
		} else {
			$size = $p['size'];
		}
	}

	$before = $is_new ? null : dogsitter_dog_customer_data( $post_id );
	if ( null !== $name ) {
		wp_update_post( array( 'ID' => $post_id, 'post_title' => $name ) );
	}
	if ( null !== $size ) {
		wp_set_object_terms( $post_id, '' === $size ? array() : $size, 'dog_size' );
	}
	foreach ( $fields as $key => $value ) {
		update_field( $key, $value, $post_id );
	}
	if ( ! $is_new && dogsitter_dog_customer_data( $post_id ) !== $before ) {
		dogsitter_reset_approval( $post_id );
	}
	return true;
}

/* --------------------------------------------------------------- datumi */

/** Čita datum i vrijeme u vremenskoj zoni stranice; null ako je nevaljano. */
function dogsitter_parse_dt( $value ) {
	if ( ! is_string( $value ) ) {
		return null;
	}
	foreach ( array( 'Y-m-d H:i:s', 'Y-m-d H:i', 'Y-m-d\TH:i:s', 'Y-m-d\TH:i' ) as $format ) {
		$d = DateTimeImmutable::createFromFormat( '!' . $format, $value, wp_timezone() );
		$e = DateTimeImmutable::getLastErrors();
		if ( $d && ( ! $e || ( 0 === $e['warning_count'] && 0 === $e['error_count'] ) ) ) {
			return $d;
		}
	}
	return null;
}

/** Neradni dani kao popis [od, do] ('Y-m-d'). */
function dogsitter_day_off_ranges() {
	$ids    = get_posts( array( 'post_type' => 'day_off', 'post_status' => 'private', 'numberposts' => 500, 'fields' => 'ids' ) );
	$ranges = array();
	foreach ( $ids as $id ) {
		$from = get_field( 'date_from', $id );
		$to   = get_field( 'date_to', $id ) ?: $from;
		if ( $from ) {
			$ranges[] = array( $from, $to );
		}
	}
	return $ranges;
}

/** Popis dana ('Y-m-d') od $from do $to uključivo. */
function dogsitter_days( $from, $to ) {
	$days = array();
	$d    = new DateTimeImmutable( $from, wp_timezone() );
	$end  = new DateTimeImmutable( $to, wp_timezone() );
	while ( $d <= $end && count( $days ) < 400 ) {
		$days[] = $d->format( 'Y-m-d' );
		$d      = $d->modify( '+1 day' );
	}
	return $days;
}

/**
 * Procjena cijene upita u centima (ista pravila kao `src/utils/estimate.js`): sat = započeti sati; dan = kalendarski dani;
 * noć = broj noći (najmanje 1); posjet = jedan po kalendarskom danu. 0 kad se ne može izračunati (npr. besplatno upoznavanje).
 */
function dogsitter_estimate_cents( $inquiry_id ) {
	$price = (int) get_field( 'price_cents_snapshot', $inquiry_id );
	$start = dogsitter_parse_dt( (string) get_field( 'start_at', $inquiry_id ) );
	$end   = dogsitter_parse_dt( (string) get_field( 'end_at', $inquiry_id ) ) ?: $start;
	$unit  = wp_get_object_terms( (int) get_field( 'service', $inquiry_id ), 'price_unit', array( 'fields' => 'slugs' ) );
	if ( $price <= 0 || ! $start || ! $end || $end < $start || is_wp_error( $unit ) || ! $unit ) {
		return 0;
	}
	$days = (int) $start->setTime( 0, 0 )->diff( $end->setTime( 0, 0 ) )->days + 1;
	switch ( $unit[0] ) {
		case 'stunde':
			return max( 1, (int) ceil( ( $end->getTimestamp() - $start->getTimestamp() ) / HOUR_IN_SECONDS ) ) * $price;
		case 'tag':
		case 'besuch':
			return $days * $price;
		case 'nacht':
			return max( 1, $days - 1 ) * $price;
		default:
			return 0;
	}
}

/** Naknada (u centima) da se potvrđeni termin otkaže sada: 50 % procjene cijene ako početak za manje od 24 h, inače 0. */
function dogsitter_cancel_fee_now_cents( $inquiry_id ) {
	$start = dogsitter_parse_dt( (string) get_field( 'start_at', $inquiry_id ) );
	if ( ! $start ) {
		return 0;
	}
	$limit = new DateTimeImmutable( '+' . DOGSITTER_FREE_CANCEL_HOURS . ' hours', wp_timezone() );
	return $start < $limit ? (int) round( dogsitter_estimate_cents( $inquiry_id ) * DOGSITTER_LATE_CANCEL_PERCENT / 100 ) : 0;
}

function dogsitter_inquiry_out( $post ) {
	$st = wp_get_object_terms( $post->ID, 'inquiry_status', array( 'fields' => 'slugs' ) );
	return array(
		'id'                   => $post->ID,
		'dog_id'               => (int) get_field( 'dog', $post->ID ),
		'service_id'           => (int) get_field( 'service', $post->ID ),
		'service_key'          => (string) get_field( 'service_key', (int) get_field( 'service', $post->ID ) ),
		'start_at'             => (string) get_field( 'start_at', $post->ID ),
		'end_at'               => (string) get_field( 'end_at', $post->ID ),
		'message'              => (string) get_field( 'message', $post->ID ),
		'status'               => is_wp_error( $st ) || ! $st ? '' : $st[0],
		'price_cents_snapshot' => (int) get_field( 'price_cents_snapshot', $post->ID ),
		// Naknada koju kupac plaća ako sada otkaže potvrđeni termin (samo dok je potvrđen i nije počeo) i naknada već zabilježena pri otkazivanju.
		'cancel_fee_now_cents' => ( ! is_wp_error( $st ) && $st && 'bestaetigt' === $st[0] ) ? dogsitter_cancel_fee_now_cents( $post->ID ) : 0,
		'cancellation_fee_cents' => (int) get_field( 'cancellation_fee_cents', $post->ID ),
		'created_at'           => get_post_time( 'Y-m-d H:i:s', false, $post ),
	);
}

/* ----------------------------------------------------------------- rute */

add_action( 'rest_api_init', function () {
	$perm = 'dogsitter_customer_permission';

	register_rest_route( 'dogsitter/v1', '/my/dogs', array(
		array(
			'methods' => 'GET', 'permission_callback' => $perm,
			'callback' => function () {
				$posts = get_posts( array( 'post_type' => 'dog', 'post_status' => 'private', 'author' => get_current_user_id(), 'numberposts' => 100, 'orderby' => 'title', 'order' => 'ASC' ) );
				return array_map( 'dogsitter_dog_out', $posts );
			},
		),
		array(
			'methods' => 'POST', 'permission_callback' => $perm,
			'callback' => function ( WP_REST_Request $req ) {
				$count = count( get_posts( array( 'post_type' => 'dog', 'post_status' => 'private', 'author' => get_current_user_id(), 'numberposts' => DOGSITTER_MAX_DOGS + 1, 'fields' => 'ids' ) ) );
				if ( $count >= DOGSITTER_MAX_DOGS ) {
					return dogsitter_error( 'too_many_dogs', 'Maximale Anzahl an Hunden erreicht.', 409 );
				}
				$id = wp_insert_post( array( 'post_type' => 'dog', 'post_status' => 'private', 'post_title' => 'Hund', 'post_author' => get_current_user_id() ), true );
				if ( is_wp_error( $id ) ) {
					return dogsitter_error( 'create_failed', 'Speichern nicht möglich.', 500 );
				}
				$ok = dogsitter_save_dog( $id, $req, true );
				if ( is_wp_error( $ok ) ) {
					wp_delete_post( $id, true );
					return $ok;
				}
				return new WP_REST_Response( dogsitter_dog_out( get_post( $id ) ), 201 );
			},
		),
	) );

	register_rest_route( 'dogsitter/v1', '/my/dogs/(?P<id>\d+)', array(
		'methods' => 'PUT', 'permission_callback' => $perm,
		'callback' => function ( WP_REST_Request $req ) {
			$post = dogsitter_get_own( $req['id'], 'dog' );
			if ( ! $post ) {
				return dogsitter_error( 'not_found', 'Nicht gefunden.', 404 );
			}
			$ok = dogsitter_save_dog( $post->ID, $req, false );
			return is_wp_error( $ok ) ? $ok : dogsitter_dog_out( get_post( $post->ID ) );
		},
	) );

	register_rest_route( 'dogsitter/v1', '/my/inquiries', array(
		array(
			'methods' => 'GET', 'permission_callback' => $perm,
			'callback' => function () {
				$posts = get_posts( array( 'post_type' => 'inquiry', 'post_status' => 'private', 'author' => get_current_user_id(), 'numberposts' => 200, 'orderby' => 'date', 'order' => 'DESC' ) );
				return array_map( 'dogsitter_inquiry_out', $posts );
			},
		),
		array(
			'methods' => 'POST', 'permission_callback' => $perm,
			'callback' => 'dogsitter_create_inquiry',
		),
	) );

	register_rest_route( 'dogsitter/v1', '/my/inquiries/(?P<id>\d+)/cancel', array(
		'methods' => 'POST', 'permission_callback' => $perm,
		'callback' => function ( WP_REST_Request $req ) {
			$post = dogsitter_get_own( $req['id'], 'inquiry' );
			if ( ! $post ) {
				return dogsitter_error( 'not_found', 'Nicht gefunden.', 404 );
			}
			$st = wp_get_object_terms( $post->ID, 'inquiry_status', array( 'fields' => 'slugs' ) );
			// PRAVILO: otkazati se može samo upit sa statusom neu ili bestaetigt.
			if ( is_wp_error( $st ) || ! $st || ! in_array( $st[0], array( 'neu', 'bestaetigt' ), true ) ) {
				return dogsitter_error( 'not_cancellable', 'Diese Anfrage kann nicht storniert werden.', 409 );
			}
			// PRAVILO: potvrđeni termin koji je već počeo više se ne može otkazati (otvoreni upit može, da ne ostane među „otvorenima“).
			if ( 'bestaetigt' === $st[0] ) {
				$start = dogsitter_parse_dt( (string) get_field( 'start_at', $post->ID ) );
				if ( $start && $start <= new DateTimeImmutable( 'now', wp_timezone() ) ) {
					return dogsitter_error( 'appointment_past', 'Dieser Termin hat bereits begonnen und kann nicht mehr storniert werden.', 409 );
				}
			}
			// PRAVILO: potvrđeni termin otkazan za manje od 24 h unaprijed ima naknadu od 50 % (vlasnica je može izmijeniti).
			$fee = 'bestaetigt' === $st[0] ? dogsitter_cancel_fee_now_cents( $post->ID ) : 0;
			// Sučelje šalje iznos koji je kupac vidio; ako je u međuvremenu prešla granica od 24 h, naknada se ne naplaćuje bez novog pristanka.
			$expected = $req->get_param( 'expected_fee_cents' );
			if ( null !== $expected && $fee > (int) $expected ) {
				return dogsitter_error( 'cancel_fee_changed', 'Die Stornogebühr hat sich geändert.', 409 );
			}
			if ( $fee > 0 ) {
				update_field( 'field_cancellation_fee_cents', $fee, $post->ID );
			}
			wp_set_object_terms( $post->ID, 'storniert', 'inquiry_status' );
			do_action( 'dogsitter_inquiry_cancelled', $post->ID, $st[0], $fee );
			return dogsitter_inquiry_out( get_post( $post->ID ) );
		},
	) );

	// Javno: samo datumi, bez ikakvih osobnih podataka ili ID-jeva.
	register_rest_route( 'dogsitter/v1', '/availability', array(
		'methods' => 'GET', 'permission_callback' => '__return_true',
		'callback' => function ( WP_REST_Request $req ) {
			$from = DateTimeImmutable::createFromFormat( '!Y-m-d', (string) $req->get_param( 'from' ) );
			$to   = DateTimeImmutable::createFromFormat( '!Y-m-d', (string) $req->get_param( 'to' ) );
			if ( ! $from || ! $to || $to < $from || $from->diff( $to )->days > 366 ) {
				return dogsitter_error( 'invalid_range', 'Ungültiger Zeitraum (from/to als JJJJ-MM-TT, max. 366 Tage).', 400 );
			}
			$f = $from->format( 'Y-m-d' );
			$t = $to->format( 'Y-m-d' );
			$in_range = function ( $days ) use ( $f, $t ) {
				return array_values( array_unique( array_filter( $days, function ( $d ) use ( $f, $t ) {
					return $d >= $f && $d <= $t;
				} ) ) );
			};
			$off = array();
			foreach ( dogsitter_day_off_ranges() as $r ) {
				$off = array_merge( $off, dogsitter_days( $r[0], $r[1] ) );
			}
			$booked = array();
			$ids    = get_posts( array( 'post_type' => 'inquiry', 'post_status' => 'private', 'numberposts' => 500, 'fields' => 'ids',
				'tax_query' => array( array( 'taxonomy' => 'inquiry_status', 'field' => 'slug', 'terms' => 'bestaetigt' ) ) ) );
			foreach ( $ids as $id ) {
				$s = get_field( 'start_at', $id );
				$e = get_field( 'end_at', $id ) ?: $s;
				if ( $s ) {
					$booked = array_merge( $booked, dogsitter_days( substr( $s, 0, 10 ), substr( $e, 0, 10 ) ) );
				}
			}
			$off = $in_range( $off );
			$booked = $in_range( $booked );
			sort( $off );
			sort( $booked );
			return array( 'from' => $f, 'to' => $t, 'days_off' => $off, 'booked' => $booked );
		},
	) );
} );

/* --------------------------------------------- POST /my/inquiries (PLAN 2.3) */

function dogsitter_create_inquiry( WP_REST_Request $req ) {
	$user = wp_get_current_user();

	// 1. e-mail mora biti potvrđen
	if ( ! dogsitter_email_verified( $user ) ) {
		return dogsitter_error( 'email_not_verified', 'Bitte bestätigen Sie zuerst Ihre E-Mail-Adresse.', 403 );
	}
	$p = $req->get_json_params();
	if ( ! is_array( $p ) ) {
		$p = $req->get_body_params();
	}

	// 2. pas pripada prijavljenom kupcu
	$dog = dogsitter_get_own( $p['dog_id'] ?? 0, 'dog' );
	if ( ! $dog ) {
		return dogsitter_error( 'invalid_dog', 'Hund nicht gefunden.', 400 );
	}

	// 3. usluga postoji i aktivna je
	$service = get_post( (int) ( $p['service_id'] ?? 0 ) );
	if ( ! $service || 'service' !== $service->post_type || 'publish' !== $service->post_status || ! get_field( 'is_active', $service->ID ) ) {
		return dogsitter_error( 'invalid_service', 'Leistung nicht verfügbar.', 400 );
	}
	$service_key = (string) get_field( 'service_key', $service->ID );

	// 4. osim upoznavanja, pas mora imati obavljeno upoznavanje i biti kompatibilan s Medom
	if ( 'MEET_AND_GREET' !== $service_key ) {
		if ( ! get_field( 'meet_and_greet_done', $dog->ID ) || 'yes' !== get_field( 'compatible_with_meda', $dog->ID ) ) {
			return dogsitter_error( 'meet_and_greet_required', 'Zuerst ist ein Kennenlerntermin mit Meda nötig.', 409 );
		}
	}

	// 5. datumi: valjani, u budućnosti, ne na neradni dan
	$start = dogsitter_parse_dt( $p['start_at'] ?? null );
	$end   = isset( $p['end_at'] ) && '' !== $p['end_at'] ? dogsitter_parse_dt( $p['end_at'] ) : $start; // PRAVILO: end_at nije obavezan
	if ( ! $start || ! $end || $end < $start ) {
		return dogsitter_error( 'invalid_dates', 'Ungültiger Zeitraum.', 400 );
	}
	if ( $start <= new DateTimeImmutable( 'now', wp_timezone() ) ) {
		return dogsitter_error( 'dates_in_past', 'Der Beginn muss in der Zukunft liegen.', 400 );
	}
	if ( $start->diff( $end )->days > DOGSITTER_MAX_RANGE_DAYS ) {
		return dogsitter_error( 'range_too_long', 'Zeitraum zu lang.', 400 );
	}
	$request_days = dogsitter_days( $start->format( 'Y-m-d' ), $end->format( 'Y-m-d' ) );
	foreach ( dogsitter_day_off_ranges() as $r ) {
		if ( array_intersect( $request_days, dogsitter_days( $r[0], $r[1] ) ) ) {
			return dogsitter_error( 'day_off', 'An diesem Tag ist leider nicht möglich.', 409 );
		}
	}
	$message = sanitize_textarea_field( (string) ( $p['message'] ?? '' ) );
	if ( mb_strlen( $message ) > DOGSITTER_MAX_TEXT ) {
		return dogsitter_error( 'text_too_long', 'Text zu lang.', 400 );
	}
	$open = get_posts( array( 'post_type' => 'inquiry', 'post_status' => 'private', 'author' => $user->ID, 'numberposts' => DOGSITTER_MAX_OPEN_INQUIRY + 1, 'fields' => 'ids',
		'tax_query' => array( array( 'taxonomy' => 'inquiry_status', 'field' => 'slug', 'terms' => 'neu' ) ) ) );
	if ( count( $open ) >= DOGSITTER_MAX_OPEN_INQUIRY ) { // PRAVILO
		return dogsitter_error( 'too_many_open_inquiries', 'Zu viele offene Anfragen.', 409 );
	}
	// PRAVILO: ograničenje u 24 sata (računaju se i otkazani upiti, pa ograničava i slanje i otkazivanje).
	$recent = get_posts( array( 'post_type' => 'inquiry', 'post_status' => array( 'private', 'trash' ), 'author' => $user->ID, 'numberposts' => DOGSITTER_MAX_INQUIRIES_PER_DAY, 'fields' => 'ids',
		'date_query' => array( array( 'column' => 'post_date_gmt', 'after' => '24 hours ago' ) ) ) );
	if ( count( $recent ) >= DOGSITTER_MAX_INQUIRIES_PER_DAY ) {
		return dogsitter_error( 'too_many_inquiries', 'Zu viele Anfragen in kurzer Zeit. Bitte versuchen Sie es morgen erneut.', 429 );
	}

	// 6. spremi: private, status neu, cijena u trenutku upita
	$id = wp_insert_post( array(
		'post_type'   => 'inquiry',
		'post_status' => 'private',
		'post_author' => $user->ID,
		'post_title'  => $service->post_title . ' – ' . $dog->post_title,
	), true );
	if ( is_wp_error( $id ) ) {
		return dogsitter_error( 'create_failed', 'Speichern nicht möglich.', 500 );
	}
	update_field( 'field_dog', $dog->ID, $id );
	update_field( 'field_service', $service->ID, $id );
	update_field( 'field_start_at', $start->format( 'Y-m-d H:i:s' ), $id );
	update_field( 'field_end_at', $end->format( 'Y-m-d H:i:s' ), $id );
	update_field( 'field_message', $message, $id );
	update_field( 'field_price_cents_snapshot', (int) get_field( 'price_cents', $service->ID ), $id );
	wp_set_object_terms( $id, 'neu', 'inquiry_status' );

	do_action( 'dogsitter_inquiry_created', $id );
	return new WP_REST_Response( dogsitter_inquiry_out( get_post( $id ) ), 201 );
}
