<?php
// Run with php tests/layout.php. Exercise native control markup and template order without WordPress.
namespace Daymark;
if ( 'cli' !== PHP_SAPI ) { exit; }
define( 'ABSPATH', __DIR__ );
function add_action( $name, $callback ) { $GLOBALS['events'][ $name ] = $callback; }
function on( $module ) { return true; }
function get_theme_mod( $key, $default ) { return $GLOBALS['mods'][ $key ] ?? $default; }
function sanitize_text_field( $text ) { return strip_tags( $text ); }
function esc_html( $text ) { return htmlspecialchars( $text ); }
function esc_attr( $text ) { return htmlspecialchars( $text ); }
function esc_url( $url ) { return $url; }
function esc_url_raw( $url ) { return $url; }
function checked( $value, $option ) { if ( $value === $option ) { echo 'checked'; } }
function wp_add_inline_style( $id, $css ) { $GLOBALS['css'][ $id ] = $css; }
function language_attributes() {}
function bloginfo( $key ) { echo 'Daymark'; }
function get_bloginfo( $key ) { return 'A test site'; }
function wp_head() {} function body_class() {}
function wp_body_open() {}
function wp_footer() {}
function do_action() {}
function has_custom_logo() { return false; }
function home_url( $path ) { return $path; }
function is_home() { return true; }
function navigation() { echo 'Menu'; }
function home_collection() { echo 'Saved'; }
function get_search_form() { echo 'Search'; }
function get_feed_link() { return '/feed'; }
function has_nav_menu( $key ) { return false; }
function pages() { return []; }
function wp_date( $pattern ) { return '2026'; }
function expect( $ok, $description ) { if ( ! $ok ) { throw new \Exception( $description ); } }
class Control {
	public $label, $choices, $id, $manager;
	public function __construct( $manager, $id, $args ) {
		$this->manager = $manager;
		$this->id = $id;
		$this->label = $args['label'];
		$this->choices = $args['choices'];
	}
	public function value() { return $this->manager->settings[ $this->id ]['default']; }
	public function link() { echo 'data-customize-setting-link="' . $this->id . '" '; }
}
class_alias( Control::class, 'WP_Customize_Control' );
require __DIR__ . '/../daymark/inc/layout.php';
$wp = new class {
	public $settings = [], $diagrams = [];
	public function add_section() {}
	public function add_setting( $id, $args ) { $this->settings[ $id ] = $args; }
	public function add_control( $control ) {
		if ( is_object( $control ) ) { $this->diagrams[] = $control; }
	}
};
$events['customize_register']( $wp );
expect( 2 === count( $wp->diagrams ), 'Layout control count' );
foreach ( $wp->diagrams as $control ) {
	ob_start();
	$control->render_content();
	$html = ob_get_clean();
	expect( 3 === substr_count( $html, 'type="radio"' ) && 1 === substr_count( $html, 'checked' ), 'Native radio selection' );
	expect( 3 === substr_count( $html, 'data-customize-setting-link="' . $control->id . '"' ), 'Setting bindings' );
	expect( str_contains( $html, '<legend' ) && 3 === substr_count( $html, 'aria-hidden="true"' ), 'Accessible diagram labels' );
	$setting = $wp->settings[ $control->id ];
	expect( $setting['default'] === $setting['sanitize_callback']( 'invalid' ), 'Invalid layout rejected' );
}
function check_order( $html, $parts ) {
	$last = -1;
	foreach ( $parts as $part ) {
		expect( 1 === substr_count( $html, $part ) && strpos( $html, $part ) > $last, 'Invalid component order for ' . $part );
		$last = strpos( $html, $part );
	}
}
$headers = [
	'inline' => [ 'wordmark', 'wide-menu', 'mast-tools' ],
	'menu_first' => [ 'wide-menu', 'wordmark', 'mast-tools' ],
	'centered' => [ 'wordmark', 'mast-tools', 'wide-menu' ],
];
foreach ( $headers as $key=>$expected ) {
	foreach ( [ 'above', 'below' ] as $position ) {
		foreach ( [ 'search_first', 'saved_first' ] as $order ) {
			$mods = [ 'dm_header_layout'=>$key, 'dm_mobile_menu'=>$position, 'dm_tool_order'=>$order ];
			ob_start();
			require __DIR__ . '/../daymark/header.php';
			$html = ob_get_clean();
			check_order( $html, $expected );
			check_order( $html, 'above' === $position ? [ 'mob-nav', 'mast-row' ] : [ 'mast-row', 'mob-nav' ] );
			check_order( $html, 'search_first' === $order ? [ 'finder', 'Saved' ] : [ 'Saved', 'finder' ] );
		}
	}
}
foreach ( [ 'columns', 'links_first', 'stacked' ] as $key ) {
	$mods = [ 'dm_footer_layout'=>$key ];
	ob_start();
	require __DIR__ . '/../daymark/footer.php';
	check_order( ob_get_clean(), 'links_first' === $key ? [ 'aria-label="Explore"', 'Information', 'foot-brand' ] : [ 'foot-brand', 'aria-label="Explore"', 'Information' ] );
}
$mods = [];
$events['wp_enqueue_scripts']();
expect( empty( $css['daymark'] ), 'Defaults should add no layout CSS' );
$mods = [ 'dm_header_layout'=>'centered', 'dm_footer_layout'=>'stacked' ];
$events['wp_enqueue_scripts']();
expect( str_contains( $css['daymark'], 'min-width:761px' ) && str_contains( $css['daymark'], '.foot-grid' ), 'Responsive CSS' );
echo "Layout controls, 12 header orders and 3 footer orders passed.\n";
