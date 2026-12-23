<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

function valid_ga4_id( $raw ) {
	if ( ! is_string( $raw ) ) { return ''; }
	$id = strtoupper( trim( $raw ) );
	return preg_match( '/^G-[A-Z0-9]{4,20}$/D', $id ) ? $id : '';
}

function valid_gsc_token( $raw ) {
	if ( ! is_string( $raw ) ) { return ''; }
	$val = trim( $raw );
	// Accept either the raw token or a pasted full Google verification meta tag.
	if ( str_contains( $val, '<meta' ) && preg_match( '/content\s*=\s*["\']([^"\']+)["\']/i', $val, $m ) ) {
		$val = trim( $m[1] );
	}
	return preg_match( '/^[A-Za-z0-9_-]{10,120}$/D', $val ) ? $val : '';
}

add_action( 'wp_head', function () {
	if ( is_admin() || is_feed() || is_embed() ) { return; }
	$gsc = valid_gsc_token( (string) opt( 'gsc_verify', '' ) );
	if ( '' !== $gsc ) {
		echo '<meta name="google-site-verification" content="' . esc_attr( $gsc ) . '">' . "\n";
	}
}, 1 );

add_action( 'wp_head', function () {
	if ( is_admin() || is_user_logged_in() || is_preview() || is_customize_preview() || is_feed() || is_embed() ) { return; }
	if ( '1' === ( $_SERVER['HTTP_DNT'] ?? '' ) ) { return; }
	$ga4 = valid_ga4_id( (string) opt( 'ga4_id', '' ) );
	if ( '' === $ga4 ) { return; }
	$src = 'https://www.googletagmanager.com/gtag/js?id=' . rawurlencode( $ga4 );
	echo '<script async src="' . esc_url( $src ) . '"></script>' . "\n";
	echo '<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config",' . wp_json_encode( $ga4 ) . ');</script>' . "\n";
}, 20 );
