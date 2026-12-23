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
