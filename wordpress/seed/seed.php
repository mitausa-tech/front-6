<?php
/**
 * Početni podaci (PLAN 1 i 2.3). Idempotentno: može se pokrenuti više puta.
 * Pokretanje: wp eval-file seed.php (vidi docs/KORACI.md, korak 4.4).
 */

// Vrijednosti taksonomija (slug => naziv).
$taxonomies = array(
	'price_unit'     => array( 'termin' => 'Termin', 'stunde' => 'Stunde', 'tag' => 'Tag', 'nacht' => 'Nacht', 'besuch' => 'Besuch' ),
	'dog_size'       => array( 'klein' => 'klein', 'mittel' => 'mittel', 'gross' => 'groß' ),
	'inquiry_status' => array( 'neu' => 'Neu', 'bestaetigt' => 'Bestätigt', 'abgelehnt' => 'Abgelehnt', 'storniert' => 'Storniert', 'erledigt' => 'Erledigt' ),
);
foreach ( $taxonomies as $tax => $terms ) {
	foreach ( $terms as $slug => $label ) {
		if ( ! term_exists( $slug, $tax ) ) {
			wp_insert_term( $label, $tax, array( 'slug' => $slug ) );
		}
	}
}

// Usluge: naslov, ključ, cijena u centima, jedinica, napomena uz jedinicu, traži upoznavanje.
$services = array(
	array( 'Kennenlernen & Verträglichkeitscheck', 'MEET_AND_GREET', 0, 'termin', 'ca. 45 Min.', 0 ),
	array( 'Gassi gehen', 'WALK', 1800, 'stunde', '', 1 ),
	array( 'Tagesbetreuung', 'DAY_CARE', 3500, 'tag', '', 1 ),
	array( 'Urlaubsbetreuung mit Übernachtung', 'OVERNIGHT', 4500, 'nacht', '', 1 ),
	array( 'Betreuung bei Ihnen zu Hause', 'HOME_VISIT', 2000, 'besuch', 'bis 30 Min.', 1 ),
	array( 'Begleitung zum Tierarzt', 'VET_VISIT', 3000, 'besuch', 'bis 1 Std.', 1 ),
);
foreach ( $services as $i => $u ) {
	$existing = get_posts( array( 'post_type' => 'service', 'post_status' => 'any', 'meta_key' => 'service_key', 'meta_value' => $u[1], 'fields' => 'ids', 'numberposts' => 1 ) );
	if ( $existing ) {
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

// Opisi usluga: NACRTI koje vlasnica treba pregledati i prepisati svojim riječima. Upisuju se samo dok je sadržaj usluge prazan,
// pa se njezine izmjene u wp-adminu nikad ne prebrisuju.
$descriptions = array(
	'MEET_AND_GREET' => 'Wir lernen einander kennen und prüfen, ob sich Ihr Hund mit Meda versteht. Das ist der erste Schritt vor jeder weiteren Betreuung.',
	'WALK'           => 'Ein Spaziergang in der Umgebung, abgestimmt auf Alter, Tempo und Bedürfnisse Ihres Hundes.',
	'DAY_CARE'       => 'Ihr Hund verbringt den Tag bei mir: mit Ruhepausen, Spiel und Auslauf.',
	'OVERNIGHT'      => 'Ihr Hund übernachtet bei mir, zum Beispiel während Ihres Urlaubs.',
	'HOME_VISIT'     => 'Ich besuche Ihren Hund bei Ihnen zu Hause: Futter, frisches Wasser, eine kurze Runde und Zuwendung.',
	'VET_VISIT'      => 'Ich begleite Ihren Hund zum Tierarzttermin, wenn Sie selbst keine Zeit haben.',
);
foreach ( $descriptions as $service_key => $text ) {
	$found = get_posts( array( 'post_type' => 'service', 'post_status' => 'any', 'meta_key' => 'service_key', 'meta_value' => $service_key, 'fields' => 'ids', 'numberposts' => 1 ) );
	if ( $found && '' === trim( (string) get_post_field( 'post_content', $found[0] ) ) ) {
		wp_update_post( array( 'ID' => $found[0], 'post_content' => $text ) );
	}
}

// Stranice (sadržaj se kasnije piše u wp-adminu).
$pages = array( 'startseite' => 'Startseite', 'impressum' => 'Impressum', 'datenschutz' => 'Datenschutz', 'agb' => 'AGB' );
foreach ( $pages as $slug => $title ) {
	$existing_page = get_page_by_path( $slug, OBJECT, 'page' );
	if ( ! $existing_page ) {
		$id = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => $title, 'post_name' => $slug ), true );
		if ( is_wp_error( $id ) ) {
			WP_CLI::error( $id->get_error_message() );
		}
		$existing_page = get_post( $id );
	}
	// ⏳ 2019 je vrijednost iz plana; još treba potvrditi s vlasnicom. Postojeću vrijednost ne diramo.
	if ( 'startseite' === $slug && ! get_field( 'field_meda_birth_year', $existing_page->ID ) ) {
		update_field( 'field_meda_birth_year', 2019, $existing_page->ID );
	}
}
WP_CLI::success( 'Seed gotov.' );
