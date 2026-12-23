<?php
// Standalone regression checks for Daymark one-click cache purge.
namespace {
	define( 'ABSPATH', __DIR__ . '/' );
	function has_action( $name ) { return 'litespeed_purge_all' === $name; }
	function do_action( $name ) { $GLOBALS['fired'][] = $name; }
	function wp_cache_flush() { $GLOBALS['flushed'] = true; return true; }
	function delete_transient( $k ) { $GLOBALS['deleted'][] = $k; }
}
namespace Daymark {
	function check( $ok, $message ) { if ( ! $ok ) { throw new \RuntimeException( $message ); } }
	function add_action( $name, $cb, $p = 10 ) { $GLOBALS['actions'][ $name ][] = $cb; }
	function current_user_can( $c ) { return $GLOBALS['admin']; }
	function is_ssl() { return false; }
	function admin_url( $p = '' ) { return 'https://example.org/wp-admin/' . $p; }
	function add_query_arg( $a, $u ) { return $u . ( str_contains( $u, '?' ) ? '&' : '?' ) . http_build_query( $a ); }
	function wp_nonce_url( $u, $a ) { return $u . '&_wpnonce=' . $a; }
	require __DIR__ . '/../daymark/inc/cache-purge.php';

	$GLOBALS['fired'] = [];
	$GLOBALS['deleted'] = [];
	$GLOBALS['flushed'] = false;
	$cleared = purge_all_caches();
	check( $GLOBALS['flushed'], 'Object cache flushed' );
	check( in_array( 'daymark_migration_wait', $GLOBALS['deleted'], true ), 'Migration transient cleared' );
	check( in_array( 'litespeed_purge_all', $GLOBALS['fired'], true ), 'LiteSpeed purge fired' );
	check( in_array( 'Object cache', $cleared, true ) && in_array( 'LiteSpeed Cache', $cleared, true ), 'Report includes cleared caches' );

	$GLOBALS['admin'] = false;
	$bar = new class {
		public $nodes = [];
		public function add_node( $n ) { $this->nodes[] = $n; }
	};
	$GLOBALS['actions']['admin_bar_menu'][0]( $bar );
	check( empty( $bar->nodes ), 'Non-admin cannot see Purge Cache bar item' );

	$GLOBALS['admin'] = true;
	$GLOBALS['actions']['admin_bar_menu'][0]( $bar );
	check( 1 === count( $bar->nodes ) && 'daymark-purge-cache' === $bar->nodes[0]['id'], 'Admin gets Purge Cache button' );
	echo "Cache purge checks passed.\n";
}
