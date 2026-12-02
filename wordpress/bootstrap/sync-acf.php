<?php
/**
 * ACF Local JSON → baza (isto što u wp-adminu radi ACF → "Sync available").
 * Pokreće se iz init.sh: wp eval-file /bootstrap/sync-acf.php
 *
 * Idempotentno: uvozi samo ono čega još nema u bazi ili je JSON datoteka novija od zapisa u bazi.
 * Datoteke u wordpress/acf-json se pritom NE mijenjaju (isključen je "json" zapis, kao u ACF-ovom Syncu).
 */

if ( ! function_exists( 'acf_get_local_json_files' ) || ! function_exists( 'acf_import_internal_post_type' ) ) {
	WP_CLI::error( 'ACF (≥ 6.1) nije aktivan, sinkronizacija nije moguća.' );
}

// Isključi pisanje JSON datoteka tijekom uvoza (inače bi se datoteke u gitu prepisale).
acf_update_setting( 'json', false );

$tipovi = array( 'acf-field-group', 'acf-post-type', 'acf-taxonomy', 'acf-ui-options-page' );
$uvezeno = 0;
$preskoceno = 0;

foreach ( $tipovi as $tip ) {
	$datoteke = acf_get_local_json_files( $tip );
	foreach ( $datoteke as $kljuc => $putanja ) {
		$json = json_decode( file_get_contents( $putanja ), true );
		if ( ! is_array( $json ) ) {
			WP_CLI::warning( "Neispravan JSON: $putanja" );
			continue;
		}

		// Postoji li već u bazi? ACF sprema ključ kao post_name.
		$postojeci = get_posts(
			array(
				'post_type'   => $tip,
				'name'        => $kljuc,
				'post_status' => 'any',
				'numberposts' => 1,
			)
		);

		if ( $postojeci ) {
			$modified = isset( $json['modified'] ) ? (int) $json['modified'] : 0;
			if ( ! $modified || $modified <= (int) get_post_modified_time( 'U', true, $postojeci[0]->ID ) ) {
				++$preskoceno;
				continue; // baza je aktualna
			}
			$json['ID'] = $postojeci[0]->ID;
		}

		// JSON dolazi s našeg servera, pa se sanitizacija preskače (kao u ACF-ovom Syncu).
		acf_skip_internal_post_sanitization( 'acf_import_internal_post_type', $json, $tip );
		++$uvezeno;
	}
}

WP_CLI::success( "ACF sinkronizacija: uvezeno $uvezeno, već aktualno $preskoceno." );
