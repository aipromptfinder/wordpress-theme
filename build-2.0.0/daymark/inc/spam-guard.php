<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

function spam_guard_enabled() {
	return '0' !== (string) opt( 'spam_guard', '1' );
}

function spam_hide_url_enabled() {
	return '0' !== (string) opt( 'hide_comment_url', '1' );
}

function spam_sign_ts( $ts ) {
	return hash_hmac( 'sha256', 'dm_cf_' . (int) $ts, wp_salt( 'nonce' ) );
}

function record_spam_block() {
	$count = (int) get_option( 'daymark_spam_blocked', 0 );
	update_option( 'daymark_spam_blocked', $count + 1, false );
}

function check_comment_spam( $commentdata, $post = null ) {
	if ( ! spam_guard_enabled() || is_admin() || is_user_logged_in() ) {
		return [ 'ok' => true, 'reason' => '' ];
	}
	$type = (string) ( $commentdata['comment_type'] ?? 'comment' );
	if ( '' !== $type && 'comment' !== $type ) {
		// Reject anonymous trackbacks/pingbacks cleanly.
		return [ 'ok' => false, 'reason' => 'pingback' ];
	}
	// 1. Honeypot trap (invisible to humans, filled by automated bots).
	$hp = $post['dm_website_hp'] ?? ( $_POST['dm_website_hp'] ?? '' );
	if ( is_string( $hp ) && '' !== trim( $hp ) ) {
		return [ 'ok' => false, 'reason' => 'honeypot' ];
	}
	// 2. Minimum fill-time check (skip expiration failure so full-page caches stay safe).
	$ts_raw = $post['dm_cf_ts'] ?? ( $_POST['dm_cf_ts'] ?? '' );
	$sig = $post['dm_cf_sig'] ?? ( $_POST['dm_cf_sig'] ?? '' );
	if ( is_string( $ts_raw ) && is_string( $sig ) && ctype_digit( $ts_raw ) ) {
		$ts = (int) $ts_raw;
		if ( ! hash_equals( spam_sign_ts( $ts ), $sig ) ) {
			return [ 'ok' => false, 'reason' => 'signature' ];
		}
		if ( time() - $ts < 2 ) {
			return [ 'ok' => false, 'reason' => 'too_fast' ];
		}
	}
	// 3. Link-spam & BBCode filter.
	$body = (string) ( $commentdata['comment_content'] ?? '' );
	if ( preg_match( '/\[\/?url\b|<a\s+href=/i', $body ) ) {
		return [ 'ok' => false, 'reason' => 'markup_spam' ];
	}
	$links = preg_match_all( '~(?:https?://|www\.)\S+~i', $body );
	if ( $links > 2 ) {
		return [ 'ok' => false, 'reason' => 'too_many_links' ];
	}
	return [ 'ok' => true, 'reason' => '' ];
}

add_filter( 'comment_form_default_fields', function ( $fields ) {
	if ( spam_guard_enabled() && spam_hide_url_enabled() && isset( $fields['url'] ) ) {
		unset( $fields['url'] );
	}
	return $fields;
} );

add_action( 'comment_form_after_fields', function () {
	if ( ! spam_guard_enabled() || is_user_logged_in() ) { return; }
	$ts = time();
	$sig = spam_sign_ts( $ts );
	echo '<p class="dm-cf-hp" style="position:absolute!important;left:-9999px!important;width:1px!important;height:1px!important;overflow:hidden!important" aria-hidden="true">';
	echo '<label for="dm_website_hp">Leave this field empty</label>';
	echo '<input type="text" id="dm_website_hp" name="dm_website_hp" value="" tabindex="-1" autocomplete="off">';
	echo '</p>';
	echo '<input type="hidden" name="dm_cf_ts" value="' . esc_attr( (string) $ts ) . '">';
	echo '<input type="hidden" name="dm_cf_sig" value="' . esc_attr( $sig ) . '">';
} );

add_filter( 'preprocess_comment', function ( $commentdata ) {
	$res = check_comment_spam( $commentdata );
	if ( ! $res['ok'] ) {
		record_spam_block();
		wp_die( 'Comment blocked by spam protection. If you are human, please wait a moment and remove extra links before submitting again.', 'Comment Blocked', [ 'response' => 403, 'back_link' => true ] );
	}
	return $commentdata;
}, 1 );
