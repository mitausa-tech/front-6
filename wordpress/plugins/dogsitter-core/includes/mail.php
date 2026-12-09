<?php
/**
 * E-mailovi (de-AT). Lokalno (WP_ENVIRONMENT_TYPE = local) se e-mail ne šalje nego upisuje u
 * /tmp/wp-debug.log, jer plan još nema lokalni „mail catcher“ (KORACI, otvorene odluke).
 */

defined( 'ABSPATH' ) || exit;

add_filter( 'pre_wp_mail', function ( $return, $atts ) {
	if ( 'local' !== wp_get_environment_type() ) {
		return $return;
	}
	$to = is_array( $atts['to'] ) ? implode( ', ', $atts['to'] ) : $atts['to'];
	error_log( "[dogsitter mail] An: {$to} | Betreff: {$atts['subject']}\n{$atts['message']}\n[/dogsitter mail]" );
	return true;
}, 10, 2 );

/** Adresa frontenda (za linkove u e-mailovima). */
function dogsitter_frontend_url() {
	// U produkciji: DOGSITTER_FRONTEND_URL=https://<glavna domena> (okolina kontejnera).
	$url = getenv( 'DOGSITTER_FRONTEND_URL' ) ?: 'http://localhost:3000';
	return untrailingslashit( apply_filters( 'dogsitter_frontend_url', $url ) );
}

function dogsitter_send_mail( $to, $subject, $body ) {
	return wp_mail( $to, $subject, $body, array( 'Content-Type: text/plain; charset=UTF-8' ) );
}

/** E-mail s linkom za potvrdu adrese. */
function dogsitter_send_verification_mail( $user, $token ) {
	$link = dogsitter_frontend_url() . '/email-bestaetigen?token=' . rawurlencode( $token );
	$body = 'Hallo ' . dogsitter_plain( $user->display_name ) . ",\n\n"
		. "bitte bestätigen Sie Ihre E-Mail-Adresse über diesen Link (gültig für 48 Stunden):\n\n{$link}\n\n"
		. "Falls Sie sich nicht registriert haben, können Sie diese Nachricht ignorieren.\n";
	return dogsitter_send_mail( $user->user_email, 'Bitte bestätigen Sie Ihre E-Mail-Adresse', $body );
}

/** Vlasnici: stigao je novi upit. */
add_action( 'dogsitter_inquiry_created', function ( $inquiry_id ) {
	$post  = get_post( $inquiry_id );
	$owner = get_option( 'admin_email' );
	if ( ! $post || ! $owner ) {
		return;
	}
	$body = "Es ist eine neue Anfrage eingegangen:\n\n" . dogsitter_plain( $post->post_title ) . "\n"
		. 'Beginn: ' . dogsitter_format_dt( get_field( 'start_at', $inquiry_id ) ) . "\n"
		. 'Ende: ' . dogsitter_format_dt( get_field( 'end_at', $inquiry_id ) ) . "\n\n"
		. 'Im Dashboard ansehen: ' . dogsitter_frontend_url() . "/dashboard/anfragen\n";
	dogsitter_send_mail( $owner, 'Neue Anfrage', $body );
} );

/** Datum i vrijeme iz ACF-a (Y-m-d H:i:s) u de-AT obliku, bez pretvaranja vremenske zone. */
function dogsitter_format_dt( $value ) {
	$d = DateTimeImmutable::createFromFormat( 'Y-m-d H:i:s', (string) $value );
	return $d ? $d->format( 'd.m.Y, H:i' ) : (string) $value;
}

/** Iznos u centima kao „€ 9,00“ (de-AT). */
function dogsitter_format_price( $cents ) {
	return '€ ' . number_format( $cents / 100, 2, ',', '.' );
}

/** Vlasnici: kupac je otkazao upit. */
add_action( 'dogsitter_inquiry_cancelled', function ( $inquiry_id, $previous_status, $fee_cents = 0 ) {
	$post  = get_post( $inquiry_id );
	$owner = get_option( 'admin_email' );
	$user  = $post ? get_userdata( (int) $post->post_author ) : false;
	if ( ! $user || ! $owner ) {
		return;
	}
	$body = dogsitter_plain( $user->display_name ) . " ({$user->user_email}) hat eine Anfrage storniert:\n\n"
		. dogsitter_plain( $post->post_title ) . "\n"
		. 'Beginn: ' . dogsitter_format_dt( get_field( 'start_at', $inquiry_id ) ) . "\n"
		. 'Ende: ' . dogsitter_format_dt( get_field( 'end_at', $inquiry_id ) ) . "\n\n"
		. ( 'bestaetigt' === $previous_status ? 'Achtung: Dieser Termin war bereits bestätigt.' : 'Die Anfrage war noch nicht bestätigt.' ) . "\n"
		. ( $fee_cents > 0 ? 'Stornierung weniger als 24 Stunden vor dem Termin: Stornogebühr ' . dogsitter_format_price( $fee_cents ) . " (50 % des Preises).\n" : '' ) . "\n"
		. 'Im Dashboard ansehen: ' . dogsitter_frontend_url() . "/dashboard/anfragen\n";
	dogsitter_send_mail( $owner, 'Anfrage storniert', $body );
}, 10, 3 );

/** Kupcu: vlasnica je promijenila status upita. */
add_action( 'set_object_terms', function ( $object_id, $terms, $tt_ids, $taxonomy, $append, $old_tt_ids ) {
	if ( 'inquiry_status' !== $taxonomy || 'inquiry' !== get_post_type( $object_id ) || empty( $old_tt_ids ) ) {
		return; // novi upit (još bez statusa) ili druga vrsta zapisa
	}
	if ( ! array_diff( (array) $tt_ids, (array) $old_tt_ids ) && ! array_diff( (array) $old_tt_ids, (array) $tt_ids ) ) {
		return; // nije se promijenilo
	}
	if ( dogsitter_is_status_change_blocked( $old_tt_ids ) ) {
		return; // pokušaj promjene otkazanog upita: vraća se na „storniert“, kupcu se ništa ne šalje
	}
	$post = get_post( $object_id );
	$user = $post ? get_userdata( (int) $post->post_author ) : false;
	if ( ! $user || ( get_current_user_id() === $user->ID ) ) {
		return; // kupac sam je otkazao: njemu e-mail ne treba (vlasnici se šalje zasebno, vidi gore)
	}
	$term = wp_get_object_terms( $object_id, 'inquiry_status' );
	$name = $term && ! is_wp_error( $term ) ? $term[0]->name : '';
	$body = 'Hallo ' . dogsitter_plain( $user->display_name ) . ",\n\n"
		. 'der Status Ihrer Anfrage „' . dogsitter_plain( $post->post_title ) . "“ hat sich geändert: {$name}.\n\n"
		. 'Details finden Sie in Ihrem Konto: ' . dogsitter_frontend_url() . "/konto/anfragen\n";
	dogsitter_send_mail( $user->user_email, 'Ihre Anfrage: ' . $name, $body );
}, 10, 6 );

/** E-mail s linkom za novu lozinku (vrijedi 1 sat). */
function dogsitter_send_reset_mail( $user, $token ) {
	$link = dogsitter_frontend_url() . '/passwort-zuruecksetzen?token=' . rawurlencode( $token );
	$body = 'Hallo ' . dogsitter_plain( $user->display_name ) . ",\n\n"
		. "über diesen Link können Sie ein neues Passwort festlegen (gültig für 1 Stunde):\n\n{$link}\n\n"
		. "Falls Sie das nicht angefordert haben, können Sie diese Nachricht ignorieren. Ihr Passwort bleibt unverändert.\n";
	return dogsitter_send_mail( $user->user_email, 'Neues Passwort festlegen', $body );
}
