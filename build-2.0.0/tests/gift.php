<?php
namespace Daymark;
define( 'ABSPATH', __DIR__ );
define( 'HOUR_IN_SECONDS', 3600 );
function add_action( ...$args ) {}
function absint( $n ) { return abs( (int) $n ); }
function get_current_blog_id() { return 1; }
function wp_json_encode( $data ) { return json_encode( $data ); }
function wp_salt( $key ) { return $GLOBALS['salt']; }
function add_query_arg( $args, $url ) { return $url . '&' . http_build_query( $args ); }
function gift( $category ) { return $GLOBALS['offer']; }
require __DIR__ . '/../daymark/inc/gift-access.php';
$salt = random_bytes( 32 );
$offer = [ 'thanks'=>'https://example.org/?page_id=8', 'url'=>'https://example.org/book.pdf' ];
parse_str( parse_url( gift_redirect( 3, $offer ), PHP_URL_QUERY ), $q );
if ( authorized_gift( $q ) !== $offer ) { throw new \RuntimeException( 'Valid link denied' ); }
$past = time() - 1;
foreach ( [ [], [ 'daymark_gift'=>'3' ], [ 'daymark_gift'=>'4' ] + $q, [ 'dm_until'=>[] ] + $q,
	[ 'dm_access'=>str_repeat( '0', 64 ) ] + $q,
	[ 'dm_until'=>(string) $past, 'dm_access'=>gift_signature( 3, $past, $offer ) ] + $q ] as $invalid ) {
	if ( authorized_gift( $invalid ) ) { throw new \RuntimeException( 'Invalid link accepted' ); }
}
$offer['url'] .= '?revision=2';
if ( authorized_gift( $q ) ) { throw new \RuntimeException( 'Replaced gift accessible' ); }
echo "Gift access checks passed\n";
