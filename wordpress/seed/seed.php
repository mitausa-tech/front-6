<?php
/**
 * Početni podaci (PLAN 1 i 2.3). Idempotentno: može se pokrenuti više puta.
 * Pokretanje: wp eval-file seed.php (vidi docs/KORACI.md, korak 4.4).
 */

// Vrijednosti taksonomija (slug => naziv).
$taksonomije = array(
	'price_unit'     => array( 'termin' => 'Termin', 'stunde' => 'Stunde', 'tag' => 'Tag', 'nacht' => 'Nacht', 'besuch' => 'Besuch' ),
	'dog_size'       => array( 'klein' => 'klein', 'mittel' => 'mittel', 'gross' => 'groß' ),
	'inquiry_status' => array( 'neu' => 'Neu', 'bestaetigt' => 'Bestätigt', 'abgelehnt' => 'Abgelehnt', 'storniert' => 'Storniert', 'erledigt' => 'Erledigt' ),
);
foreach ( $taksonomije as $tax => $termini ) {
	foreach ( $termini as $slug => $naziv ) {
		if ( ! term_exists( $slug, $tax ) ) {
			wp_insert_term( $naziv, $tax, array( 'slug' => $slug ) );
		}
	}
}

// Usluge: naslov, ključ, cijena u centima, jedinica, napomena uz jedinicu, traži upoznavanje.
$usluge = array(
	array( 'Kennenlernen & Verträglichkeitscheck', 'MEET_AND_GREET', 0, 'termin', 'ca. 45 Min.', 0 ),
	array( 'Gassi gehen', 'WALK', 1800, 'stunde', '', 1 ),
	array( 'Tagesbetreuung', 'DAY_CARE', 3500, 'tag', '', 1 ),
	array( 'Urlaubsbetreuung mit Übernachtung', 'OVERNIGHT', 4500, 'nacht', '', 1 ),
	array( 'Betreuung bei Ihnen zu Hause', 'HOME_VISIT', 2000, 'besuch', 'bis 30 Min.', 1 ),
	array( 'Begleitung zum Tierarzt', 'VET_VISIT', 3000, 'besuch', 'bis 1 Std.', 1 ),
);
foreach ( $usluge as $i => $u ) {
	$postojeci = get_posts( array( 'post_type' => 'service', 'post_status' => 'any', 'meta_key' => 'service_key', 'meta_value' => $u[1], 'fields' => 'ids', 'numberposts' => 1 ) );
	if ( $postojeci ) {
		continue;
	}
	$id = wp_insert_post( array( 'post_type' => 'service', 'post_status' => 'publish', 'post_title' => $u[0] ), true );
	if ( is_wp_error( $id ) ) {
		WP_CLI::error( $id->get_error_message() );
	}
	update_field( 'field_service_key', $u[1], $id );
	update_field( 'field_price_cents', $u[2], $id );
	update_field( 'field_unit_note', $u[4], $id );
	update_field( 'field_requires_meet_and_greet', $u[5], $id );
	update_field( 'field_sort_order', ( $i + 1 ) * 10, $id );
	update_field( 'field_is_active', 1, $id );
	wp_set_object_terms( $id, $u[3], 'price_unit' );
}

// Stranice (sadržaj se kasnije piše u wp-adminu).
$stranice = array( 'startseite' => 'Startseite', 'impressum' => 'Impressum', 'datenschutz' => 'Datenschutz', 'agb' => 'AGB' );
foreach ( $stranice as $slug => $naslov ) {
	$postojeca = get_page_by_path( $slug, OBJECT, 'page' );
	if ( ! $postojeca ) {
		$id = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => $naslov, 'post_name' => $slug ), true );
		if ( is_wp_error( $id ) ) {
			WP_CLI::error( $id->get_error_message() );
		}
		$postojeca = get_post( $id );
	}
	// ⏳ 2019 je vrijednost iz plana; još treba potvrditi s vlasnicom. Postojeću vrijednost ne diramo.
	if ( 'startseite' === $slug && ! get_field( 'field_meda_birth_year', $postojeca->ID ) ) {
		update_field( 'field_meda_birth_year', 2019, $postojeca->ID );
	}
}
WP_CLI::success( 'Seed gotov.' );
