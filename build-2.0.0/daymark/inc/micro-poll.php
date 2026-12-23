<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;
const QUESTION = "What's your take on this?";
const CHOICES = "👍 Agree\n🤔 Unsure\n👎 Disagree";
function poll_data( $id ) {
	$q = get_post_meta( $id, '_daymark_question', true ) ?: opt( 'question' ) ?: QUESTION;
	$raw = get_post_meta( $id, '_daymark_choices', true ) ?: opt( 'choices' );
	$options = array_values( array_unique( array_filter( array_map( 'trim', explode( "\n", $raw ) ), 'strlen' ) ) );
	$options = count( $options ) >= 3 ? array_slice( $options, 0, 4 ) : explode( "\n", CHOICES );
	return [ $q, $options, hash( 'sha256', wp_json_encode( [ $id, $q, $options ] ) ) ];
}
function poll_box() {
	$id = get_the_ID();
	[ $q, $answers, $key ] = poll_data( $id );
	echo '<section class="daymark-box daymark-poll" data-key="' . esc_attr( $key ) . '"' . form_attrs( 'poll', $id ) . '><small>Reader Pulse</small><h3>' . esc_html( $q ) . '</h3>';
	foreach ( $answers as $i => $answer ) {
		echo '<button type="button" data-vote="' . $i . '">' . esc_html( $answer ) . '<b></b></button>';
	}
	echo '<div role="status"></div></section>';
}
endpoint( 'poll', function ( $r ) {
	global $wpdb;
	[ , $options, $key ] = poll_data( absint( $r['post'] ) );
	$i = $r['choice'];
	if ( $key !== $r['key'] || ! is_int( $i ) || $i < -1 || $i >= count( $options ) ) { return new \WP_Error( 'invalid', 'Invalid vote', [ 'status' => 400 ] ); }
	$db = table( 'votes' );
	if ( $i >= 0 ) {
		$ok = $wpdb->query( $wpdb->prepare( 'INSERT INTO %i (poll,voter,choice) VALUES (%s,%s,%d) ON DUPLICATE KEY UPDATE voter=VALUES(voter)', $db, $key, visitor(), $i ) );
		if ( false === $ok ) { return new \WP_Error( 'db', 'Vote failed', [ 'status' => 503 ] ); }
	}
	$counts = array_fill( 0, count( $options ), 0 );
	foreach ( $wpdb->get_results( $wpdb->prepare( 'SELECT choice,COUNT(*) AS total FROM %i WHERE poll=%s GROUP BY choice', $db, $key ) ) as $row ) {
		$counts[ $row->choice ] = (int) $row->total;
	}
	return [ 'counts' => $counts ];
} );