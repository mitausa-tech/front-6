<?php
// Brise sve testne korisnike *@test.invalid i njihove pse/upite (wp user delete ostavlja zapise).
$users = get_users( array( 'search' => '*@test.invalid', 'search_columns' => array( 'user_email' ) ) );
foreach ( $users as $u ) {
	$posts = get_posts( array( 'post_type' => array( 'dog', 'inquiry' ), 'post_status' => 'any', 'author' => $u->ID, 'numberposts' => -1, 'fields' => 'ids' ) );
	foreach ( $posts as $pid ) {
		wp_delete_post( $pid, true );
	}
	wp_delete_user( $u->ID );
	echo "obrisan {$u->user_email} i " . count( $posts ) . " zapisa\n";
}
echo 'ostalo korisnika: ' . count( get_users() ) . ', usluga: ' . wp_count_posts( 'service' )->publish . "\n";
