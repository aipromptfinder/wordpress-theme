<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

// Authorizes displaying the link. The storage provider controls access to the file.
function gift_signature( $category, $expires, $gift ) {
	$payload = wp_json_encode( [ 'daymark-gift-v1', get_current_blog_id(), $category, $expires, $gift['thanks'], $gift['url'] ] );
	return hash_hmac( 'sha256', $payload, wp_salt( 'auth' ) );
}

function gift_redirect( $category, $gift ) {
	$category = absint( $category );
	$expires = time() + HOUR_IN_SECONDS;
	return add_query_arg( [
		'daymark_gift' => $category,
		'dm_until'     => $expires,
		'dm_access'    => gift_signature( $category, $expires, $gift ),
	], $gift['thanks'] );
}

function authorized_gift( $query ) {
	foreach ( [ 'daymark_gift', 'dm_until', 'dm_access' ] as $key ) {
		if ( ! isset( $query[ $key ] ) || ! is_string( $query[ $key ] ) ) { return []; }
	}
	if ( ! preg_match( '/^[0-9]{1,18}$/D', $query['daymark_gift'] )
		|| ! preg_match( '/^[0-9]{1,11}$/D', $query['dm_until'] )
		|| ! preg_match( '/^[a-f0-9]{64}$/D', $query['dm_access'] ) ) { return []; }
	$expires = (int) $query['dm_until'];
	if ( $expires <= time() ) { return []; }
	$category = (int) $query['daymark_gift'];
	$gift = gift( $category );
	if ( ! $gift || ! hash_equals( gift_signature( $category, $expires, $gift ), $query['dm_access'] ) ) { return []; }
	return $gift;
}

add_action( 'template_redirect', function () {
	if ( ! thanks() ) { return; }
	nocache_headers();
	header( 'Referrer-Policy: no-referrer' );
	header( 'X-Robots-Tag: noindex, nofollow' );
} );
