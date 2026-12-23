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
	$g = gift( $id ? category( $id ) : 0 );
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
add_action( 'switch_theme', function () {
	wp_clear_scheduled_hook( 'daymark_email_batch' );
} );

endpoint( 'email', function ( $r ) {
	global $wpdb;
	$cat = $r['post'] ? category( absint( $r['post'] ) ) : 0;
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
	queue_email_batch();
	return [ 'redirect'=>gift_redirect( $cat, $g ) ];
} );
add_action( 'admin_post_daymark_csv', function () {
	global $wpdb;
	guard( 'daymark_csv' );
	audit( 'Subscriber CSV export requested' );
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
