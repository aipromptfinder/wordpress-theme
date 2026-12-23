<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;
function gift( $cat ) {
	foreach ( [ $cat, 0 ] as $id ) {
		$g = [];
		foreach ( [ 'title','pitch','image','group','url','thanks' ] as $key ) { $g[ $key ] = opt( "gift_{$id}_$key" ); }
		if ( $g['title'] && safe_destination( $g['url'] ) && safe_destination( $g['thanks'], true ) ) { return $g; }
	}
	return [];
}
function signup( $id, $slide = false ) {
	$g = gift( category( $id ) );
	if ( ! $g ) { return; }
	?>
	<form method="post" class="daymark-signup daymark-box"<?php echo form_attrs( 'email', $id ); ?>>
	<?php if ( ! $slide ) { echo picture( $g['image'] ); } ?>
	<h3><?php echo esc_html( $g['title'] ); ?></h3>
	<?php if ( $g['pitch'] ) { echo '<p>' . esc_html( $g['pitch'] ) . '</p>'; } ?>
	<input type="email" name="email" autocomplete="email" required placeholder="Email address" aria-label="Email address">
	<input name="website" hidden autocomplete="off">
	<button type="submit">Send me the guide</button>
	<small>Join our newsletter. Unsubscribe anytime. <?php the_privacy_policy_link(); ?></small>
	<div role="status"></div></form>
	<?php
}
function sync( $row ) {
	global $wpdb;
	$token = mail_token();
	if ( ! $token || ! on( 'email' ) || $row->synced ) { return; }
	$claimed = $wpdb->query( $wpdb->prepare( 'UPDATE %i SET attempted=%d WHERE id=%d AND attempted<%d AND synced=0', table( 'subscribers' ), time(), $row->id, time() - 300 ) );
	if ( ! $claimed ) { return; }
	$payload = [ 'email'=>$row->email ];
	if ( $row->group_id ) { $payload['groups'] = [ (string) $row->group_id ]; }
	$response = wp_remote_post( 'https://connect.mailerlite.com/api/subscribers', [
		'headers'=>[ 'Authorization'=>'Bearer ' . $token,'Content-Type'=>'application/json','Accept'=>'application/json' ],
		'timeout'=>4,'redirection'=>0,'body'=>wp_json_encode( $payload ),
	] );
	if ( in_array( wp_remote_retrieve_response_code( $response ), [ 200,201 ], true ) ) {
		$wpdb->update( table( 'subscribers' ), [ 'synced'=>1 ], [ 'id'=>$row->id ] );
	}
}
add_action( 'daymark_retry', function () {
	global $wpdb;
	if ( on( 'email' ) && mail_token() ) {
		foreach ( $wpdb->get_results( $wpdb->prepare( 'SELECT * FROM %i WHERE synced=0 AND attempted<%d ORDER BY attempted,id LIMIT 10', table( 'subscribers' ), time() - 300 ) ) as $row ) { sync( $row ); }
	}
} );
endpoint( 'email', function ( $r ) {
	global $wpdb;
	$cat = category( absint( $r['post'] ) );
	$g = gift( $cat );
	$email = is_string( $r['email'] ) ? sanitize_email( $r['email'] ) : '';
	if ( ! $g || ! is_string( $r['email'] ) || $email !== trim( $r['email'] ) || ! is_email( $email ) || strlen( $email ) > 191 || ! in_array( $r['website'], [ null, '' ], true ) ) {
		return new \WP_Error( 'invalid', 'Invalid or limited submission', [ 'status'=>400 ] );
	}
	if ( ! consume_budget( 'address:' . strtolower( $email ), 3 ) ) {
		return new \WP_Error( 'daymark_rate', 'Wait one minute and try again.', [ 'status'=>429 ] );
	}
	$db = table( 'subscribers' );
	$ok = $wpdb->query( $wpdb->prepare( 'INSERT INTO %i (email,category,group_id,created,source_post,notice_version) VALUES (%s,%d,%s,%s,%d,%s) ON DUPLICATE KEY UPDATE email=VALUES(email)', $db, $email, $cat, $g['group'], current_time( 'mysql', true ), absint( $r['post'] ), 'newsletter-v1' ) );
	if ( false === $ok ) { return new \WP_Error( 'database', 'Storage unavailable', [ 'status'=>503 ] ); }
	$row = $wpdb->get_row( $wpdb->prepare( 'SELECT * FROM %i WHERE email=%s AND category=%d', $db, $email, $cat ) );
	if ( $row ) { sync( $row ); }
	return [ 'redirect'=>add_query_arg( 'daymark_gift', $cat, $g['thanks'] ) ];
} );
add_action( 'admin_post_daymark_csv', function () {
	global $wpdb;
	guard( 'daymark_csv' );
	nocache_headers();
	header( 'Content-Type: text/csv; charset=utf-8' );
	header( 'Content-Disposition: attachment; filename=theme-subscribers.csv' );
	$out = fopen( 'php://output', 'w' );
	fputcsv( $out, [ 'ID','Email','Category','Group','UTC','Synced','Source post','Notice' ], ',', '"', '' );
	$id = 0;
	do {
		$rows = $wpdb->get_results( $wpdb->prepare( 'SELECT id,email,category,group_id,created,synced,source_post,notice_version FROM %i WHERE id>%d ORDER BY id LIMIT 500', table( 'subscribers' ), $id ), ARRAY_A );
		foreach ( $rows as $row ) {
			$id = $row['id'];
			$row = array_map( __NAMESPACE__ . '\\csv_value', $row );
			fputcsv( $out, $row, ',', '"', '' );
		}
	} while ( 500 === count( $rows ) );
	fclose( $out );
	exit;
} );
function csv_value( $value ) {
	return preg_match( '/^\s*[=+@-]/', (string) $value ) ? "'" . $value : $value;
}
function thanks() {
	return on( 'offer' ) && ( is_page_template( 'page-thank-you.php' ) || is_page( 'thank-you' ) );
}
