<?php
// Offline regression coverage for the shared theme/plugin affiliate module.
namespace Daymark;
define( 'ABSPATH', __DIR__ );
define( __NAMESPACE__ . '\PORTABLE', __FILE__ );
function check( $ok, $name ) {
	if ( ! $ok ) { throw new \RuntimeException( $name ); }
}
function add_action( $key, $fn ) { $GLOBALS['hooks'][ $key ] = $fn; }
function add_filter( ...$args ) {}
function add_shortcode( $tag, $fn ) { $GLOBALS['codes'][ $tag ] = $fn; }
function register_post_type( $type, $args ) { $GLOBALS['type'] = $args; }
function wp_parse_url( $url, $part ) { return parse_url( $url, $part ); }
function wp_unslash( $v ) { return $v; }
function wp_slash( $v ) { return $v; }
function wp_is_post_revision() { return false; }
function wp_is_post_autosave() { return false; }
function current_user_can( $cap ) { return 'manage_options' !== $cap || $GLOBALS['admin']; }
function wp_verify_nonce( $nonce, $key ) { return $nonce === $key; }
function wp_html_excerpt( $v, $n ) { return substr( $v, 0, $n ); }
function sanitize_text_field( $v ) { return strip_tags( $v ); }
function wp_strip_all_tags( $v ) { return strip_tags( $v ); }
function get_post( $id ) { return $GLOBALS['products'][ $id ] ?? null; }
function get_post_meta( $id, $key ) { return $GLOBALS['meta'][ $id ][ $key ] ?? ''; }
function update_post_meta( $id, $key, $v ) { $GLOBALS['meta'][ $id ][ $key ] = $v; }
function delete_post_meta( $id, $key ) { unset( $GLOBALS['meta'][ $id ][ $key ] ); }
function get_post_thumbnail_id() { return 11; }
function picture( $id ) { return '<img alt="Sample">'; }
function opt( $key ) { return $GLOBALS['notice'] ?? ''; }
function esc_url_raw( $v ) { return $v; }
function esc_url( $v ) { return htmlspecialchars( $v ); }
function esc_attr( $v ) { return htmlspecialchars( $v ); }
function esc_html( $v ) { return htmlspecialchars( $v ); }
require __DIR__ . '/../daymark/inc/affiliate.php';
$hooks['init']();
check( ! $type['public'] && ! $type['show_in_rest'] && [ 'manage_options' ] === array_values( array_unique( $type['capabilities'] ) ), 'Restricted product library' );
$save = $hooks['save_post_dm_product'];
$admin = false;
$_POST = [
	'dm_product_nonce' => 'daymark_product_5',
	'dm_product_url'   => 'https://example.com/item?ref=one&src=two',
	'dm_product_price' => '$19',
	'dm_product_cta'   => '<b>Buy</b>',
];
$save( 5 );
check( empty( $meta ), 'Only administrators can change product data' );
$admin = true;
$save( 6 );
check( empty( $meta ), 'Nonce bound to product ID' );
$save( 5 );
check( 'Buy' === $meta[5]['_dm_product_cta'], 'Sanitized CTA' );
$products[5] = (object) [
	'post_title' => 'Mix & Match', 'post_type' => 'dm_product', 'post_status' => 'publish',
	'post_password' => '', 'post_excerpt' => '<b>Lightweight</b>',
];
$card = fn() => $codes['daymark_product']( [ 'id' => '5' ], null, 'daymark_product' );
$output = $card();
foreach ( [ 'Mix &amp; Match', 'Lightweight', '$19', 'sponsored nofollow', 'earn a commission', '<img', 'ref=one&amp;src=two' ] as $part ) {
	check( str_contains( $output, $part ), 'Missing ' . $part );
}
foreach ( [ 'http://example.com', 'https://me@example.com', 'javascript:alert(1)', '//example.com' ] as $bad ) {
	check( ! product_destination( $bad ), 'Unsafe destination' );
}
$products[7] = clone $products[5];
$meta[7] = $meta[5];
$notice = 'Affiliate <notice>';
$compare = fn( $ids ) => $codes['daymark_compare']( [ 'ids' => $ids ], null, 'daymark_compare' );
$table = $compare( '5,7,5' );
check( 2 === substr_count( $table, 'scope="row"' ) && str_contains( $table, 'Affiliate &lt;notice&gt;' ), 'Accessible comparison, deduplication and disclosure' );
check( ! $compare( '1,2,3,4,5,6,7' ), 'Bounded comparison' );
foreach ( [ 'post_status' => 'draft', 'post_type' => 'page', 'post_password' => 'secret' ] as $field => $value ) {
	$products[5] = clone $products[7];
	$products[5]->$field = $value;
	check( ! $card(), 'Exclude ' . $field );
}
$products[5] = clone $products[7];
$_POST['dm_product_url'] = 'http://example.com';
$save( 5 );
check( ! $card(), 'Missing destination hides stale CTA' );
echo "Affiliate editor and shortcode checks passed.\n";
