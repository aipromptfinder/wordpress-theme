<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

function valid_ga4_id( $raw ) {
	if ( ! is_string( $raw ) ) { return ''; }
	$id = strtoupper( trim( $raw ) );
	return preg_match( '/^G-[A-Z0-9]{4,20}$/D', $id ) ? $id : '';
}

function valid_verify_token( $raw ) {
	if ( ! is_string( $raw ) ) { return ''; }
	$val = trim( $raw );
	// Accept either the raw token or a pasted full verification meta tag.
	if ( str_contains( $val, '<meta' ) && preg_match( '/content\s*=\s*["\']([^"\']+)["\']/i', $val, $m ) ) {
		$val = trim( $m[1] );
	}
	return preg_match( '/^[A-Za-z0-9_-]{10,120}$/D', $val ) ? $val : '';
}

function valid_gsc_token( $raw ) {
	return valid_verify_token( $raw );
}

function sanitize_ads_txt( $raw ) {
	if ( ! is_string( $raw ) ) { return ''; }
	$lines = preg_split( '/\r\n|\r|\n/', substr( $raw, 0, 65536 ) );
	$clean = [];
	foreach ( $lines as $line ) {
		$line = trim( strip_tags( (string) preg_replace( '/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', $line ) ) );
		if ( '' === $line || str_starts_with( $line, '#' ) || str_contains( $line, '=' ) || preg_match( '/^[a-z0-9.-]+,\s*[^,]+,\s*(DIRECT|RESELLER)(?:,\s*[a-z0-9-]+)?$/i', $line ) ) {
			if ( '' !== $line ) { $clean[] = $line; }
		}
	}
	return implode( "\n", $clean );
}

add_action( 'wp_head', function () {
	if ( is_admin() || is_feed() || is_embed() ) { return; }
	$tags = [
		'google-site-verification' => valid_verify_token( (string) opt( 'gsc_verify', '' ) ),
		'p:domain_verify'          => valid_verify_token( (string) opt( 'pinterest_verify', '' ) ),
		'msvalidate.01'            => valid_verify_token( (string) opt( 'bing_verify', '' ) ),
	];
	foreach ( $tags as $name => $token ) {
		if ( '' !== $token ) {
			echo '<meta name="' . esc_attr( $name ) . '" content="' . esc_attr( $token ) . '">' . "\n";
		}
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

add_action( 'init', function () {
	if ( is_admin() ) { return; }
	$path = parse_url( (string) ( $_SERVER['REQUEST_URI'] ?? '' ), PHP_URL_PATH );
	if ( '/ads.txt' !== $path ) { return; }
	$content = sanitize_ads_txt( (string) opt( 'ads_txt', '' ) );
	if ( '' === $content || is_file( ABSPATH . 'ads.txt' ) ) { return; }
	status_header( 200 );
	header( 'Content-Type: text/plain; charset=UTF-8' );
	header( 'X-Content-Type-Options: nosniff' );
	echo $content . "\n";
	exit;
}, 1 );
