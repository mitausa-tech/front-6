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
