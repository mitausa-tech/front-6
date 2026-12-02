<?php
/**
 * JWT dodaci (KORACI 5.2): `role` i `email_verified` u odgovoru prijave, trajanje tokena 7 dana.
 */

defined( 'ABSPATH' ) || exit;

/** Je li e-mail potvrđen? Vlasnica (administrator) se ne potvrđuje, vrijedi kao potvrđena. */
function dogsitter_email_verified( $user ) {
	if ( user_can( $user, 'manage_options' ) ) {
		return true;
	}
	return '1' === get_user_meta( $user->ID, 'ds_email_verified', true );
}

add_filter( 'jwt_auth_token_before_dispatch', function ( $data, $user ) {
	$data['role']           = dogsitter_plan_role( $user );
	$data['email_verified'] = dogsitter_email_verified( $user );
	return $data;
}, 10, 2 );

// Token vrijedi 7 dana, nakon toga se korisnik ponovno prijavljuje.
add_filter( 'jwt_auth_expire', function ( $expire, $issued_at ) {
	return $issued_at + 7 * DAY_IN_SECONDS;
}, 10, 2 );

/**
 * Opoziv starih tokena nakon promjene lozinke: token izdan prije `ds_tokens_valid_after` ne vrijedi.
 * Potpis i istek već provjerava JWT dodatak; ovdje se samo čita `iat` iz već provjerenog tokena.
 */
function dogsitter_token_revoked( $user_id, $auth_header ) {
	$valid_after = (int) get_user_meta( $user_id, 'ds_tokens_valid_after', true );
	if ( ! $valid_after ) {
		return false;
	}
	if ( ! $auth_header || 0 !== strpos( $auth_header, 'Bearer ' ) ) {
		return false;
	}
	$parts = explode( '.', substr( $auth_header, 7 ) );
	if ( count( $parts ) !== 3 ) {
		return true;
	}
	$payload = json_decode( base64_decode( strtr( $parts[1], '-_', '+/' ) ), true );
	return ! isset( $payload['iat'] ) || (int) $payload['iat'] < $valid_after;
}

function dogsitter_auth_header() {
	$h = $_SERVER['HTTP_AUTHORIZATION'] ?? ( $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '' );
	return is_string( $h ) ? $h : '';
}

// Zahtjevi sa starim tokenom postaju anonimni (JWT dodatak je na prioritetu 10).
add_filter( 'determine_current_user', function ( $user_id ) {
	if ( $user_id && dogsitter_auth_header() && dogsitter_token_revoked( (int) $user_id, dogsitter_auth_header() ) ) {
		return 0;
	}
	return $user_id;
}, 99 );

// /jwt-auth/v1/token/validate ne prolazi kroz determine_current_user, pa ga zaštitimo ovdje.
add_filter( 'rest_pre_dispatch', function ( $result, $server, $request ) {
	if ( null !== $result || '/jwt-auth/v1/token/validate' !== strtolower( rtrim( $request->get_route(), '/' ) ) ) {
		return $result;
	}
	$header = $request->get_header( 'Authorization' );
	$parts  = $header ? explode( '.', substr( (string) $header, 7 ) ) : array();
	if ( count( $parts ) === 3 ) {
		$payload = json_decode( base64_decode( strtr( $parts[1], '-_', '+/' ) ), true );
		$uid     = (int) ( $payload['data']['user']['id'] ?? 0 );
		if ( $uid && dogsitter_token_revoked( $uid, (string) $header ) ) {
			return new WP_REST_Response( array( 'code' => 'jwt_auth_invalid_token', 'message' => 'Token abgelaufen.', 'data' => array( 'status' => 403 ) ), 403 );
		}
	}
	return $result;
}, 5, 3 );
