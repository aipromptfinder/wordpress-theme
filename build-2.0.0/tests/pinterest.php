<?php
// Standalone regression checks for Daymark multiple Pinterest creatives.
namespace Daymark;
define( 'ABSPATH', __DIR__ );
function check( $ok, $message ) { if ( ! $ok ) { throw new \RuntimeException( $message ); } }
function add_action( $name, $cb, $p = 10 ) { $GLOBALS['hooks'][ $name ] = $cb; }
function absint( $v ) { return abs( (int) $v ); }
function on( $m ) { return true; }
function wp_attachment_is_image( $id ) { return in_array( (int) $id, [ 10, 11, 12, 13 ], true ); }
function get_post_status( $id ) { return 99 === (int) $id ? 'trash' : 'inherit'; }
function get_post_meta( $id, $key, $single ) { return $GLOBALS['meta'][ $id ][ $key ] ?? ''; }
function update_post_meta( $id, $key, $val ) { $GLOBALS['meta'][ $id ][ $key ] = wp_unslash( $val ); }
function delete_post_meta( $id, $key ) { unset( $GLOBALS['meta'][ $id ][ $key ] ); }
function sanitize_text_field( $v ) { return trim( strip_tags( $v ) ); }
function wp_html_excerpt( $v, $limit, $more = '' ) { return substr( $v, 0, $limit ); }
function wp_strip_all_tags( $v ) { return trim( strip_tags( $v ) ); }
function wp_unslash( $v ) { return is_string( $v ) ? stripslashes( $v ) : $v; }
function wp_slash( $v ) { return is_string( $v ) ? addslashes( $v ) : $v; }
function wp_json_encode( $v ) { return json_encode( $v ); }
function wp_verify_nonce( $n, $a ) { return $n === $a; }
function current_user_can( $cap, $id = 0 ) { return $GLOBALS['allowed']; }
function wp_is_post_revision( $id ) { return false; }
function wp_is_post_autosave( $id ) { return false; }
function get_the_title( $id ) { return 'Lemon Pasta'; }
function get_permalink( $id ) { return 'https://example.org/lemon-pasta/'; }
function wp_get_attachment_image_url( $id, $size ) { return 'https://example.org/pin-' . $id . '-' . $size . '.jpg'; }
function wp_get_attachment_image( $id, $size, $icon, $attrs ) { return '<img src="https://example.org/pin-' . $id . '.jpg" data-pin-description="' . esc_attr( $attrs['data-pin-description'] ) . '">'; }
function esc_attr( $v ) { return htmlspecialchars( $v, ENT_QUOTES ); }
function esc_html( $v ) { return htmlspecialchars( $v, ENT_QUOTES ); }
function esc_url( $v ) { return htmlspecialchars( $v, ENT_QUOTES ); }
require __DIR__ . '/../daymark/inc/pinterest-editor.php';

$GLOBALS['meta'] = [];
$GLOBALS['allowed'] = true;
$_POST = [
	'daymark_pinterest_nonce' => 'daymark_pinterest_80',
	'dm_pin_title'            => 'Main Pin Title',
	'dm_pin_description'      => 'Main description',
	'dm_pin_image'            => '10',
	'dm_pin_alt_image'        => [ '11', '99', '12', '13' ],
	'dm_pin_alt_title'        => [ 'Pin Two', 'Trashed', '<b>Pin Three</b>', 'Overflow' ],
	'dm_pin_alt_description'  => [ 'Desc 2', 'Bad', 'Desc 3', 'Overflow' ],
];
$GLOBALS['hooks']['save_post_post']( 80 );
$d = pinterest_details( 80 );
check( 10 === $d['image'], 'Primary pin image saved' );
check( 2 === count( $d['creatives'] ), 'Invalid/trashed and 4th overflow filtered' );
check( 'Pin Three' === $d['creatives'][1]['title'], 'Alt title sanitized' );
$html = pinterest_creatives_markup( 80 );
check( str_contains( $html, 'More Pins to Save (2)' ), 'Creative count rendered' );
check( str_contains( $html, 'data-pin-description="Desc 2"' ), 'Pin description attribute rendered' );
check( str_contains( $html, 'media=https%3A%2F%2Fexample.org%2Fpin-11-full.jpg' ), 'Pinterest save link points to alt full image' );
$GLOBALS['allowed'] = false;
$_POST['dm_pin_title'] = 'Blocked';
$GLOBALS['hooks']['save_post_post']( 80 );
check( 'Main Pin Title' === pinterest_details( 80 )['title'], 'Unauthorized save blocked' );
echo "Pinterest creatives regression checks passed.\n";
