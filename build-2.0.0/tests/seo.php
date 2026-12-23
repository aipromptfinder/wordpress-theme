<?php
// Standalone regression checks for Daymark search metadata.
namespace Daymark;
define( 'ABSPATH', __DIR__ );
function check( $ok, $message ) { if ( ! $ok ) { throw new \RuntimeException( $message ); } }
function add_action( $name, $callback, $priority = 10 ) { $GLOBALS['hooks'][ $name ] = $callback; $GLOBALS['hook_list'][ $name ][] = $callback; }
function add_filter( ...$args ) { add_action( ...$args ); }
function apply_filters( $name, $value ) { return $GLOBALS['external'] || $value; }
function on( $module ) { return $GLOBALS['enabled']; }
function is_admin() { return false; }
function is_feed() { return false; }
function is_embed() { return false; }
function is_singular( $types ) { return in_array( $GLOBALS['type'], (array) $types, true ); }
function get_queried_object_id() { return 42; }
function get_post_status( $id ) { return 'publish'; }
function get_post_field( $field, $id, $context = 'display' ) {
	if ( 'post_password' === $field ) { return $GLOBALS['password']; }
	if ( 'post_excerpt' === $field ) { return $GLOBALS['excerpt'] ?? ''; }
	if ( 'post_content' === $field ) { return $GLOBALS['content'] ?? ''; }
	return '';
}
function wp_is_post_revision( $id ) { return false; }
function wp_is_post_autosave( $id ) { return false; }
function current_user_can( $cap, $id ) { return $GLOBALS['allowed']; }
function wp_verify_nonce( $nonce, $action ) { return $nonce === $action; }
function wp_unslash( $v ) { return stripslashes( $v ); }
function wp_slash( $v ) { return addslashes( $v ); }
function wp_html_excerpt( $v, $limit, $more = '' ) { return strlen( $v ) > $limit ? substr( $v, 0, $limit ) . $more : $v; }
function sanitize_text_field( $v ) { return trim( strip_tags( $v ) ); }
function strip_shortcodes( $v ) { return preg_replace( '/\[[^\]]+\]/', '', $v ); }
function wp_strip_all_tags( $v, $remove_breaks = false ) { return trim( strip_tags( $v ) ); }
function esc_attr( $v ) { return htmlspecialchars( $v ); }
function esc_html( $v ) { return htmlspecialchars( $v ); }
function esc_url( $v ) { return htmlspecialchars( $v ); }
function get_permalink( $id ) { return 'https://example.org/p/' . $id; }
function get_the_title( $id ) { return 'Sample Title'; }
function get_post_thumbnail_id( $id ) { return 9; }
function wp_get_attachment_image_url( $id, $size ) { return 'https://example.org/img/' . $id . '-' . $size . '.webp'; }
function get_post_meta( $id, $key, $single ) { return $GLOBALS['meta'][ $key ] ?? ''; }
function update_post_meta( $id, $key, $value ) { $GLOBALS['meta'][ $key ] = wp_unslash( $value ); }
function delete_post_meta( $id, $key ) { unset( $GLOBALS['meta'][ $key ] ); }
require __DIR__ . '/../daymark/inc/seo-editor.php';
$meta = [];
$type = 'post';
$enabled = true;
$password = '';
$excerpt = '';
$content = '<!-- wp:paragraph --><p>Creamy lemon pasta ready in twenty minutes [short].</p><!-- /wp:paragraph -->';
$external = $allowed = false;
$_POST = [
	'daymark_search_nonce' => 'daymark_search_42',
	'daymark_search_title' => 'A & B',
	'daymark_search_description' => '<b>Recipe</b> "test"',
	'daymark_search_noindex' => '1',
];
$hooks['save_post_post']( 42 );
check( ! $meta, 'Permission check' );
$allowed = true;
$hooks['save_post_page']( 27 );
check( ! $meta, 'Post-specific nonce' );
$hooks['save_post_post']( 42 );
$parts = [ 'title' => 'Original', 'site' => 'Demo', 'page' => '2' ];
check( $hooks['document_title_parts']( $parts ) === [ 'title' => 'A &amp; B', 'site' => 'Demo', 'page' => '2' ], 'Title escaping and pagination' );
$type = 'page';
ob_start();
foreach ( $hook_list['wp_head'] as $cb ) { $cb(); }
$head = ob_get_clean();
check( str_contains( $head, '<meta name="description" content="Recipe &quot;test&quot;">' ), 'Description escaping' );
check( str_contains( $head, '<meta property="og:title" content="A &amp; B">' ), 'OG title escaping' );
check( str_contains( $head, '<meta name="twitter:card" content="summary_large_image">' ), 'Twitter card present' );
check( [ 'nofollow' => true, 'noindex' => true ] === $hooks['wp_robots']( [ 'index' => true, 'nofollow' => true ] ), 'Respect restrictive directives' );
$password = 'private';
check( '' === search_field( 'description' ) && '' === search_field( 'title' ), 'Protected content' );
$password = '';
$external = true;
check( $hooks['document_title_parts']( $parts ) === $parts && '' === search_field( 'description' ) && ! $hooks['wp_robots']( [] ), 'External SEO owns metadata' );
$external = $enabled = false;
check( '' === search_field( 'title' ), 'Module disabled' );
$enabled = true;
unset( $_POST['daymark_search_noindex'] );
$_POST['daymark_search_title'] = $_POST['daymark_search_description'] = '';
$hooks['save_post_page']( 42 );
check( ! $meta && ! $hooks['wp_robots']( [] ), 'Clear overrides' );
check( 'Creamy lemon pasta ready in twenty minutes .' === search_field( 'description' ), 'Content fallback strips blocks and shortcodes' );
echo "Search editor regression checks passed.\n";
