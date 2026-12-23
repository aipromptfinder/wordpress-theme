<?php
// Run with php tests/email.php. No network or WordPress database access.
namespace Daymark;
define( 'ABSPATH', __DIR__ );
define( 'HOUR_IN_SECONDS', 3600 );
define( 'DAY_IN_SECONDS', 86400 );
function check( $value, $label ) {
	if ( ! $value ) { throw new \RuntimeException( $label ); }
}
function add_action( $name, $callback, $priority = 10 ) { $GLOBALS['hooks'][ $name ][ $priority ] = $callback; }
function add_filter( ...$args ) {}
function endpoint( $key, $callback ) { $GLOBALS['signup'] = $callback; }
function on( $module ) { return true; }
function mail_token() { return $GLOBALS['token']; }
function table( $name ) { return $name; }
function get_option( $key, $default = false ) { return 'daymark_storage_version' === $key ? '1.5.0' : 7; }
function get_transient( $key ) { return $GLOBALS['pause'] ?? false; }
function set_transient( $key, $until, $ttl ) { $GLOBALS['pause'] = $until; }
function wp_next_scheduled( $key ) { return $GLOBALS['next'] ?? false; }
function wp_schedule_single_event( $when, $key, $args = [] ) {
	check( 'daymark_email_batch' === $key && ! $args, 'Cron must not contain personal data' );
	$GLOBALS['next'] = $when;
}
function wp_json_encode( $data ) { return json_encode( $data ); }
function wp_remote_post( $url, $options ) {
	check( 0 === $options['redirection'], 'Request must not redirect' );
	++$GLOBALS['sent'];
	return $GLOBALS['status'];
}
function wp_remote_retrieve_response_code( $response ) { return $response; }
function wp_remote_retrieve_header( $response, $name ) { return '900'; }
function category( $post ) { return 2; }
function opt( $key ) { return 'sample'; }
function safe_destination( ...$args ) { return true; }
function absint( $v ) { return abs( (int) $v ); }
function sanitize_email( $v ) { return $v; }
function is_email( $v ) { return true; }
function consume_budget( ...$args ) { return true; }
function current_time( ...$args ) { return '2020-01-01 00:00:00'; }
function gift_redirect( $cat, $gift ) { return '/thanks'; }

require __DIR__ . '/../daymark/inc/email-queue.php';
require __DIR__ . '/../daymark/inc/privacy-data.php';
require __DIR__ . '/../daymark/inc/email-funnel.php';
require __DIR__ . '/../daymark/inc/subscriber-privacy.php';

$wpdb = new class extends \PDO {
	public function __construct() {
		parent::__construct( 'sqlite::memory:' );
		$this->exec( 'CREATE TABLE subscribers(id INTEGER PRIMARY KEY, email TEXT, category INTEGER, group_id TEXT, created TEXT, source_post INTEGER, notice_version TEXT, synced INTEGER DEFAULT 0, attempted INTEGER DEFAULT 0, UNIQUE(email,category))' );
		$this->exec( 'CREATE TABLE limits(expires INTEGER)' );
	}
	public function prepare( string $query, ...$args ): \PDOStatement|false {
		if ( is_array( $args[0] ) ) { $args = $args[0]; }
		$query = str_replace( 'ON DUPLICATE KEY UPDATE email=VALUES(email)', 'ON CONFLICT(email,category) DO UPDATE SET email=excluded.email', $query );
		$query = str_replace( '%i', array_shift( $args ), $query );
		$stmt = parent::prepare( str_replace( [ '%s','%d' ], '?', $query ) );
		$stmt->execute( $args );
		return $stmt;
	}
	public function query( $query, ?int $fetchMode = null, ...$args ): \PDOStatement|false {
		return $query instanceof \PDOStatement ? ( $query->rowCount() ? $query : false ) : parent::query( $query );
	}
	public function get_results( $stmt ) { return $stmt->fetchAll( \PDO::FETCH_OBJ ); }
	public function get_col( $stmt ) { return $stmt->fetchAll( \PDO::FETCH_COLUMN ); }
	public function update( $table, $data, $where ) { $this->exec( 'UPDATE subscribers SET synced=1 WHERE id=' . (int) $where['id'] ); }
};
$sent = 0;
$token = '';
$status = 201;
for ( $i = 0; $i < 12; ++$i ) {
	$result = $signup( [ 'email'=>"reader$i@example.org",'post'=>9,'website'=>'' ] );
	check( '/thanks' === $result['redirect'], 'Local save without provider' );
}
check( ! isset( $next ), 'Missing credential' );
$token = 'test';
$signup( [ 'email'=>'reader0@example.org','post'=>9,'website'=>'' ] );
check( $next && ! $sent && 12 === $wpdb->query( 'SELECT COUNT(*) FROM subscribers' )->fetchColumn(), 'Queue and deduplicate' );
unset( $next );
run_email_batch();
check( 10 === $sent && $next, 'Batch limit and follow-up' );
unset( $next );
$status = 429;
run_email_batch();
check( 11 === $sent && $next >= time() + 899, 'Provider backoff' );
run_email_batch();
check( 11 === $sent, 'Do not deliver during pause' );
unset( $pause, $next );
$status = 200;
run_email_batch();
check( 12 === $sent && ! isset( $next ), 'Skip recently claimed row' );
$hooks['daymark_retry'][5]();
check( 1 === $wpdb->query( 'SELECT COUNT(*) FROM subscribers WHERE synced=0' )->fetchColumn(), 'Retention preserves pending records' );
check( 1 === $wpdb->query( 'SELECT COUNT(*) FROM subscribers' )->fetchColumn(), 'Retention cleans synced records' );
$wpdb->exec( 'UPDATE subscribers SET attempted=0' );
run_email_batch();
check( 13 === $sent && 1 === $wpdb->query( 'SELECT synced FROM subscribers' )->fetchColumn(), 'Retry after cooldown' );
echo "Subscriber queue and retention passed.\n";
