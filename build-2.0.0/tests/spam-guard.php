<?php
// Standalone regression checks for Daymark built-in spam comment blocking.
namespace Daymark;
define( 'ABSPATH', __DIR__ . '/' );
function check( $ok, $message ) { if ( ! $ok ) { throw new \RuntimeException( $message ); } }
function add_action( $name, $cb, $p = 10 ) { $GLOBALS['actions'][ $name ][] = $cb; }
function add_filter( $name, $cb, $p = 10 ) { $GLOBALS['filters'][ $name ][] = $cb; }
function opt( $k, $d = '' ) { return $GLOBALS['opts'][ $k ] ?? $d; }
function is_admin() { return false; }
function is_user_logged_in() { return $GLOBALS['logged_in']; }
function wp_salt( $s ) { return 'test-salt-value-0123456789'; }
function esc_attr( $v ) { return htmlspecialchars( $v, ENT_QUOTES ); }
function get_option( $k, $d = 0 ) { return $GLOBALS['store'][ $k ] ?? $d; }
function update_option( $k, $v, $a = false ) { $GLOBALS['store'][ $k ] = $v; }
function wp_die( $msg, $title = '', $args = [] ) { throw new \RuntimeException( 'BLOCKED:' . ( $args['response'] ?? 0 ) ); }
require __DIR__ . '/../daymark/inc/spam-guard.php';

$GLOBALS['opts'] = [];
$GLOBALS['store'] = [];
$GLOBALS['logged_in'] = false;

$old_ts = (string) ( time() - 5 );
$old_sig = spam_sign_ts( (int) $old_ts );
$ok = check_comment_spam( [ 'comment_content' => 'Loved this recipe! Made it with spinach.' ], [ 'dm_website_hp' => '', 'dm_cf_ts' => $old_ts, 'dm_cf_sig' => $old_sig ] );
check( $ok['ok'], 'Real human comment passes' );

$hp = check_comment_spam( [ 'comment_content' => 'Nice post' ], [ 'dm_website_hp' => 'https://spam.example' ] );
check( ! $hp['ok'] && 'honeypot' === $hp['reason'], 'Honeypot blocks bot' );

$now_ts = (string) time();
$fast = check_comment_spam( [ 'comment_content' => 'Fast bot' ], [ 'dm_website_hp' => '', 'dm_cf_ts' => $now_ts, 'dm_cf_sig' => spam_sign_ts( (int) $now_ts ) ] );
check( ! $fast['ok'] && 'too_fast' === $fast['reason'], 'Speed trap blocks instant submit' );

$tamper = check_comment_spam( [ 'comment_content' => 'Forged ts' ], [ 'dm_website_hp' => '', 'dm_cf_ts' => $old_ts, 'dm_cf_sig' => 'bad' ] );
check( ! $tamper['ok'] && 'signature' === $tamper['reason'], 'Forged timestamp blocked' );

$links = check_comment_spam( [ 'comment_content' => 'See https://a.com https://b.com https://c.com' ], [ 'dm_website_hp' => '' ] );
check( ! $links['ok'] && 'too_many_links' === $links['reason'], 'More than 2 links blocked' );

$bb = check_comment_spam( [ 'comment_content' => '[url=https://spam.example]click[/url]' ], [ 'dm_website_hp' => '' ] );
check( ! $bb['ok'] && 'markup_spam' === $bb['reason'], 'BBCode spam blocked' );

$pb = check_comment_spam( [ 'comment_type' => 'pingback', 'comment_content' => 'ping' ], [] );
check( ! $pb['ok'] && 'pingback' === $pb['reason'], 'Anonymous pingback blocked' );

$fields = $GLOBALS['filters']['comment_form_default_fields'][0]( [ 'author' => 'a', 'email' => 'e', 'url' => 'u' ] );
check( ! isset( $fields['url'] ) && isset( $fields['author'] ), 'Website URL field removed' );

$GLOBALS['logged_in'] = true;
check( check_comment_spam( [ 'comment_content' => 'https://a.com https://b.com https://c.com' ], [ 'dm_website_hp' => 'x' ] )['ok'], 'Logged-in admin bypasses spam guard' );

$GLOBALS['logged_in'] = false;
$GLOBALS['opts']['spam_guard'] = '0';
check( check_comment_spam( [ 'comment_content' => '[url=x]y[/url]' ], [ 'dm_website_hp' => 'x' ] )['ok'], 'Toggle disables spam guard cleanly' );

echo "Spam comment guard checks passed.\n";
