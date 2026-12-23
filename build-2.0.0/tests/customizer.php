<?php
// Run via node tests/customizer.js. No WordPress database or network is used.
namespace Daymark;
if ( 'cli' !== PHP_SAPI ) { exit; }
define( 'ABSPATH', __DIR__ );
const ROOT = __DIR__ . '/../daymark/';
function get_theme_mod( $key, $fallback ) { return $GLOBALS['mods'][ $key ] ?? $fallback; }
function get_current_blog_id() { return 1; }
function do_action( $name, $site ) { $GLOBALS['notification'] = [ $name, $site ]; }
function get_stylesheet() { return 'daymark'; }
function on( $key ) { return 'design' === $key; }
function add_action( $name, $callback ) { $GLOBALS['hooks'][ $name ][] = $callback; }
function add_filter() {}
function sanitize_hex_color( $color ) { return preg_match( '/^#([a-f0-9]{3}){1,2}$/iD', $color ) ? $color : null; }
function get_theme_file_uri( $uri ) { return $uri; }
function wp_enqueue_script() {}
function wp_json_encode( $data ) { return json_encode( $data, JSON_THROW_ON_ERROR ); }
function wp_add_inline_script( $handle, $data ) {
	$GLOBALS['inline'] = json_decode( substr( $data, strlen( 'window.daymarkDesign=' ), -1 ), true, 512, JSON_THROW_ON_ERROR );
}
require ROOT . 'inc/customizer.php';
custom_script( 'customize-preview' );
$result['preview'] = $inline;
custom_script( 'customize-controls' );
$result['controls'] = $inline;
foreach ( looks() as $slug => $look ) {
	$mods = [ 'dm_look' => $slug ];
	$result['defaults'][ $slug ] = settings();
	$legacy = array_diff_key( settings(), array_flip( [ 'weight', 'scale', 'ink', 'link', 'font_pair', 'secondary' ] ) );
	if ( imported_design_values( $legacy ) !== settings() ) { throw new \Exception( 'Legacy import mismatch' ); }
	if ( null !== imported_design_values( $legacy + [ 'ink' => 'invalid' ] ) ) { throw new \Exception( 'Invalid color imported' ); }
	foreach ( font_pairs() as $font => $pair ) {
		$mods = [
			'dm_look' => $slug, 'dm_font_pair' => $font, 'dm_paper' => '#ededed',
			'dm_accent' => '#224466', 'dm_secondary' => '#abcdef', 'dm_radius' => 0,
			'dm_ink' => '#345', 'dm_link' => 'preset' === $font ? '' : '#123456', 'dm_weight' => 600, 'dm_scale' => 115,
		];
		$result['cases'][] = [ settings(), design_css() ];
	}
}
$update = $hooks['updated_option'][0];
$update( 'theme_mods_other', [], [ 'dm_look' => 'berry' ] );
$update( 'theme_mods_daymark', [], [ 'custom_logo' => 1 ] );
if ( isset( $hooks['shutdown'] ) ) { throw new \Exception( 'Invalidation on unrelated change' ); }
$update( 'theme_mods_daymark', [], [ 'dm_layout_test' => 'left' ] );
if ( ! isset( $hooks['shutdown'] ) ) { throw new \Exception( 'Unrecognized layout change' ); }
$update( 'theme_mods_daymark', [], [ 'dm_paper' => '#fff' ] );
if ( 1 !== count( $hooks['shutdown'] ) ) { throw new \Exception( 'Expected one cache notification' ); }
$hooks['shutdown'][0]();
if ( [ 'daymark_design_changed', 1 ] !== $notification ) { throw new \Exception( 'Wrong site notification' ); }
echo wp_json_encode( $result );
