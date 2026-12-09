<?php
/**
 * „Passwort vergessen“ (vlastiti tok, KORACI 7.2): /forgot-password i /reset-password.
 * Token: 32 slučajna bajta, u bazi samo sha256, vrijedi 1 sat i samo jednom.
 * Odgovor na /forgot-password je uvijek isti (ne otkriva postoji li adresa).
 * Nakon promjene lozinke stari JWT-ovi prestaju vrijediti (vidi jwt.php).
 */

defined( 'ABSPATH' ) || exit;

const DOGSITTER_RESET_TTL = HOUR_IN_SECONDS;

add_action( 'rest_api_init', function () {
	register_rest_route( 'dogsitter/v1', '/forgot-password', array(
		'methods'             => 'POST',
		'permission_callback' => '__return_true',
		'callback'            => function ( WP_REST_Request $req ) {
			$ok    = array( 'success' => true, 'message' => 'Falls ein Konto mit dieser Adresse existiert, haben wir Ihnen einen Link geschickt.' );
			$email = sanitize_email( (string) $req->get_param( 'email' ) );
			$user  = is_email( $email ) ? get_user_by( 'email', $email ) : false;
			// Samo kupci (vlasnica mijenja lozinku u WordPressu); najviše jedan e-mail u minuti po računu.
			if ( ! $user || ! in_array( 'customer', (array) $user->roles, true ) ) {
				return $ok;
			}
			if ( time() - (int) get_user_meta( $user->ID, 'ds_reset_sent', true ) < MINUTE_IN_SECONDS || ! dogsitter_mail_quota_left( $user->ID, 'ds_reset_log' ) ) {
				return $ok;
			}
			$token = bin2hex( random_bytes( 32 ) );
			update_user_meta( $user->ID, 'ds_reset_hash', hash( 'sha256', $token ) );
			update_user_meta( $user->ID, 'ds_reset_expires', time() + DOGSITTER_RESET_TTL );
			update_user_meta( $user->ID, 'ds_reset_sent', time() );
			dogsitter_mail_quota_record( $user->ID, 'ds_reset_log' );
			dogsitter_send_reset_mail( $user, $token );
			return $ok;
		},
	) );

	register_rest_route( 'dogsitter/v1', '/reset-password', array(
		'methods'             => 'POST',
		'permission_callback' => '__return_true',
		'callback'            => function ( WP_REST_Request $req ) {
			$token = (string) $req->get_param( 'token' );
			$pass  = (string) $req->get_param( 'password' );
			$bad   = dogsitter_error( 'invalid_token', 'Der Link ist ungültig oder abgelaufen.', 400 );
			if ( ! preg_match( '/^[0-9a-f]{64}$/', $token ) ) {
				return $bad;
			}
			$users = get_users( array( 'meta_key' => 'ds_reset_hash', 'meta_value' => hash( 'sha256', $token ), 'number' => 1 ) );
			if ( ! $users || (int) get_user_meta( $users[0]->ID, 'ds_reset_expires', true ) < time() ) {
				return $bad;
			}
			if ( strlen( $pass ) < 8 || strlen( $pass ) > 200 ) {
				return dogsitter_error( 'invalid_password', 'Das Passwort muss mindestens 8 Zeichen haben.', 400 );
			}
			$user = $users[0];
			wp_set_password( $pass, $user->ID );
			delete_user_meta( $user->ID, 'ds_reset_hash' );
			delete_user_meta( $user->ID, 'ds_reset_expires' );
			update_user_meta( $user->ID, 'ds_tokens_valid_after', time() ); // stari tokeni više ne vrijede
			update_user_meta( $user->ID, 'ds_email_verified', '1' );       // link je stigao na tu adresu
			return array( 'success' => true );
		},
	) );
} );
