<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

// One cumulative counter per post. Do not store visitor IDs, URLs or event history.
function install_pin_counts() {
	global $wpdb;
	if ( ! on( 'pin_clicks' ) || get_option( 'daymark_pin_counts_ready' ) || ! current_user_can( 'manage_options' ) ) { return; }
	$created = $wpdb->query( $wpdb->prepare(
		'CREATE TABLE IF NOT EXISTS %i (post_id bigint unsigned NOT NULL PRIMARY KEY, clicks bigint unsigned NOT NULL)',
		table( 'pin_counts' )
	) );
	if ( false !== $created ) { update_option( 'daymark_pin_counts_ready', 1, false ); }
}
add_action( 'admin_init', __NAMESPACE__ . '\\install_pin_counts' );

add_action( 'deleted_post', function ( $id, $post ) {
	global $wpdb;
	if ( 'post' === $post->post_type && get_option( 'daymark_pin_counts_ready' ) ) {
		$wpdb->delete( table( 'pin_counts' ), [ 'post_id' => $id ], [ '%d' ] );
	}
}, 10, 2 );

function pin_counts_allowed( $id ) {
	return on( 'pin_clicks' ) && get_option( 'daymark_pin_counts_ready' ) && ! is_user_logged_in()
		&& '1' !== ( $_SERVER['HTTP_SEC_GPC'] ?? '' ) && '1' !== ( $_SERVER['HTTP_DNT'] ?? '' )
		&& public_post( $id ) && apply_filters( 'daymark_allow_pin', true, $id );
}

add_action( 'wp_enqueue_scripts', function () {
	if ( ! on( 'pin_clicks' ) || ! story() || is_preview() || is_embed() || is_customize_preview() ) { return; }
	$id = get_queried_object_id();
	if ( ! pin_counts_allowed( $id ) ) { return; }
	$path = 'assets/js/pin-analytics.js';
	wp_enqueue_script( 'daymark-pin-counts', get_theme_file_uri( $path ), [], (string) filemtime( ROOT . $path ), [ 'strategy'=>'defer', 'in_footer'=>true ] );
	wp_add_inline_script( 'daymark-pin-counts', 'window.daymarkPinCounts=' . wp_json_encode( [
		'endpoint' => rest_url( 'daymark/v1/pin_clicks' ),
		'post'     => $id,
		'token'    => wp_create_nonce( 'daymark_pin_clicks' . $id ),
	], JSON_HEX_TAG | JSON_HEX_AMP ) . ';', 'before' );
} );

endpoint( 'pin_clicks', function ( $request ) {
	global $wpdb;
	$id = (int) $request['post'];
	if ( ! pin_counts_allowed( $id ) ) { return new \WP_Error( 'disabled', 'Counting unavailable.', [ 'status'=>403 ] ); }
	$result = $wpdb->query( $wpdb->prepare(
		'INSERT INTO %i (post_id,clicks) VALUES (%d,1) ON DUPLICATE KEY UPDATE clicks=clicks+1',
		table( 'pin_counts' ), $id
	) );
	if ( false === $result ) { return new \WP_Error( 'db', 'Counting unavailable.', [ 'status'=>503 ] ); }
	return [ 'recorded' => true ];
} );

function render_pin_clicks() {
	global $wpdb;
	if ( ! on( 'pin_clicks' ) || ! current_user_can( 'manage_options' ) ) { return; }
	echo '<section class="dm-card"><h2>Pinterest Save clicks · Top posts</h2><p class="dm-muted">All-time guest clicks recorded on Daymark Save links. Counts include repeat clicks and do not confirm completed saves. Visitors with Do Not Track or Global Privacy Control are excluded.</p>';
	$rows = get_option( 'daymark_pin_counts_ready' ) ? $wpdb->get_results( $wpdb->prepare(
		'SELECT p.ID, p.post_title, c.clicks FROM %i c INNER JOIN %i p ON p.ID=c.post_id
		 WHERE p.post_type=%s AND p.post_status=%s AND p.post_password=%s ORDER BY c.clicks DESC, p.ID LIMIT 5',
		table( 'pin_counts' ), $wpdb->posts, 'post', 'publish', ''
	) ) : null;
	if ( null === $rows || $wpdb->last_error ) {
		echo '<p>Counts unavailable. Check database permissions.</p>';
	} elseif ( ! $rows ) {
		echo '<p>No clicks recorded on published posts yet.</p>';
	} else {
		echo '<table class="widefat striped"><thead><tr><th>Post</th><th>Save clicks</th></tr></thead><tbody>';
		foreach ( $rows as $row ) {
			echo '<tr><td>' . esc_html( $row->post_title ?: '#' . $row->ID ) . '</td><td>' . esc_html( number_format_i18n( $row->clicks ) ) . '</td></tr>';
		}
		echo '</tbody></table>';
	}
	echo '</section>';
}
