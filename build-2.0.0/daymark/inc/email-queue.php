<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

// The table is the queue. Never copy subscriber data or credentials into cron arguments.
function queue_email_batch( $delay = 5 ) {
	if ( on( 'email' ) && mail_token() && ! wp_next_scheduled( 'daymark_email_batch' ) ) {
		wp_schedule_single_event( time() + $delay, 'daymark_email_batch' );
	}
}

function sync( $row ) {
	global $wpdb;
	$token = mail_token();
	if ( ! $token || ! on( 'email' ) || $row->synced ) { return 0; }
	$claimed = $wpdb->query( $wpdb->prepare( 'UPDATE %i SET attempted=%d WHERE id=%d AND attempted<%d AND synced=0', table( 'subscribers' ), time(), $row->id, time() - 300 ) );
	if ( ! $claimed ) { return 0; }
	$payload = [ 'email'=>$row->email ];
	if ( $row->group_id ) { $payload['groups'] = [ (string) $row->group_id ]; }
	$response = wp_remote_post( 'https://connect.mailerlite.com/api/subscribers', [
		'headers'=>[ 'Authorization'=>'Bearer ' . $token,'Content-Type'=>'application/json','Accept'=>'application/json' ],
		'timeout'=>4,'redirection'=>0,'body'=>wp_json_encode( $payload ),
	] );
	$status = (int) wp_remote_retrieve_response_code( $response );
	if ( in_array( $status, [ 200,201 ], true ) ) {
		$wpdb->update( table( 'subscribers' ), [ 'synced'=>1 ], [ 'id'=>$row->id ] );
	}
	// Stop the whole batch on provider-wide errors. Row-specific failures stay pending.
	if ( in_array( $status, [ 401,403 ], true ) ) { return HOUR_IN_SECONDS; }
	if ( 429 === $status || 503 === $status ) {
		$retry = (string) wp_remote_retrieve_header( $response, 'retry-after' );
		$seconds = is_numeric( $retry ) ? (int) $retry : (int) strtotime( $retry ) - time();
		return min( DAY_IN_SECONDS, max( 301, $seconds ) );
	}
	return ! $status || $status >= 500 ? 301 : 0;
}
function run_email_batch() {
	global $wpdb;
	if ( ! on( 'email' ) || ! mail_token() || '1.5.0' !== get_option( 'daymark_storage_version' ) ) { return; }
	$pause = (int) get_transient( 'daymark_mail_pause' ) - time();
	if ( $pause > 0 ) {
		queue_email_batch( $pause );
		return;
	}
	$deadline = microtime( true ) + 15;
	$rows = $wpdb->get_results( $wpdb->prepare( 'SELECT id,email,group_id,synced FROM %i WHERE synced=0 AND attempted<%d ORDER BY attempted,id LIMIT 11', table( 'subscribers' ), time() - 300 ) );
	foreach ( $rows as $index => $row ) {
		if ( $index >= 10 || microtime( true ) >= $deadline ) {
			queue_email_batch();
			break;
		}
		$delay = sync( $row );
		if ( $delay ) {
			set_transient( 'daymark_mail_pause', time() + $delay, $delay );
			queue_email_batch( $delay );
			break;
		}
	}
}
add_action( 'daymark_email_batch', __NAMESPACE__ . '\\run_email_batch' );
add_action( 'daymark_retry', __NAMESPACE__ . '\\run_email_batch' );
