<?php
/**
 * Plugin Name: Daymark Core
 * Description: Keeps Daymark blocks, field guides, subscriber privacy tools and queued deliveries working after a theme change.
 * Version: 2.4.3
 * Requires PHP: 8.0
 * Requires at least: 6.6
 * License: GPL-2.0-or-later
 */
namespace Daymark;
defined( 'ABSPATH' ) || exit;

// Wait until both parent and child theme functions have loaded. Daymark bundles
// the same modules for existing sites that have no companion plugin.
add_action( 'after_setup_theme', function () {
	if ( defined( __NAMESPACE__ . '\\ROOT' ) ) { return; }
	define( __NAMESPACE__ . '\\PORTABLE', __FILE__ );
	foreach ( [ 'content-runtime', 'recipe', 'studios', 'field-guide', 'guide-editor', 'seo-editor', 'affiliate' ] as $module ) {
		require_once __DIR__ . '/inc/' . $module . '.php';
	}
	add_action( 'wp_enqueue_scripts', function () {
		wp_register_style( 'daymark', plugins_url( 'assets/css/content.css', __FILE__ ), [], '2.4.3' );
	}, 1 );
	add_action( 'wp_footer', function () {
		if ( wp_script_is( 'daymark-studios-core', 'enqueued' ) ) { do_action( 'daymark_footer_after' ); }
	}, 10 );

	// Never create tables or start a new mailing list under a different theme.
	if ( '1.5.0' !== get_option( 'daymark_storage_version' ) ) { return; }
	require_once __DIR__ . '/inc/mail-token.php';
	require_once __DIR__ . '/inc/email-queue.php';
	require_once __DIR__ . '/inc/privacy-data.php';
	add_action( 'init', function () {
		if ( ! wp_next_scheduled( 'daymark_retry' ) ) {
			wp_schedule_event( time() + 300, 'hourly', 'daymark_retry' );
		}
	} );
}, 0 );

register_deactivation_hook( __FILE__, function () {
	if ( ! defined( __NAMESPACE__ . '\\ROOT' ) ) {
		wp_clear_scheduled_hook( 'daymark_retry' );
		wp_clear_scheduled_hook( 'daymark_email_batch' );
	}
} );
