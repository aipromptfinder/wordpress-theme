<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

function token_source() {
	if ( defined( 'DAYMARK_MAILERLITE_TOKEN' ) ) { return 'wp-config.php'; }
	if ( false !== getenv( 'DAYMARK_MAILERLITE_TOKEN' ) ) { return 'environment'; }
	return opt( 'token' ) ? 'WordPress database' : 'missing';
}

function server_managed_token() {
	return in_array( token_source(), [ 'wp-config.php', 'environment' ], true );
}

function mail_token() {
	$value = match ( token_source() ) {
		'wp-config.php' => DAYMARK_MAILERLITE_TOKEN,
		'environment'   => getenv( 'DAYMARK_MAILERLITE_TOKEN' ),
		default         => opt( 'token', '' ),
	};
	return is_string( $value ) && preg_match( '/\A[!-~]{1,4096}\z/', $value ) ? $value : '';
}
