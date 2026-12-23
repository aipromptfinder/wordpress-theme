<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;
const ROOT = __DIR__ . '/';
function opt( $key, $fallback = '' ) {
	if ( 'enabled' === $key ) { $fallback = defaults(); }
	return get_option( 'daymark_settings', [] )[ $key ] ?? $fallback;
}
function on( $key ) {
	return in_array( $key, opt( 'enabled', defaults() ), true );
}
function story() {
	return is_singular( 'post' ) && ! is_feed() && ! post_password_required( get_queried_object_id() );
}
function entry() {
	return story() && get_the_ID() === get_queried_object_id();
}
function picture( $id, $size = 'thumbnail' ) {
	return wp_get_attachment_image( absint( $id ), $size, false, [ 'loading' => 'lazy', 'fetchpriority' => 'auto' ] );
}
function table( $suffix ) {
	global $wpdb;
	return $wpdb->prefix . 'theme_' . $suffix;
}
foreach ( glob( ROOT . 'inc/*.php' ) as $module ) {
	require_once $module;
}
function install_storage() {
	global $wpdb;
	if ( '1.5.0' === get_option( 'daymark_storage_version' ) ) { return; }
	if ( get_transient( 'daymark_migration_wait' ) ) { return; }
	set_transient( 'daymark_migration_wait', 1, 60 );
	require_once ABSPATH . 'wp-admin/includes/upgrade.php';
	foreach ( [
		'subscribers' => "id bigint unsigned NOT NULL AUTO_INCREMENT,
email varchar(191) NOT NULL,
category bigint unsigned NOT NULL,
group_id varchar(64) NOT NULL,
created datetime NOT NULL,
synced tinyint NOT NULL DEFAULT 0,
attempted bigint unsigned NOT NULL DEFAULT 0,
source_post bigint unsigned NOT NULL DEFAULT 0,
notice_version varchar(20) NOT NULL DEFAULT '',
PRIMARY KEY  (id),
KEY created (created),
UNIQUE KEY signup (email,category)",
		'limits' => "bucket char(64) NOT NULL,
hits int unsigned NOT NULL DEFAULT 0,
expires bigint unsigned NOT NULL,
PRIMARY KEY  (bucket),
KEY expires (expires)",
		'votes' => "poll char(64) NOT NULL,
voter char(64) NOT NULL,
choice tinyint unsigned NOT NULL,
PRIMARY KEY  (poll,voter),
KEY counts (poll,choice)",
	] as $name => $cols ) {
		dbDelta( 'CREATE TABLE ' . table( $name ) . " (\n$cols\n) " . $wpdb->get_charset_collate() . ';' );
		$columns = [];
		foreach ( explode( "\n", $cols ) as $definition ) {
			$column = strtok( $definition, ' ' );
			if ( ! in_array( $column, [ 'PRIMARY', 'UNIQUE', 'KEY' ], true ) ) { $columns[] = $column; }
		}
		// Verify even empty tables without relying on vendor-specific column metadata.
		$fields = implode( ', ', array_fill( 0, count( $columns ), '%i' ) );
		$columns[] = table( $name );
		if ( false === $wpdb->query( $wpdb->prepare( "SELECT $fields FROM %i LIMIT 0", $columns ) ) ) { return; }
	}
	update_option( 'daymark_storage_version', '1.5.0', false );
	delete_transient( 'daymark_migration_wait' );
}
// In-place upgrades do not switch themes.
add_action( 'init', function () {
	install_storage();
	if ( ! wp_next_scheduled( 'daymark_retry' ) ) {
		wp_schedule_event( time() + 300, 'hourly', 'daymark_retry' );
	}
}, 5 );
add_action( 'switch_theme', function () { wp_clear_scheduled_hook( 'daymark_retry' ); } );
function public_post( $id ) {
	$p = get_post( $id );
	return $id && $p && 'post' === $p->post_type && 'publish' === $p->post_status && ! $p->post_password;
}
function visitor() {
	return hash_hmac( 'sha256', $_SERVER['REMOTE_ADDR'] ?? '', wp_salt() );
}
function endpoint( $name, $callback ) {
	add_action( 'rest_api_init', function () use ( $name, $callback ) {
		register_rest_route( 'daymark/v1', '/' . $name, [
			'methods' => 'POST', 'callback' => $callback,
			'permission_callback' => function ( $r ) use ( $name ) {
				return request_allowed( $r, $name );
			},
		] );
	} );
}
function form_attrs( $name, $id ) {
	return ' data-api="' . esc_url( rest_url( 'daymark/v1/' . $name ) ) . '" data-post="' . absint( $id ) . '" data-token="' . esc_attr( wp_create_nonce( "daymark_$name$id" ) ) . '" data-rest="' . esc_attr( is_user_logged_in() ? wp_create_nonce( 'wp_rest' ) : '' ) . '"';
}
function defaults() {
	return [ 'cut','speed','homepage','navigator','studios','pin_studio','design','setup','metadata','context','pill','badge','dock','poll','guardian','robots','schema','quote','reading','progress','toc','inline','grid','pins','author','disclosure','offer' ];
}
add_action( 'after_setup_theme', function () {
	foreach ( [ 'title-tag','post-thumbnails','custom-logo','automatic-feed-links','responsive-embeds' ] as $support ) {
		add_theme_support( $support );
	}
	add_theme_support( 'html5', [ 'search-form','script','style','gallery','caption','comment-form','comment-list' ] );
	register_nav_menus( [ 'primary'=>'Header navigation','footer'=>'Footer links' ] );
} );
function avatar( $id ) {
	$photo = picture( get_user_meta( $id, 'daymark_photo', true ) );
	return $photo ?: '<span class="initial" aria-hidden="true">' . esc_html( wp_html_excerpt( get_the_author_meta( 'display_name', $id ), 1 ) ) . '</span>';
}
function minutes() {
	return max( 1, (int) ceil( count( preg_split( '/\s+/u', wp_strip_all_tags( get_the_content() ), -1, PREG_SPLIT_NO_EMPTY ) ) / 220 ) );
}
