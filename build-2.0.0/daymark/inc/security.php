<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

function token_source() {
	if ( defined( 'DAYMARK_MAILERLITE_TOKEN' ) ) { return 'wp-config.php'; }
	if ( false !== getenv( 'DAYMARK_MAILERLITE_TOKEN' ) ) { return 'environment'; }
	return opt( 'token' ) ? 'WordPress database' : 'missing';
}

function mail_token() {
	$value = match ( token_source() ) {
		'wp-config.php' => DAYMARK_MAILERLITE_TOKEN,
		'environment'   => getenv( 'DAYMARK_MAILERLITE_TOKEN' ),
		default         => opt( 'token', '' ),
	};
	return is_string( $value ) && preg_match( '/\A[!-~]{1,4096}\z/', $value ) ? $value : '';
}

function ads_paused() {
	return ( defined( 'DAYMARK_DISABLE_ADS' ) && DAYMARK_DISABLE_ADS ) || get_option( 'daymark_ads_paused', false );
}

function safe_destination( $url, $local = false ) {
	if ( ! is_string( $url ) || strlen( $url ) > 2048 || preg_match( '/[\x00-\x20\\\\]/', $url ) ) { return false; }
	$parts = wp_parse_url( $url );
	$home = wp_parse_url( home_url() );
	if ( ! isset( $parts['host'], $parts['scheme'] ) || isset( $parts['user'] ) || isset( $parts['pass'] ) ) { return false; }
	$same = 0 === strcasecmp( $parts['host'], $home['host'] ) && $parts['scheme'] === $home['scheme']
		&& ( $parts['port'] ?? null ) === ( $home['port'] ?? null );
	if ( $local ) { return $same && $url === wp_validate_redirect( $url, '' ); }
	return $same || 'https' === $parts['scheme'];
}

// Atomic counter updates. A site-wide ceiling bounds the number of per-address buckets.
function consume_budget( $scope, $cap ) {
	global $wpdb;
	$db = table( 'limits' );
	$now = time();
	$key = hash_hmac( 'sha256', $scope . ':' . intdiv( $now, 60 ), wp_salt( 'nonce' ) );
	$created = $wpdb->query( $wpdb->prepare(
		'INSERT INTO %i (bucket,hits,expires) VALUES (%s,0,%d) ON DUPLICATE KEY UPDATE bucket=VALUES(bucket)',
		$db, $key, $now + 120
	) );
	if ( false === $created ) { return false; }
	return 1 === $wpdb->query( $wpdb->prepare( 'UPDATE %i SET hits=hits+1 WHERE bucket=%s AND hits<%d', $db, $key, $cap ) );
}

function request_allowed( $r, $name ) {
	$post = $r['post'];
	if ( ! on( $name ) || strlen( $r->get_body() ) > 8192 || ! $r->is_json_content_type()
		|| ( ! is_string( $post ) && ! is_int( $post ) ) || ! preg_match( '/^[1-9][0-9]{0,17}$/D', (string) $post )
		|| ! is_string( $r['token'] ) || strlen( $r['token'] ) > 32 || ! public_post( (int) $post ) ) {
		return false;
	}
	if ( ! wp_verify_nonce( $r['token'], "daymark_$name$post" ) ) {
		return new \WP_Error( 'daymark_expired', 'Refresh the article and try again.', [ 'status'=>403 ] );
	}
	if ( '1.5.0' !== get_option( 'daymark_storage_version' ) ) {
		return new \WP_Error( 'daymark_storage', 'Temporarily unavailable.', [ 'status'=>503 ] );
	}
	$signup = 'email' === $name;
	if ( ! consume_budget( $name, $signup ? 300 : 3000 ) || ! consume_budget( $name . visitor(), $signup ? 10 : 120 ) ) {
		return new \WP_Error( 'daymark_rate', 'Wait one minute and try again.', [ 'status'=>429 ] );
	}
	return true;
}

function audit( $event ) {
	$history = (array) get_option( 'daymark_security_events', [] );
	array_unshift( $history, [ 'time'=>time(), 'event'=>$event ] );
	update_option( 'daymark_security_events', array_slice( $history, 0, 50 ), false );
}

add_action( 'admin_post_daymark_pause_ads', function () {
	guard( 'daymark_pause_ads' );
	update_option( 'daymark_ads_paused', 1, false );
	audit( 'All theme ads paused' );
	security_return( 'ads_paused' );
} );
add_action( 'admin_post_daymark_resume_ads', function () {
	guard( 'daymark_resume_ads' );
	if ( ! current_user_can( 'unfiltered_html' ) ) { wp_die( 'Access denied' ); }
	delete_option( 'daymark_ads_paused' );
	audit( 'Theme ad pause cleared' );
	security_return( 'ads_resumed' );
} );

function security_return( $notice = '' ) {
	$args = [ 'page' => 'daymark', 'tab' => 'security' ];
	if ( '' !== $notice ) { $args['dm_notice'] = sanitize_key( $notice ); }
	wp_safe_redirect( add_query_arg( $args, admin_url( 'admin.php' ) ) );
	exit;
}

function security_panel() {
	if ( ! current_user_can( 'manage_options' ) ) { wp_die( 'Access denied' ); }
	$days = (int) get_option( 'daymark_retention_days', 0 );
	$schema_ok = '1.5.0' === get_option( 'daymark_storage_version' );
	$ml_src = token_source();
	$ml_ok = (bool) mail_token();
	$cron_ok = (bool) wp_next_scheduled( 'daymark_retry' );
	$debug_bad = WP_DEBUG && WP_DEBUG_DISPLAY;
	$https_pub = 'https' === wp_parse_url( home_url(), PHP_URL_SCHEME );
	$paused = ads_paused();
	$checks = [
		'Admin connection' => [ is_ssl(), is_ssl() ? 'HTTPS detected' : 'Check HTTPS and proxy configuration' ],
		'Public site address' => [ $https_pub, $https_pub ? 'HTTPS configured' : 'Configure HTTPS before launch' ],
		'Debug output' => [ ! $debug_bad, $debug_bad ? 'Disable debug display before launch' : 'WordPress debug display inactive' ],
		'Data tables' => [ $schema_ok, $schema_ok ? 'Schema installed' : 'Migration incomplete. Check database permissions.' ],
		'MailerLite' => [ $ml_ok, $ml_src . ( $ml_ok ? ' · Credential present, delivery unverified' : ' · No usable token. Local backup only.' ) ],
		'Hourly maintenance' => [ $cron_ok, $cron_ok ? 'Scheduled. Execution unverified.' : 'Check WP-Cron' ],
		'Theme ads' => [ ! $paused, $paused ? 'Emergency pause active' : ( on( 'ads' ) ? 'Enabled' : 'Module off' ) ],
		'Hosting firewall, MFA, backups and site isolation' => [ null, 'Unverified. Check with your host.' ],
	];
	echo '<section class="dm-card"><div class="dm-card-head"><div><h2>Security Center</h2><p class="dm-muted">Runtime environment checks, emergency ad kill-switch, and local subscriber retention controls.</p></div></div>';
	echo '<div class="dm-table-wrap"><table class="widefat striped dm-table"><tbody>';
	foreach ( $checks as $label => [ $ok, $state ] ) {
		$pill = null === $ok ? 'dm-pill--muted' : ( $ok ? 'dm-pill--ok' : 'dm-pill--warn' );
		echo '<tr><th>' . esc_html( $label ) . '</th><td><span class="dm-pill ' . esc_attr( $pill ) . '">' . esc_html( $state ) . '</span></td></tr>';
	}
	echo '</tbody></table></div></section>';

	echo '<div class="dm-grid-2">';
	echo '<section class="dm-card"><h2>Emergency Ad Controls</h2><p class="dm-muted">Clear full-page caches after changing ad status. This affects Daymark slots only.</p><div class="dm-card-actions">';
	if ( defined( 'DAYMARK_DISABLE_ADS' ) && DAYMARK_DISABLE_ADS ) {
		echo '<span class="dm-pill dm-pill--warn">Ads locked off in server configuration.</span>';
	} elseif ( ! $paused ) {
		action_button( 'daymark_pause_ads', 'Pause all theme ads', 'secondary' );
	} elseif ( current_user_can( 'unfiltered_html' ) ) {
		action_button( 'daymark_resume_ads', 'Clear emergency pause', 'primary' );
	}
	echo '</div></section>';

	echo '<section class="dm-card"><h2>Local Subscriber Retention</h2>';
	echo '<form class="dm-plain-form" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '" method="post">';
	wp_nonce_field( 'daymark_retention' );
	echo '<input type="hidden" name="action" value="daymark_retention">';
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-retention-days">Days to retain synced records (0 disables deletion)</label>';
	echo '<input id="dm-retention-days" class="small-text" type="number" name="days" min="0" max="3650" required value="' . esc_attr( (string) $days ) . '"></p>';
	echo '<p class="dm-field"><label class="dm-muted"><input type="checkbox" name="confirm" value="1"> I understand a positive value permanently deletes older synced backup rows on the next scheduled runs. Pending rows and MailerLite records are unaffected.</label></p>';
	echo '<div class="dm-card-actions"><button type="submit" class="button button-primary">Save retention</button></div></form></section>';
	echo '</div>';

	echo '<section class="dm-card"><h2>Recent Settings Activity</h2><p class="dm-muted">Last 50 changes, without identities, credentials or script contents.</p>';
	$events = (array) get_option( 'daymark_security_events', [] );
	if ( ! $events ) {
		echo '<p class="dm-muted">No settings changes logged yet.</p>';
	} else {
		echo '<ul class="dm-audit-list">';
		foreach ( $events as $row ) {
			echo '<li><time>' . esc_html( wp_date( 'Y-m-d H:i:s T', $row['time'] ) ) . '</time><span>' . esc_html( $row['event'] ) . '</span></li>';
		}
		echo '</ul>';
	}
	echo '</section>';
}
