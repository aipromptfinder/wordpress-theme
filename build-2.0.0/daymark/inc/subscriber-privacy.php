<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

add_action( 'admin_post_daymark_retention', function () {
	guard( 'daymark_retention' );
	$days = filter_var( $_POST['days'] ?? '', FILTER_VALIDATE_INT, [ 'options'=>[ 'min_range'=>0, 'max_range'=>3650 ] ] );
	if ( false === $days || ( $days && '1' !== ( $_POST['confirm'] ?? '' ) ) ) {
		wp_die( 'Enter 0 to disable deletion or confirm a retention period from 1 to 3650 days.' );
	}
	update_option( 'daymark_retention_days', $days, false );
	audit( 'Local retention changed to ' . $days . ' days' );
	security_return( 'retention_saved' );
} );

add_action( 'daymark_retry', function () {
	global $wpdb;
	if ( '1.5.0' !== get_option( 'daymark_storage_version' ) ) { return; }
	$wpdb->query( $wpdb->prepare( 'DELETE FROM %i WHERE expires<%d', table( 'limits' ), time() ) );
	$days = (int) get_option( 'daymark_retention_days', 0 );
	if ( $days < 1 || $days > 3650 ) { return; }
	$cutoff = gmdate( 'Y-m-d H:i:s', time() - $days * DAY_IN_SECONDS );
	$db = table( 'subscribers' );
	$ids = $wpdb->get_col( $wpdb->prepare( 'SELECT id FROM %i WHERE synced=1 AND created<%s ORDER BY id LIMIT 250', $db, $cutoff ) );
	if ( $ids ) {
		$wpdb->query( $wpdb->prepare( 'DELETE FROM %i WHERE synced=1 AND created<%s AND id<=%d', $db, $cutoff, max( $ids ) ) );
	}
}, 5 );

add_filter( 'wp_privacy_personal_data_exporters', function ( $items ) {
	$items['daymark'] = [ 'exporter_friendly_name'=>'Daymark subscribers', 'callback'=>__NAMESPACE__ . '\\privacy_export' ];
	return $items;
} );
add_filter( 'wp_privacy_personal_data_erasers', function ( $items ) {
	$items['daymark'] = [ 'eraser_friendly_name'=>'Daymark subscribers', 'callback'=>__NAMESPACE__ . '\\privacy_erase' ];
	return $items;
} );

function privacy_export( $email, $page = 1 ) {
	global $wpdb;
	$data = [];
	$rows = $wpdb->get_results( $wpdb->prepare( 'SELECT * FROM %i WHERE email=%s ORDER BY id LIMIT 50 OFFSET %d', table( 'subscribers' ), $email, max( 0, $page - 1 ) * 50 ), ARRAY_A );
	if ( $wpdb->last_error ) { return new \WP_Error( 'db', 'Could not read subscriber records.' ); }
	foreach ( $rows as $row ) {
		$fields = [];
		foreach ( [ 'email'=>'Email', 'created'=>'Signup (UTC)', 'category'=>'Category ID', 'group_id'=>'Group ID', 'synced'=>'Synced', 'source_post'=>'Source post ID', 'notice_version'=>'Notice version' ] as $key=>$title ) {
			$fields[] = [ 'name'=>$title, 'value'=>(string) ( $row[$key] ?? '' ) ];
		}
		$data[] = [ 'group_id'=>'daymark', 'group_label'=>'Daymark subscriptions', 'item_id'=>'daymark-' . $row['id'], 'data'=>$fields ];
	}
	return [ 'data'=>$data, 'done'=>count( $rows ) < 50 ];
}

function privacy_erase( $email ) {
	global $wpdb;
	$count = $wpdb->delete( table( 'subscribers' ), [ 'email'=>$email ], [ '%s' ] );
	if ( false === $count ) { return new \WP_Error( 'db', 'Could not remove local subscriber records.' ); }
	return [
		'items_removed'=>(bool) $count, 'items_retained'=>false, 'done'=>true,
		'messages'=>$count ? [ 'Local records removed. Check MailerLite separately for remote data and subscriptions.' ] : [],
	];
}
