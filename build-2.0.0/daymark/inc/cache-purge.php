<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

function purge_all_caches() {
	$cleared = [];
	if ( function_exists( 'wp_cache_flush' ) && wp_cache_flush() ) {
		$cleared[] = 'Object cache';
	}
	if ( function_exists( 'delete_transient' ) ) {
		delete_transient( 'daymark_migration_wait' );
	}
	global $wpdb;
	if ( isset( $wpdb ) && is_object( $wpdb ) && method_exists( $wpdb, 'query' ) && isset( $wpdb->options ) ) {
		$wpdb->query( "DELETE FROM {$wpdb->options} WHERE option_name LIKE '_transient_daymark_%' OR option_name LIKE '_transient_timeout_daymark_%'" );
		$cleared[] = 'Daymark transients';
	}
	// Trigger popular full-page cache plugins when active.
	if ( has_action( 'litespeed_purge_all' ) ) {
		do_action( 'litespeed_purge_all' );
		$cleared[] = 'LiteSpeed Cache';
	}
	if ( function_exists( 'rocket_clean_domain' ) ) {
		rocket_clean_domain();
		$cleared[] = 'WP Rocket';
	}
	if ( class_exists( '\\FlyingPress\\Purge' ) && method_exists( '\\FlyingPress\\Purge', 'purge_everything' ) ) {
		\FlyingPress\Purge::purge_everything();
		$cleared[] = 'FlyingPress';
	}
	if ( function_exists( 'w3tc_flush_all' ) ) {
		w3tc_flush_all();
		$cleared[] = 'W3 Total Cache';
	}
	if ( function_exists( 'wp_cache_clear_cache' ) ) {
		wp_cache_clear_cache();
		$cleared[] = 'WP Super Cache';
	}
	if ( function_exists( 'wpfc_clear_all_cache' ) ) {
		wpfc_clear_all_cache( true );
		$cleared[] = 'WP Fastest Cache';
	}
	if ( function_exists( 'sg_cachepress_purge_cache' ) ) {
		sg_cachepress_purge_cache();
		$cleared[] = 'SG Optimizer';
	}
	if ( class_exists( '\\autoptimizeCache' ) && method_exists( '\\autoptimizeCache', 'clearall' ) ) {
		\autoptimizeCache::clearall();
		$cleared[] = 'Autoptimize';
	}
	if ( has_action( 'breeze_clear_all_cache' ) ) {
		do_action( 'breeze_clear_all_cache' );
		$cleared[] = 'Breeze';
	}
	if ( has_action( 'ce_clear_cache' ) ) {
		do_action( 'ce_clear_cache' );
		$cleared[] = 'Cache Enabler';
	}
	return $cleared;
}

function purge_cache_url( $redirect = '' ) {
	$args = [ 'action' => 'daymark_purge_cache' ];
	if ( '' !== $redirect ) { $args['redirect_to'] = $redirect; }
	return wp_nonce_url( add_query_arg( $args, admin_url( 'admin-post.php' ) ), 'daymark_purge_cache' );
}

add_action( 'admin_bar_menu', function ( $bar ) {
	if ( ! current_user_can( 'manage_options' ) || ! is_object( $bar ) ) { return; }
	$req = ( is_ssl() ? 'https://' : 'http://' ) . ( $_SERVER['HTTP_HOST'] ?? '' ) . ( $_SERVER['REQUEST_URI'] ?? '/' );
	$bar->add_node( [
		'id'    => 'daymark-purge-cache',
		'title' => 'Purge Cache',
		'href'  => purge_cache_url( $req ),
		'meta'  => [ 'title' => 'Clear Daymark, object cache, and active page-cache plugins' ],
	] );
}, 99 );

add_action( 'admin_post_daymark_purge_cache', function () {
	if ( ! current_user_can( 'manage_options' ) ) { wp_die( 'Access denied' ); }
	check_admin_referer( 'daymark_purge_cache' );
	purge_all_caches();
	if ( function_exists( __NAMESPACE__ . '\\audit' ) ) {
		audit( 'All caches purged' );
	}
	$back = wp_unslash( $_REQUEST['redirect_to'] ?? '' );
	if ( ! is_string( $back ) || '' === $back || ! wp_validate_redirect( $back, '' ) ) {
		$back = admin_url( 'admin.php?page=daymark' );
	}
	wp_safe_redirect( add_query_arg( 'dm_notice', 'cache_purged', remove_query_arg( 'dm_notice', $back ) ) );
	exit;
} );
