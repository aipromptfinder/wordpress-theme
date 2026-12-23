<?php
namespace { class WP_Error {} }
namespace Daymark {
if ( PHP_SAPI !== 'cli' ) { exit; }
define( 'ABSPATH', __DIR__ );
define( __NAMESPACE__ . '\\ROOT', __DIR__ . '/../daymark/' );
function check( $value, $message ) { if ( ! $value ) { throw new \RuntimeException( $message ); } }
function add_action( $key, $callback ) { $GLOBALS['hooks'][ $key ] = $callback; }
function endpoint( $key, $callback ) { $GLOBALS['record'] = $callback; }
function get_option( $key, $fallback = false ) { return $GLOBALS['settings'][ $key ] ?? $fallback; }
function update_option( $key, $value ) { $GLOBALS['settings'][ $key ] = $value; }
function current_user_can( $cap ) { return true; }
function public_post( $id ) { return 42 === $id; }
function apply_filters( $key, $value ) { return $value; }
function is_user_logged_in() { return $GLOBALS['logged_in']; }
function is_singular( $type ) { return 'post' === $type; }
function is_feed() { return false; }
function post_password_required( $id ) { return false; }
function is_preview() { return false; }
function is_embed() { return false; }
function is_customize_preview() { return false; }
function get_queried_object_id() { return 42; }
function wp_enqueue_script( $key ) { $GLOBALS['script'] = $key; }
function get_theme_file_uri( $path ) { return $path; }
function wp_add_inline_script( $key, $code ) { $GLOBALS['config'] = $code; }
function wp_create_nonce( $value ) { return $value; }
function wp_json_encode( $args ) { return json_encode( $args ); }
function rest_url( $route ) { return $route; }
function esc_html( $value ) { return htmlspecialchars( $value ); }
function number_format_i18n( $value ) { return number_format( $value ); }

$wpdb = new class {
	public $prefix = 'wp_', $posts = 'wp_posts', $last_error = '', $db;
	function __construct() {
		$this->db = new \PDO( 'sqlite::memory:' );
		$this->db->exec( "CREATE TABLE wp_posts (ID INTEGER,post_title TEXT,post_type TEXT,post_status TEXT,post_password TEXT);
			INSERT INTO wp_posts VALUES(42,'<Example>','post','publish','')" );
	}
	function prepare( $query, ...$args ) {
		$query = str_replace( 'ON DUPLICATE KEY UPDATE', 'ON CONFLICT(post_id) DO UPDATE SET', $query );
		return preg_replace_callback( '/%[isd]/', function ( $m ) use ( &$args ) {
			$value = array_shift( $args );
			return '%s' === $m[0] ? $this->db->quote( $value ) : $value;
		}, $query );
	}
	function query( $query ) { return $this->db->exec( $query ); }
	function get_results( $query ) { return $this->db->query( $query )->fetchAll( \PDO::FETCH_OBJ ); }
	function delete( $table, $where ) { $this->query( "DELETE FROM $table WHERE post_id=" . (int) $where['post_id'] ); }
};
require ROOT . 'inc/content-runtime.php';
require ROOT . 'inc/admin-dashboard.php';
require ROOT . 'inc/pin-analytics.php';
$logged_in = false;
check( ! on( 'pin_clicks' ), 'Default off' );
foreach ( module_profiles() as $profile ) { check( ! in_array( 'pin_clicks', $profile['modules'], true ), 'Explicit opt-in only' ); }
$hooks['admin_init']();
$hooks['wp_enqueue_scripts']();
check( ! isset( $script ) && ! isset( $config ) && ! get_option( 'daymark_pin_counts_ready' ), 'No assets or storage while off' );
$settings['daymark_settings']['enabled'] = [ 'pin_clicks' ];
$hooks['admin_init']();
$hooks['wp_enqueue_scripts']();
check( 'daymark-pin-counts' === $script && str_contains( $config, 'daymark_pin_clicks42' ), 'Post-specific token' );
$request = [ 'post'=>42 ];
foreach ( [ 'HTTP_DNT', 'HTTP_SEC_GPC' ] as $key ) {
	$_SERVER[ $key ] = '1';
	check( $record( $request ) instanceof \WP_Error, 'Privacy signal' );
	unset( $_SERVER[ $key ] );
}
$logged_in = true;
check( $record( $request ) instanceof \WP_Error, 'Logged in' );
$logged_in = false;
check( $record( [ 'post'=>99 ] ) instanceof \WP_Error, 'Invalid post' );
$record( $request );
$record( $request );
$rows = $wpdb->get_results( 'SELECT * FROM wp_theme_pin_counts' );
check( 1 === count( $rows ) && [ 'post_id'=>42,'clicks'=>2 ] === (array) $rows[0], 'Single aggregate row only' );
ob_start();
render_pin_clicks();
$output = ob_get_clean();
check( str_contains( $output, '&lt;Example&gt;' ) && str_contains( $output, '<td>2</td>' ), 'Escaped dashboard counters' );
$settings['daymark_settings']['enabled'] = [];
check( $record( $request ) instanceof \WP_Error, 'Disable cached requests' );
$hooks['deleted_post']( 42, (object) [ 'post_type'=>'post' ] );
check( ! $wpdb->get_results( 'SELECT * FROM wp_theme_pin_counts' ), 'Cleanup on deletion' );
echo "Pinterest aggregate click checks passed.\n";
}
