<?php
/**
 * Plugin Name: Dog Sitter Core
 * Description: Vrste sadržaja, polja i pravila za Dog Sitter. ACF JSON živi u gitu.
 * Version: 0.1.0
 * Text Domain: dogsitter-core
 */

defined( 'ABSPATH' ) || exit;

// ACF Local JSON: CPT-ovi, taksonomije i grupe polja spremaju se u wordpress/acf-json/
// (u kontejneru wp-content/acf-json, vidi mount u docker-compose.yml).
define( 'DOGSITTER_ACF_JSON_DIR', WP_CONTENT_DIR . '/acf-json' );

require_once __DIR__ . '/includes/security.php';
require_once __DIR__ . '/includes/jwt.php';
require_once __DIR__ . '/includes/mail.php';
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/password.php';
require_once __DIR__ . '/includes/customer-api.php';

// Vremenska zona stranice: Europe/Vienna, ako vlasnica nije sama odabrala drugu (WordPress je zadano postavlja na UTC).
// Termini se unose kao zidno vrijeme u Austriji, a „početak mora biti u budućnosti“ uspoređuje se s trenutnim vremenom stranice.
add_filter( 'option_timezone_string', function ( $zone ) {
	// Zaštita od rekurzije: WordPress sam čita `timezone_string` kad se čita `gmt_offset` (pre_option_gmt_offset).
	static $reading_offset = false;
	if ( '' !== $zone || $reading_offset ) {
		return $zone;
	}
	$reading_offset = true;
	$offset         = (float) get_option( 'gmt_offset' ); // ručno odabran pomak (npr. UTC+2) se poštuje
	$reading_offset = false;
	return 0.0 === $offset ? 'Europe/Vienna' : $zone;
} );

add_filter( 'acf/settings/save_json', function () {
	return DOGSITTER_ACF_JSON_DIR;
} );

// Zapisi tipova dog, inquiry i day_off uvijek su "private" (wp-admin ih zadano objavljuje).
// Tako ih preko /wp/v2/... bez tokena nitko ne vidi. Smeće, automatske skice i revizije ne diramo.
add_filter( 'wp_insert_post_data', function ( $data ) {
	$private_types        = array( 'dog', 'inquiry', 'day_off' );
	$convertible_statuses = array( 'publish', 'future', 'draft', 'pending' );
	if ( in_array( $data['post_type'], $private_types, true ) && in_array( $data['post_status'], $convertible_statuses, true ) ) {
		$data['post_status'] = 'private';
	}
	return $data;
} );

add_filter( 'acf/settings/load_json', function ( $paths ) {
	// Zadanu putanju (tema) zamjenjujemo našom.
	return array( DOGSITTER_ACF_JSON_DIR );
} );
