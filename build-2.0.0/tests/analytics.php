<?php
// Standalone regression checks for Daymark GA4, verification tags & ads.txt.
namespace Daymark;
define( 'ABSPATH', __DIR__ . '/' );
function check( $ok, $message ) { if ( ! $ok ) { throw new \RuntimeException( $message ); } }
function add_action( $name, $cb, $p = 10 ) { $GLOBALS['hooks'][ $name ][] = $cb; }
function opt( $k, $d = '' ) { return $GLOBALS['opts'][ $k ] ?? $d; }
function is_admin() { return false; }
function is_user_logged_in() { return $GLOBALS['logged_in']; }
function is_preview() { return false; }
function is_customize_preview() { return false; }
function is_feed() { return false; }
function is_embed() { return false; }
function esc_attr( $v ) { return htmlspecialchars( $v, ENT_QUOTES ); }
function esc_url( $v ) { return htmlspecialchars( $v, ENT_QUOTES ); }
function wp_json_encode( $v ) { return json_encode( $v ); }
require __DIR__ . '/../daymark/inc/analytics.php';

check( 'G-ABCD123456' === valid_ga4_id( 'g-abcd123456' ), 'GA4 uppercase normalization' );
check( '' === valid_ga4_id( 'UA-12345-1' ), 'Reject legacy UA' );
check( '' === valid_ga4_id( 'G-123"><script>' ), 'Reject XSS GA4' );
check( 'abcDEF_12345-67890' === valid_verify_token( '<meta name="google-site-verification" content="abcDEF_12345-67890" />' ), 'Extract token from meta tag' );
check( 'pinVER_999888777666' === valid_verify_token( '<meta name="p:domain_verify" content="pinVER_999888777666"/>' ), 'Extract Pinterest token' );
check( '' === valid_verify_token( 'bad' ), 'Reject short token' );
check( '' === valid_verify_token( 'abcDEF12345" onclick="x()' ), 'Reject XSS token' );

$ads = sanitize_ads_txt( "# Comment\ngoogle.com, pub-123, DIRECT, f08c47fec0942fa0\n<script>bad</script>\n" );
check( str_contains( $ads, 'google.com, pub-123, DIRECT' ) && ! str_contains( $ads, '<script' ), 'ads.txt sanitized' );

$GLOBALS['opts'] = [];
$GLOBALS['logged_in'] = false;
$_SERVER['HTTP_DNT'] = '0';
ob_start();
foreach ( $GLOBALS['hooks']['wp_head'] as $cb ) { $cb(); }
check( '' === ob_get_clean(), 'Blank emits zero bytes' );

$GLOBALS['opts'] = [
	'ga4_id'           => 'G-TEST1234',
	'gsc_verify'       => 'abcDEF_12345-67890',
	'pinterest_verify' => 'pinVER_999888777666',
	'bing_verify'      => 'bingVER_11122233344',
];
ob_start();
foreach ( $GLOBALS['hooks']['wp_head'] as $cb ) { $cb(); }
$out = ob_get_clean();
check( str_contains( $out, 'google-site-verification' ) && str_contains( $out, 'p:domain_verify' ) && str_contains( $out, 'msvalidate.01' ) && str_contains( $out, 'G-TEST1234' ), 'Public guest gets all verification tags and GA4' );

$GLOBALS['logged_in'] = true;
ob_start();
foreach ( $GLOBALS['hooks']['wp_head'] as $cb ) { $cb(); }
$admin_out = ob_get_clean();
check( str_contains( $admin_out, 'p:domain_verify' ) && ! str_contains( $admin_out, 'googletagmanager' ), 'Logged-in admin skips GA4' );

$GLOBALS['logged_in'] = false;
$_SERVER['HTTP_DNT'] = '1';
ob_start();
foreach ( $GLOBALS['hooks']['wp_head'] as $cb ) { $cb(); }
check( ! str_contains( ob_get_clean(), 'googletagmanager' ), 'DNT skips GA4' );
echo "Analytics, verification & ads.txt checks passed.\n";
