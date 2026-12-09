<?php
/**
 * Registracija i potvrda e-maila (KORACI 5.3): /register, /verify-email, /resend-verification, /me.
 */

defined( 'ABSPATH' ) || exit;

const DOGSITTER_VERIFY_TTL = 48 * HOUR_IN_SECONDS;

/** Nov token: korisniku se sprema samo sha256 hash, u čistom obliku ide samo u e-mail. */
function dogsitter_issue_verification( $user ) {
	$token = bin2hex( random_bytes( 32 ) );
	update_user_meta( $user->ID, 'ds_verify_hash', hash( 'sha256', $token ) );
	update_user_meta( $user->ID, 'ds_verify_expires', time() + DOGSITTER_VERIFY_TTL );
	update_user_meta( $user->ID, 'ds_verify_sent', time() );
	dogsitter_send_verification_mail( $user, $token );
}

function dogsitter_is_logged_in_permission() {
	return is_user_logged_in() ? true : dogsitter_error( 'rest_forbidden', 'Anmeldung erforderlich.', 401 );
}

add_action( 'rest_api_init', function () {
	register_rest_route( 'dogsitter/v1', '/register', array(
		'methods'             => 'POST',
		'permission_callback' => '__return_true',
		'callback'            => function ( WP_REST_Request $req ) {
			$ok = array( 'success' => true, 'message' => 'Bitte prüfen Sie Ihr E-Mail-Postfach und bestätigen Sie Ihre Adresse.' );

			// Honeypot: Bots füllen das versteckte Feld `website`. Wir tun, als wäre alles gut.
			if ( '' !== trim( (string) $req->get_param( 'website' ) ) ) {
				return $ok;
			}
			$email = sanitize_email( (string) $req->get_param( 'email' ) );
			$pass  = (string) $req->get_param( 'password' );
			$name  = sanitize_text_field( (string) $req->get_param( 'name' ) );
			if ( ! is_email( $email ) ) {
				return dogsitter_error( 'invalid_email', 'Ungültige E-Mail-Adresse.', 400 );
			}
			if ( strlen( $pass ) < 8 || strlen( $pass ) > 200 ) {
				return dogsitter_error( 'invalid_password', 'Das Passwort muss mindestens 8 Zeichen haben.', 400 );
			}
			if ( '' === $name || mb_strlen( $name ) > 80 ) {
				return dogsitter_error( 'invalid_name', 'Bitte geben Sie Ihren Namen an.', 400 );
			}
			// Ist die Adresse schon registriert, antworten wir gleich (kein Hinweis, ob sie existiert).
			if ( email_exists( $email ) || username_exists( $email ) ) {
				return $ok;
			}
			$user_id = wp_insert_user( array(
				'user_login'   => $email,
				'user_email'   => $email,
				'user_pass'    => $pass,
				'display_name' => $name,
				'first_name'   => $name,
				'role'         => 'customer', // nikad iz zahtjeva
			) );
			if ( is_wp_error( $user_id ) ) {
				return dogsitter_error( 'register_failed', 'Registrierung nicht möglich.', 400 );
			}
			dogsitter_issue_verification( get_userdata( $user_id ) );
			return $ok;
		},
	) );

	register_rest_route( 'dogsitter/v1', '/verify-email', array(
		'methods'             => 'POST',
		'permission_callback' => '__return_true',
		'callback'            => function ( WP_REST_Request $req ) {
			$token = (string) $req->get_param( 'token' );
			$bad   = dogsitter_error( 'invalid_token', 'Der Link ist ungültig oder abgelaufen.', 400 );
			if ( ! preg_match( '/^[0-9a-f]{64}$/', $token ) ) {
				return $bad;
			}
			$users = get_users( array( 'meta_key' => 'ds_verify_hash', 'meta_value' => hash( 'sha256', $token ), 'number' => 1 ) );
			if ( ! $users ) {
				return $bad;
			}
			$user = $users[0];
			if ( (int) get_user_meta( $user->ID, 'ds_verify_expires', true ) < time() ) {
				return $bad;
			}
			update_user_meta( $user->ID, 'ds_email_verified', '1' );
			delete_user_meta( $user->ID, 'ds_verify_hash' );
			delete_user_meta( $user->ID, 'ds_verify_expires' );
			return array( 'success' => true );
		},
	) );

	register_rest_route( 'dogsitter/v1', '/resend-verification', array(
		'methods'             => 'POST',
		'permission_callback' => 'dogsitter_is_logged_in_permission',
		'callback'            => function () {
			$user = wp_get_current_user();
			if ( dogsitter_email_verified( $user ) ) {
				return array( 'success' => true, 'already_verified' => true );
			}
			// Najviše jedan e-mail u minuti.
			if ( time() - (int) get_user_meta( $user->ID, 'ds_verify_sent', true ) < MINUTE_IN_SECONDS ) {
				return dogsitter_error( 'too_many_requests', 'Bitte warten Sie eine Minute.', 429 );
			}
			dogsitter_issue_verification( $user );
			return array( 'success' => true );
		},
	) );

	register_rest_route( 'dogsitter/v1', '/me', array(
		'methods'             => 'GET',
		'permission_callback' => 'dogsitter_is_logged_in_permission',
		'callback'            => function () {
			$user = wp_get_current_user();
			return array(
				'id'             => $user->ID,
				'display_name'   => dogsitter_plain( $user->display_name ),
				'email'          => $user->user_email,
				'role'           => dogsitter_plan_role( $user ),
				'email_verified' => dogsitter_email_verified( $user ),
			);
		},
	) );
} );
