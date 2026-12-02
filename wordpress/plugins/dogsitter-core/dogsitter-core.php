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

add_filter( 'acf/settings/save_json', function () {
	return DOGSITTER_ACF_JSON_DIR;
} );

add_filter( 'acf/settings/load_json', function ( $paths ) {
	// Zadanu putanju (tema) zamjenjujemo našom.
	return array( DOGSITTER_ACF_JSON_DIR );
} );
