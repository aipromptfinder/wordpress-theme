<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

function modules() {
	return [
		'cut'        => 'Pinterest Save & Photo Covers',
		'pin_clicks' => 'Pinterest Save click counts',
		'speed'      => 'Guest speed optimizations',
		'homepage'   => 'Editorial homepage',
		'navigator'  => 'Homepage Outcome Navigator',
		'studios'    => 'Interactive Niche Studios (Room, Recipe, Prompt, Coloring)',
		'pin_studio' => 'Lazy-loaded Pinterest Pin Studio (1000×1500)',
		'metadata'   => 'Article metadata',
		'design'     => 'Custom design and presets',
		'setup'      => 'Readiness wizard',
		'context'    => 'In-App Browser Compact Header',
		'pill'       => 'Next Story Floating Pill',
		'badge'      => 'Discover trust badge',
		'dock'       => 'Scroll-up dock',
		'poll'       => 'Reader Pulse',
		'guardian'   => 'Editor readiness checks',
		'robots'     => 'Large image preview',
		'schema'     => 'Article schema',
		'quote'      => 'Quote shortcode',
		'share'      => 'Automatic share row',
		'reading'    => 'Reading typography',
		'progress'   => 'Progress bar',
		'toc'        => 'Table of contents',
		'inline'     => 'Read Next cards',
		'grid'       => 'Keep Reading grid',
		'pins'       => 'Category Start Here',
		'ads'        => 'Ad slots',
		'author'     => 'Author box',
		'disclosure' => 'Editorial disclosure',
		'email'      => 'Inline signup and MailerLite sync',
		'slide'      => 'Delayed signup (requires inline signup)',
		'offer'      => 'Thank-you page and offer',
	];
}

function module_groups() {
	return [
		'Reading & Mobile UX' => [
			'reading'  => '17px body rhythm, crisp measure, and clean vertical spacing.',
			'progress' => 'Fixed top reading progress bar with lightweight vanilla JS.',
			'toc'      => 'Collapsible “In This Guide” table of contents from headings.',
			'metadata' => 'Author, updated date, and auto-calculated read time.',
			'context'  => 'Compact header layout inside Facebook and in-app browsers.',
			'cut'      => 'Pinterest Save controls and reader-made photo covers.',
			'pin_clicks' => 'Count guest clicks on article Pinterest Save links. Stores one total per post. See Overview for results. Off in all presets.',
			'quote'    => 'Shortcode for shareable pull-quote cards.',
			'share'    => 'Automatic share and copy-link row on articles.',
		],
		'Second-Click Discovery' => [
			'homepage'   => 'Auto-populating visual editorial mosaic homepage driven by latest posts.',
			'navigator'  => 'Two-question Outcome Navigator matching readers to real published guides.',
			'studios'    => 'Enables interactive Room Plan, Recipe, Prompt, Coloring & Field Note blocks.',
			'pin_studio' => 'Adds lazy-loaded 1000×1500 Canvas Pin Studio button on article hero photos.',
			'inline'     => 'Mid-article “Read Next” cards between complete sections.',
			'grid'     => 'Deduplicated bottom “Keep Reading” post grid.',
			'pins'     => 'Pin selected pillar guides in a “Start Here” category hub.',
			'pill'     => 'Subtle floating next-story pill on mobile scroll.',
			'dock'     => 'Scroll-up recirculation dock with top next reads.',
			'poll'     => 'Single-tap Reader Pulse engagement poll.',
		],
		'Monetization & Email Funnel' => [
			'ads'   => 'Zero-CLS ad slots with reserved dimensions and preview mode.',
			'email' => 'Category-matched inline opt-in with MailerLite sync and local backup.',
			'slide' => 'Delayed slide-up opt-in after scrolling past the inline box.',
			'offer' => 'Monetized Thank-You template with countdown tripwire offer.',
		],
		'Trust, Schema & Compliance' => [
			'author'     => 'Automatic end-of-post author card with photo and bio.',
			'disclosure' => 'Global affiliate and editorial disclosure under articles.',
			'badge'      => 'Updated date and reviewer trust badge near the top.',
			'guardian'   => 'Editor sidebar checks for Discover image and schema readiness.',
			'robots'     => 'Enables max-image-preview:large when indexing is allowed.',
			'schema'     => 'Structured Article + Recipe JSON-LD output when no SEO plugin is active.',
			'setup'      => 'Live launch checklist and one-click starter page drafts.',
		],
		'Speed & Editorial Tools' => [
			'speed'  => 'Dequeues unnecessary front-end assets for guest visitors.',
			'design' => 'One-click Looks, typography sliders, and JSON import/export.',
		],
	];
}

function module_profiles() {
	return [
		'pinterest' => [
			'label'   => 'Pinterest Blog (Recommended)',
			'desc'    => 'Mobile reading UX, Pinterest covers, Pin Studio, interactive niche blocks, Outcome Navigator, trust badges, and setup tools. Keeps ads and email off until configured.',
			'modules' => [ 'cut', 'speed', 'homepage', 'navigator', 'studios', 'pin_studio', 'metadata', 'design', 'setup', 'badge', 'guardian', 'robots', 'schema', 'reading', 'progress', 'toc', 'inline', 'grid', 'pins', 'author', 'disclosure', 'offer' ],
		],
		'minimal' => [
			'label'   => 'Speed Minimal',
			'desc'    => 'Leanest possible footprint: core reading typography, metadata, TOC, speed optimizations, robots, and schema only.',
			'modules' => [ 'speed', 'metadata', 'design', 'robots', 'schema', 'reading', 'progress', 'toc', 'author', 'disclosure' ],
		],
		'growth' => [
			'label'   => 'Full Growth Suite',
			'desc'    => 'Enables polls, in-app header, recirculation docks, ads, email capture and tripwire offer. Pinterest click counts stay off.',
			'modules' => array_diff( array_keys( modules() ), [ 'pin_clicks' ] ),
		],
	];
}

function fields( $tab, $cat ) {
	if ( 'ads' === $tab ) {
		$f = [ 'frequency'=>'Paragraph interval (minimum 2)', 'preview'=>'Placeholder preview mode' ];
		$f['excluded_posts'] = 'Excluded post IDs';
		$f['excluded_categories'] = 'Excluded category IDs';
		foreach ( slots() as $key=>$label ) { $f[ 'ad_' . $key ] = $label; }
		return $f;
	}
	if ( 'email' === $tab ) {
		$f = [ 'token'=>'MailerLite token (blank retains existing)', 'clear'=>'Remove stored database token' ];
		foreach ( [ 'title'=>'Headline','pitch'=>'Short pitch','image'=>'Preview attachment ID','url'=>'Download URL','group'=>'MailerLite group ID','thanks'=>'Same-site thank-you page URL' ] as $k=>$label ) { $f[ "gift_{$cat}_$k" ] = $label; }
		return $f;
	}
	if ( 'offer' === $tab ) {
		return [ 'product'=>'Product title','image'=>'Attachment ID','price'=>'Price (e.g. $9)','benefits'=>'Three benefits, one per line','checkout'=>'Checkout URL','minutes'=>'Countdown duration in minutes' ];
	}
	if ( 'content' === $tab ) {
		return [
			'question'         => 'Poll question',
			'choices'          => '3–4 options, one per line',
			'notice'           => 'Affiliate and editorial disclosure',
			'ga4_id'           => 'Google Analytics 4 Measurement ID',
			'gsc_verify'       => 'Google Search Console verification token',
			'pinterest_verify' => 'Pinterest domain verification token',
			'bing_verify'      => 'Bing Webmaster verification token',
			'ads_txt'          => 'ads.txt contents',
			'spam_guard'       => 'Block comment spam (honeypot + link filter)',
			'hide_comment_url' => 'Remove Website URL field from comment form',
		];
	}
	return [];
}

function subscriber_stats() {
	global $wpdb;
	$empty = [ 'installed' => false, 'total' => 0, 'synced' => 0, 'pending' => 0, 'recent' => [] ];
	if ( ! isset( $wpdb ) || ! is_object( $wpdb ) ) { return $empty; }
	$db = table( 'subscribers' );
	$exists = $wpdb->get_var( $wpdb->prepare( 'SHOW TABLES LIKE %s', $wpdb->esc_like( $db ) ) );
	if ( $exists !== $db ) { return $empty; }
	$row = $wpdb->get_row( $wpdb->prepare( 'SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN synced=1 THEN 1 ELSE 0 END),0) AS synced, COALESCE(SUM(CASE WHEN synced=0 THEN 1 ELSE 0 END),0) AS pending FROM %i', $db ), ARRAY_A );
	$recent = $wpdb->get_results( $wpdb->prepare( 'SELECT id,email,category,group_id,created,synced,source_post FROM %i ORDER BY id DESC LIMIT 10', $db ), ARRAY_A );
	return [
		'installed' => true,
		'total'     => (int) ( $row['total'] ?? 0 ),
		'synced'    => (int) ( $row['synced'] ?? 0 ),
		'pending'   => (int) ( $row['pending'] ?? 0 ),
		'recent'    => is_array( $recent ) ? $recent : [],
	];
}

function guard( $action ) {
	if ( 'POST' !== ( $_SERVER['REQUEST_METHOD'] ?? '' ) || ! current_user_can( 'manage_options' ) ) { wp_die( 'Access denied' ); }
	check_admin_referer( $action );
}

function action_button( $action, $label, $variant = 'secondary' ) {
	$btn_class = 'primary' === $variant ? 'button button-primary' : 'button';
	echo '<form class="dm-inline-form" method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '"><input type="hidden" name="action" value="' . esc_attr( $action ) . '">';
	wp_nonce_field( $action );
	echo '<button type="submit" class="' . esc_attr( $btn_class ) . '">' . esc_html( $label ) . '</button></form>';
}

function render_notice() {
	$code = sanitize_key( $_GET['dm_notice'] ?? '' );
	$map = [
		'saved'           => [ 'success', 'Settings saved.' ],
		'cache_purged'    => [ 'success', 'Cache purged across Daymark, object cache, and detected page-cache plugins.' ],
		'author_saved'    => [ 'success', 'Your author profile was updated.' ],
		'preset_applied'  => [ 'success', 'Module profile applied.' ],
		'pages_created'   => [ 'success', 'Missing starter pages were created as drafts. Review and publish them below.' ],
		'pages_none'      => [ 'info', 'All 4 core pages already exist.' ],
		'look_applied'    => [ 'success', 'Design Look activated.' ],
		'topic_saved'     => [ 'success', 'Homepage topic updated.' ],
		'design_imported' => [ 'success', 'Design JSON imported.' ],
		'design_reset'    => [ 'success', 'Design reset to Clean Neutral.' ],
		'ads_paused'      => [ 'warning', 'Emergency ad pause is now active. Clear page caches if needed.' ],
		'ads_resumed'     => [ 'success', 'Emergency ad pause cleared.' ],
		'retention_saved' => [ 'success', 'Local subscriber retention updated.' ],
		'draft_created'   => [ 'success', 'HTML imported into a new WordPress draft post.' ],
		'invalid_input'   => [ 'error', 'Some input was rejected. Please check field formatting and try again.' ],
	];
	if ( ! isset( $map[ $code ] ) ) { return; }
	[ $type, $text ] = $map[ $code ];
	echo '<div class="notice notice-' . esc_attr( $type ) . ' is-dismissible dm-notice"><p>' . esc_html( $text ) . '</p></div>';
}

function theme_version() {
	if ( function_exists( 'wp_get_theme' ) ) {
		$v = wp_get_theme()->get( 'Version' );
		if ( is_string( $v ) && '' !== $v ) { return $v; }
	}
	return '2.4.3';
}

add_action( 'admin_menu', function () {
	add_menu_page( 'Theme Growth Engine', 'Theme Growth Engine', 'manage_options', 'daymark', __NAMESPACE__ . '\\admin', 'dashicons-chart-area' );
} );

function admin() {
	$tabs = [
		'overview' => 'Overview',
		'modules'  => 'Modules',
		'design'   => 'Design & Looks',
		'ads'      => 'Ad Slots',
		'email'    => 'Subscribers',
		'offer'    => 'Offer',
		'content'  => 'Editorial',
		'trust'    => 'Readiness',
		'security' => 'Security Center',
		'importer' => 'HTML Importer',
	];
	$tab = sanitize_key( $_GET['tab'] ?? 'overview' );
	if ( ! isset( $tabs[ $tab ] ) ) { $tab = 'overview'; }
	$cat = absint( $_GET['category'] ?? 0 );

	$all_mods = modules();
	$enabled_count = count( array_intersect( array_keys( $all_mods ), (array) opt( 'enabled', defaults() ) ) );
	$total_mods = count( $all_mods );
	$checks = function_exists( __NAMESPACE__ . '\\readiness_checks' ) ? readiness_checks() : [];
	$checks_total = count( $checks );
	$checks_ok = count( array_filter( $checks, static fn( $c ) => ! empty( $c['ok'] ) ) );
	$subs = subscriber_stats();
	$active_slots = 0;
	foreach ( array_keys( slots() ) as $sk ) {
		if ( '' !== trim( (string) opt( 'ad_' . $sk ) ) ) { ++$active_slots; }
	}
	$design_settings = settings();
	$look_label = looks()[ $design_settings['look'] ][0] ?? 'Clean Neutral';
	$is_https = 'https' === wp_parse_url( home_url(), PHP_URL_SCHEME );
	$paused = ads_paused();
	$ads_on = on( 'ads' );
	$ml_src = token_source();

	echo '<div class="wrap daymark-admin">';
	echo '<header class="dm-head"><div class="dm-head-title"><span class="dm-kicker">Daymark · v' . esc_html( theme_version() ) . '</span><h1>Theme Growth Engine</h1></div>';
	echo '<div class="dm-pills">';
	echo '<span class="dm-pill dm-pill--muted">Look: ' . esc_html( $look_label ) . '</span>';
	echo '<span class="dm-pill ' . ( $paused ? 'dm-pill--warn' : ( $ads_on ? 'dm-pill--ok' : 'dm-pill--muted' ) ) . '">' . esc_html( $paused ? 'Ads Paused' : ( $ads_on ? 'Ads Enabled' : 'Ads Off' ) ) . '</span>';
	echo '<span class="dm-pill ' . ( $is_https ? 'dm-pill--ok' : 'dm-pill--warn' ) . '">' . esc_html( $is_https ? 'HTTPS Active' : 'Local HTTP' ) . '</span>';
	if ( function_exists( __NAMESPACE__ . '\\purge_cache_url' ) ) {
		echo '<a class="button button-secondary" href="' . esc_url( purge_cache_url( admin_url( 'admin.php?page=daymark&tab=' . $tab ) ) ) . '">Purge Cache</a>';
	}
	echo '</div></header>';

	echo '<section class="dm-kpis" aria-label="Theme status summary">';
	echo '<a class="dm-kpi" href="?page=daymark&amp;tab=trust"><span class="dm-kpi-label">Launch Readiness</span><strong class="dm-kpi-val">' . esc_html( $checks_ok . ' / ' . $checks_total ) . '</strong><span class="dm-kpi-meta">checks passed</span><span class="dm-kpi-bar"><i style="width:' . ( $checks_total ? (int) round( ( $checks_ok / $checks_total ) * 100 ) : 0 ) . '%"></i></span></a>';
	echo '<a class="dm-kpi" href="?page=daymark&amp;tab=modules"><span class="dm-kpi-label">Active Modules</span><strong class="dm-kpi-val">' . esc_html( $enabled_count . ' / ' . $total_mods ) . '</strong><span class="dm-kpi-meta">features enabled</span></a>';
	echo '<a class="dm-kpi" href="?page=daymark&amp;tab=email"><span class="dm-kpi-label">Subscribers</span><strong class="dm-kpi-val">' . esc_html( (string) $subs['total'] ) . '</strong><span class="dm-kpi-meta">' . esc_html( $subs['synced'] . ' synced · ' . $subs['pending'] . ' pending · ' . ( 'missing' === $ml_src ? 'MailerLite missing' : 'via ' . $ml_src ) ) . '</span></a>';
	echo '<a class="dm-kpi" href="?page=daymark&amp;tab=ads"><span class="dm-kpi-label">Ad Placements</span><strong class="dm-kpi-val">' . esc_html( $active_slots . ' / 5' ) . '</strong><span class="dm-kpi-meta">' . esc_html( $paused ? 'Emergency pause active' : ( opt( 'preview' ) ? 'Preview boxes on' : 'Live code only' ) ) . '</span></a>';
	echo '</section>';

	render_notice();

	echo '<nav class="nav-tab-wrapper" aria-label="Theme Growth Engine sections">';
	foreach ( $tabs as $id => $label ) {
		echo '<a class="nav-tab ' . ( $tab === $id ? 'nav-tab-active' : '' ) . '" href="?page=daymark&amp;tab=' . esc_attr( $id ) . '"' . ( $tab === $id ? ' aria-current="page"' : '' ) . '>' . esc_html( $label ) . '</a>';
	}
	echo '</nav>';

	switch ( $tab ) {
		case 'overview':
			render_overview_tab( $checks );
			break;
		case 'modules':
			render_modules_tab();
			break;
		case 'design':
			design_tools();
			break;
		case 'ads':
			render_ads_tab();
			break;
		case 'email':
			render_email_tab( $cat, $subs );
			break;
		case 'offer':
			render_offer_tab();
			break;
		case 'content':
			render_content_tab();
			break;
		case 'trust':
			render_trust_tab();
			break;
		case 'security':
			security_panel();
			break;
		case 'importer':
			if ( function_exists( __NAMESPACE__ . '\\render_importer_tab' ) ) { render_importer_tab(); }
			break;
	}
	echo '</div>';
}

function render_overview_tab( $checks ) {
	$pending = array_values( array_filter( $checks, static fn( $c ) => empty( $c['ok'] ) ) );
	echo '<div class="dm-grid-2">';
	echo '<section class="dm-card"><div class="dm-card-head"><div><h2>Next Steps</h2><p class="dm-muted">Incomplete launch and monetization checks, ordered for quick setup.</p></div><span class="dm-pill ' . ( $pending ? 'dm-pill--warn' : 'dm-pill--ok' ) . '">' . esc_html( $pending ? count( $pending ) . ' remaining' : 'All clear' ) . '</span></div>';
	if ( ! $pending ) {
		echo '<div class="dm-empty-ok"><strong>Site ready for launch.</strong><p class="dm-muted">Every core readiness check is green. You can still review ads, offers, and design tokens across the tabs above.</p></div>';
	} else {
		echo '<ul class="dm-check-list">';
		foreach ( $pending as $item ) {
			echo '<li class="dm-check-row is-pending"><span class="dm-check-icon" aria-hidden="true">!</span><div class="dm-check-copy"><strong>' . esc_html( $item['label'] ) . '</strong><span>' . esc_html( $item['detail'] ) . '</span></div>';
			if ( ! empty( $item['action_url'] ) && ! empty( $item['action_label'] ) ) {
				echo '<a class="button button-small" href="' . esc_url( $item['action_url'] ) . '">' . esc_html( $item['action_label'] ) . '</a>';
			}
			echo '</li>';
		}
		echo '</ul>';
		echo '<div class="dm-card-actions"><a class="button" href="?page=daymark&amp;tab=trust">Open Readiness</a><a class="button" href="?page=daymark&amp;tab=security">Open Security Center</a></div>';
	}
	echo '</section>';

	echo '<section class="dm-card"><h2>One-Click Module Profiles</h2><p class="dm-muted">Apply a balanced configuration instantly. You can still fine-tune individual switches in Modules.</p>';
	echo '<div class="dm-profile-list">';
	foreach ( module_profiles() as $slug => $profile ) {
		echo '<div class="dm-profile-card"><div><h3>' . esc_html( $profile['label'] ) . '</h3><p class="dm-muted">' . esc_html( $profile['desc'] ) . '</p><small>' . esc_html( count( $profile['modules'] ) . ' modules' ) . '</small></div>';
		echo '<form class="dm-inline-form" method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '"><input type="hidden" name="action" value="daymark_preset_modules"><input type="hidden" name="profile" value="' . esc_attr( $slug ) . '">';
		wp_nonce_field( 'daymark_preset_modules' );
		echo '<button type="submit" class="button' . ( 'pinterest' === $slug ? ' button-primary' : '' ) . '">Apply</button></form></div>';
	}
	echo '</div></section>';
	echo '</div>';

	render_delivery_summary();
	render_pin_clicks();
	render_audit_card( 15 );
}

function render_delivery_summary() {
	global $wpdb;
	if ( '1.5.0' !== get_option( 'daymark_storage_version' ) ) { return; }
	$rows = $wpdb->get_results( $wpdb->prepare(
		'SELECT source_post, COUNT(*) AS signups, SUM(CASE WHEN synced=0 THEN 1 ELSE 0 END) AS pending
		 FROM %i WHERE created >= %s GROUP BY source_post ORDER BY signups DESC, source_post LIMIT 5',
		table( 'subscribers' ), gmdate( 'Y-m-d H:i:s', time() - 30 * DAY_IN_SECONDS )
	) );
	echo '<section class="dm-card"><h2>Top signup sources · Last 30 days</h2><p class="dm-muted">Counts reflect retained signup records. Pending means local only or awaiting MailerLite sync.</p>';
	if ( $wpdb->last_error ) {
		echo '<p>Subscriber data unavailable. Check Security Center.</p>';
	} elseif ( ! $rows ) {
		echo '<p>No retained signups in this period.</p>';
	} else {
		echo '<table class="widefat striped"><thead><tr><th>Source</th><th>Signups</th><th>Pending</th></tr></thead><tbody>';
		foreach ( $rows as $row ) {
			$title = $row->source_post ? ( get_the_title( $row->source_post ) ?: 'Deleted post' ) : 'Homepage or unknown';
			echo '<tr><td>' . esc_html( $title ) . '</td><td>' . absint( $row->signups ) . '</td><td>' . absint( $row->pending ) . '</td></tr>';
		}
		echo '</tbody></table>';
	}
	echo '</section>';
}

function render_modules_tab() {
	$all_mods = modules();
	$hints = [];
	echo '<form class="dm-card" method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
	echo '<input type="hidden" name="action" value="daymark_save"><input type="hidden" name="tab" value="modules"><input type="hidden" name="category" value="0">';
	wp_nonce_field( 'daymark_save_modules0' );
	echo '<div class="dm-card-head"><div><h2>Theme Modules</h2><p class="dm-muted">Toggle features cleanly with zero plugins. Configure ads and subscriber settings before enabling them on live traffic.</p></div><button type="submit" class="button button-primary">Save modules</button></div>';
	foreach ( module_groups() as $group_label => $items ) {
		echo '<fieldset class="dm-module-group"><legend>' . esc_html( $group_label ) . '</legend><div class="dm-switch-grid">';
		foreach ( $items as $key => $hint ) {
			if ( ! isset( $all_mods[ $key ] ) ) { continue; }
			$hints[ $key ] = true;
			echo '<label class="daymark-switch"><input type="checkbox" name="enabled[]" value="' . esc_attr( $key ) . '" ' . checked( on( $key ), true, false ) . '><span class="dm-switch-copy"><strong>' . esc_html( $all_mods[ $key ] ) . '</strong><small>' . esc_html( $hint ) . '</small></span></label>';
		}
		echo '</div></fieldset>';
	}
	foreach ( $all_mods as $key => $label ) {
		if ( isset( $hints[ $key ] ) ) { continue; }
		echo '<label class="daymark-switch"><input type="checkbox" name="enabled[]" value="' . esc_attr( $key ) . '" ' . checked( on( $key ), true, false ) . '><span class="dm-switch-copy"><strong>' . esc_html( $label ) . '</strong></span></label>';
	}
	echo '<div class="dm-card-actions"><button type="submit" class="button button-primary">Save modules</button></div></form>';
}

function render_ads_tab() {
	if ( ! current_user_can( 'unfiltered_html' ) ) {
		echo '<section class="dm-card"><p class="dm-callout dm-callout--warn">Ad scripts require the <code>unfiltered_html</code> capability.</p></section>';
		return;
	}
	if ( ads_paused() ) {
		echo '<div class="dm-callout dm-callout--warn"><div><strong>Emergency ad pause is active.</strong> All Daymark ad slots are suppressed until cleared.</div>';
		if ( ! ( defined( 'DAYMARK_DISABLE_ADS' ) && DAYMARK_DISABLE_ADS ) ) {
			action_button( 'daymark_resume_ads', 'Clear emergency pause', 'primary' );
		}
		echo '</div>';
	}
	if ( ! on( 'ads' ) ) {
		echo '<div class="dm-callout dm-callout--info"><div>The <strong>Ad slots</strong> module is currently turned off. Paste scripts now, then enable it in Modules when ready.</div><a class="button" href="?page=daymark&amp;tab=modules">Go to Modules</a></div>';
	}
	$specs = slot_specs();
	$preview = (bool) opt( 'preview' );
	$frequency = absint( opt( 'frequency', 5 ) ) ?: 5;
	echo '<form class="dm-card" method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
	echo '<input type="hidden" name="action" value="daymark_save"><input type="hidden" name="tab" value="ads"><input type="hidden" name="category" value="0">';
	wp_nonce_field( 'daymark_save_ads0' );
	echo '<div class="dm-card-head"><div><h2>Ad Slots (Zero-CLS)</h2><p class="dm-muted">Paste scripts once per placement. Reserved container dimensions prevent layout shift before and after load.</p></div><button type="submit" class="button button-primary">Save ad settings</button></div>';
	echo '<div class="dm-grid-2 dm-ads-controls">';
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-ad-frequency">Paragraph interval (minimum 2)</label><input id="dm-ad-frequency" class="small-text" type="number" min="2" max="20" name="frequency" value="' . esc_attr( (string) $frequency ) . '"><small class="dm-help">Spacing between automatic in-content slots.</small></p>';
	echo '<label class="daymark-switch"><input type="checkbox" name="preview" value="1" ' . checked( $preview, true, false ) . '><span class="dm-switch-copy"><strong>Placeholder preview mode</strong><small>Show labeled boxes where ad code is empty.</small></span></label>';
	echo '</div>';
	foreach ( [ 'excluded_posts'=>'Exclude post IDs', 'excluded_categories'=>'Exclude category IDs' ] as $key=>$label ) {
		echo '<p><label>' . esc_html( $label ) . ' <input class="regular-text" type="text" name="' . esc_attr( $key ) . '" value="' . esc_attr( implode( ', ', (array) opt( $key, [] ) ) ) . '" placeholder="Comma-separated IDs"></label></p>';
	}
	echo '<div class="dm-slot-grid">';
	foreach ( slots() as $key => $label ) {
		$code = (string) opt( 'ad_' . $key );
		$spec = $specs[ $key ] ?? [ 'size' => 'Responsive', 'placement' => '' ];
		$has_code = '' !== trim( $code );
		$pill_class = $has_code ? 'dm-pill--ok' : ( $preview ? 'dm-pill--info' : 'dm-pill--muted' );
		$pill_text = $has_code ? 'Active' : ( $preview ? 'Preview' : 'Empty' );
		echo '<div class="dm-slot-card"><div class="dm-slot-head"><div><h3>' . esc_html( $label ) . '</h3><span class="dm-muted">' . esc_html( $spec['size'] . ' · ' . $spec['placement'] ) . '</span></div><span class="dm-pill ' . esc_attr( $pill_class ) . '">' . esc_html( $pill_text ) . '</span></div>';
		echo '<label class="screen-reader-text" for="dm-ad-' . esc_attr( $key ) . '">' . esc_html( $label ) . ' code</label>';
		echo '<textarea id="dm-ad-' . esc_attr( $key ) . '" class="large-text code" rows="4" name="' . esc_attr( 'ad_' . $key ) . '" placeholder="Paste ad script for ' . esc_attr( $label ) . '">' . esc_textarea( $code ) . '</textarea></div>';
	}
	echo '</div><label class="daymark-switch"><input type="checkbox" name="confirm_ad_code" value="1"><span class="dm-switch-copy"><strong>I reviewed and approve these ad code changes</strong><small>Required when adding, editing or removing code. Only use trusted providers. Scripts can read page content and visitor input.</small></span></label>';
	echo '<div class="dm-card-actions"><button type="submit" class="button button-primary">Save ad settings</button></div></form>';
}

function render_email_tab( $cat, $subs ) {
	$src = token_source();
	$g_title = trim( (string) opt( "gift_{$cat}_title" ) );
	$g_url = trim( (string) opt( "gift_{$cat}_url" ) );
	$g_thanks = trim( (string) opt( "gift_{$cat}_thanks" ) );
	$mapping_ready = '' !== $g_title && safe_destination( $g_url ) && safe_destination( $g_thanks, true );

	echo '<section class="dm-card"><div class="dm-card-head"><div><h2>Subscribers &amp; MailerLite Sync</h2><p class="dm-muted">All signups save locally in WordPress first, then sync to MailerLite when an API credential is configured.</p></div>';
	echo '<div class="dm-card-actions">';
	action_button( 'daymark_csv', 'Export Subscriber CSV', 'secondary' );
	echo '</div></div>';
	echo '<div class="dm-stat-strip">';
	echo '<div><span>Total backups</span><strong>' . esc_html( (string) $subs['total'] ) . '</strong></div>';
	echo '<div><span>Synced</span><strong>' . esc_html( (string) $subs['synced'] ) . '</strong></div>';
	echo '<div><span>Pending sync</span><strong>' . esc_html( (string) $subs['pending'] ) . '</strong></div>';
	echo '<div><span>API credential source</span><strong>' . esc_html( $src ) . '</strong></div>';
	echo '</div>';
	if ( ! $subs['installed'] ) {
		echo '<p class="dm-callout dm-callout--info">The local subscriber table is not installed yet. Ensure database permissions allow table creation for <code>' . esc_html( table( 'subscribers' ) ) . '</code>.</p>';
	}
	echo '</section>';

	echo '<section class="dm-card"><div class="dm-card-head"><div><h2>Category Lead-Magnet Mapping</h2><p class="dm-muted">Choose Default mapping or a specific WordPress category.</p></div>';
	echo '<span class="dm-pill ' . ( $mapping_ready ? 'dm-pill--ok' : 'dm-pill--warn' ) . '">' . esc_html( $mapping_ready ? 'Ready — form will render' : 'Incomplete mapping' ) . '</span></div>';
	echo '<form class="dm-plain-form dm-inline-row" method="get" action="' . esc_url( admin_url( 'admin.php' ) ) . '"><input type="hidden" name="page" value="daymark"><input type="hidden" name="tab" value="email">';
	wp_dropdown_categories( [ 'name'=>'category','show_option_all'=>'Default mapping','hide_empty'=>false,'selected'=>$cat ] );
	echo '<button type="submit" class="button">Load mapping</button></form>';
	if ( ! $mapping_ready ) {
		echo '<p class="dm-muted dm-mt-sm">Requires a Headline, an HTTPS Download URL (or same-site URL), and a same-site Thank-You page URL.</p>';
	}

	echo '<form class="dm-plain-form" method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
	echo '<input type="hidden" name="action" value="daymark_save"><input type="hidden" name="tab" value="email"><input type="hidden" name="category" value="' . absint( $cat ) . '">';
	wp_nonce_field( 'daymark_save_email' . $cat );
	echo '<div class="dm-grid-2">';
	if ( server_managed_token() ) {
		echo '<p class="dm-field">MailerLite credentials are managed through ' . esc_html( $src ) . '. Change DAYMARK_MAILERLITE_TOKEN on the server.</p>';
	} else {
		echo '<p class="dm-field"><label class="dm-field-label" for="dm-ml-token">MailerLite API token (blank retains existing)</label><input id="dm-ml-token" class="regular-text" type="password" name="token" autocomplete="new-password"><small class="dm-help">This field stores the token in WordPress. For production, set DAYMARK_MAILERLITE_TOKEN on the server instead.</small></p>';
	}
	if ( opt( 'token' ) ) {
		echo '<label class="daymark-switch"><input type="checkbox" name="clear" value="1"><span class="dm-switch-copy"><strong>Remove stored database token</strong><small>Does not affect wp-config.php or environment tokens.</small></span></label>';
	}
	foreach ( [ 'title'=>'Headline','pitch'=>'Short pitch','image'=>'Preview attachment ID','url'=>'Download URL','group'=>'MailerLite group ID','thanks'=>'Same-site thank-you page URL' ] as $k => $label ) {
		$field = "gift_{$cat}_$k";
		$val = (string) opt( $field );
		echo '<p class="dm-field"><label class="dm-field-label" for="dm-' . esc_attr( $field ) . '">' . esc_html( $label ) . '</label>';
		echo '<input id="dm-' . esc_attr( $field ) . '" class="regular-text" name="' . esc_attr( $field ) . '" value="' . esc_attr( $val ) . '"></p>';
	}
	echo '</div><div class="dm-card-actions"><button type="submit" class="button button-primary">Save subscriber settings</button></div></form></section>';

	echo '<section class="dm-card"><div class="dm-card-head"><div><h2>Recent Local Backup Subscribers</h2><p class="dm-muted">Last 10 records stored locally.</p></div></div>';
	if ( empty( $subs['recent'] ) ) {
		echo '<p class="dm-muted">No local subscribers recorded yet.</p>';
	} else {
		echo '<div class="dm-table-wrap"><table class="widefat striped dm-table"><thead><tr><th>Email</th><th>Category</th><th>Group</th><th>Created (UTC)</th><th>Status</th></tr></thead><tbody>';
		foreach ( $subs['recent'] as $row ) {
			$synced = ! empty( $row['synced'] );
			echo '<tr><td>' . esc_html( (string) ( $row['email'] ?? '' ) ) . '</td><td>' . esc_html( (string) ( $row['category'] ?? '0' ) ) . '</td><td>' . esc_html( (string) ( $row['group_id'] ?? '—' ) ) . '</td><td>' . esc_html( (string) ( $row['created'] ?? '' ) ) . '</td><td><span class="dm-pill ' . ( $synced ? 'dm-pill--ok' : 'dm-pill--warn' ) . '">' . esc_html( $synced ? 'Synced' : 'Pending' ) . '</span></td></tr>';
		}
		echo '</tbody></table></div>';
	}
	echo '</section>';
}

function render_offer_tab() {
	$product  = (string) opt( 'product' );
	$image    = absint( opt( 'image' ) );
	$price    = (string) opt( 'price' );
	$benefits = (string) opt( 'benefits' );
	$checkout = (string) opt( 'checkout' );
	$minutes  = max( 1, absint( opt( 'minutes', 15 ) ) );
	$thanks_id = function_exists( __NAMESPACE__ . '\\page_id' ) ? page_id( 'thank-you' ) : 0;
	$thanks_url = $thanks_id ? ( get_edit_post_link( $thanks_id, 'raw' ) ?: admin_url( 'post.php?post=' . $thanks_id . '&action=edit' ) ) : admin_url( 'post-new.php?post_type=page' );

	echo '<div class="dm-grid-2">';
	echo '<form class="dm-card" method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
	echo '<input type="hidden" name="action" value="daymark_save"><input type="hidden" name="tab" value="offer"><input type="hidden" name="category" value="0">';
	wp_nonce_field( 'daymark_save_offer0' );
	echo '<h2>Thank-You Page Tripwire Offer</h2><p class="dm-muted">Displayed directly under the instant freebie download button on the Thank You page template.</p>';
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-product">Product title</label><input id="dm-product" class="regular-text" name="product" value="' . esc_attr( $product ) . '"></p>';
	echo '<div class="dm-grid-2"><p class="dm-field"><label class="dm-field-label" for="dm-price">Price (e.g. $9)</label><input id="dm-price" class="regular-text" name="price" value="' . esc_attr( $price ) . '"></p>';
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-minutes">Timer duration (minutes)</label><input id="dm-minutes" class="regular-text" type="number" min="1" max="10080" name="minutes" value="' . esc_attr( (string) $minutes ) . '"></p></div>';
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-image">Attachment ID</label><input id="dm-image" class="regular-text" type="number" min="0" name="image" value="' . esc_attr( (string) $image ) . '"></p>';
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-benefits">Three benefits, one per line</label><textarea id="dm-benefits" class="large-text" rows="4" name="benefits">' . esc_textarea( $benefits ) . '</textarea></p>';
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-checkout">Checkout URL (HTTPS)</label><input id="dm-checkout" class="regular-text" name="checkout" value="' . esc_attr( $checkout ) . '"></p>';
	echo '<div class="dm-card-actions"><button type="submit" class="button button-primary">Save offer</button><a class="button" href="' . esc_url( $thanks_url ) . '">' . esc_html( $thanks_id ? 'Edit Thank-You page' : 'Create Thank-You page' ) . '</a></div></form>';

	$benefit_lines = array_slice( array_values( array_filter( array_map( 'trim', explode( "\n", $benefits ) ), 'strlen' ) ), 0, 3 );
	echo '<section class="dm-card"><h2>Live Tripwire Preview</h2><p class="dm-muted">How your offer card appears below the free download button.</p>';
	echo '<div class="dm-offer-preview">';
	echo '<span class="dm-offer-timer">Offer ends in ' . esc_html( sprintf( '%02d:00', $minutes ) ) . '</span>';
	echo '<h3>' . esc_html( $product ?: 'Your Low-Ticket Guide Title' ) . '</h3>';
	if ( $image ) {
		echo '<div class="dm-offer-img">' . picture( $image, 'medium' ) . '</div>';
	}
	echo '<p class="dm-offer-price">' . esc_html( $price ?: '$9' ) . '</p>';
	echo '<ul>';
	if ( $benefit_lines ) {
		foreach ( $benefit_lines as $line ) { echo '<li>' . esc_html( $line ) . '</li>'; }
	} else {
		echo '<li>First concrete outcome or printable bonus</li><li>Instant download in clean PDF format</li><li>Works alongside the free guide above</li>';
	}
	echo '</ul>';
	echo '<span class="dm-offer-cta">Get instant access · ' . esc_html( $price ?: '$9' ) . '</span>';
	if ( ! $checkout ) {
		echo '<small class="dm-muted">Add a checkout URL to activate this offer on the live page.</small>';
	}
	echo '</div></section>';
	echo '</div>';
}

function render_content_tab() {
	$question = (string) opt( 'question', QUESTION );
	$choices          = (string) opt( 'choices', CHOICES );
	$notice           = (string) opt( 'notice' );
	$ga4_id           = (string) opt( 'ga4_id' );
	$gsc_verify       = (string) opt( 'gsc_verify' );
	$pinterest_verify = (string) opt( 'pinterest_verify' );
	$bing_verify      = (string) opt( 'bing_verify' );
	$ads_txt          = (string) opt( 'ads_txt' );
	$spam_guard       = '0' !== (string) opt( 'spam_guard', '1' );
	$hide_url         = '0' !== (string) opt( 'hide_comment_url', '1' );
	$spam_blocked     = (int) get_option( 'daymark_spam_blocked', 0 );

	echo '<div class="dm-grid-2">';
	echo '<form class="dm-card" method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
	echo '<input type="hidden" name="action" value="daymark_save"><input type="hidden" name="tab" value="content"><input type="hidden" name="category" value="0">';
	wp_nonce_field( 'daymark_save_content0' );
	echo '<h2>Editorial, Verification &amp; Spam Protection</h2>';
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-notice">Global affiliate &amp; editorial disclosure</label><textarea id="dm-notice" class="large-text" rows="4" name="notice" placeholder="This post may contain affiliate links. We earn a small commission at no extra cost to you.">' . esc_textarea( $notice ) . '</textarea></p>';
	if ( '' !== trim( $notice ) ) {
		echo '<div class="dm-disclosure-preview"><small>Live post preview</small><p>' . esc_html( $notice ) . '</p></div>';
	}
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-question">Default Reader Pulse poll question</label><input id="dm-question" class="regular-text" name="question" value="' . esc_attr( $question ) . '"></p>';
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-choices">Poll choices (3–4 options, one per line)</label><textarea id="dm-choices" class="large-text" rows="4" name="choices">' . esc_textarea( $choices ) . '</textarea></p>';
	echo '<hr>';
	echo '<h3>Analytics, Verification &amp; ads.txt</h3>';
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-ga4-id">Google Analytics 4 Measurement ID (optional)</label><input id="dm-ga4-id" class="regular-text" name="ga4_id" placeholder="G-XXXXXXXXXX" value="' . esc_attr( $ga4_id ) . '"><span class="description" style="display:block">Loads async GA4 for guests only (skips logged-in users &amp; Do Not Track). Blank = zero external requests.</span></p>';
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-gsc-verify">Google Search Console verification</label><input id="dm-gsc-verify" class="large-text" name="gsc_verify" placeholder="Token or full &lt;meta name=&quot;google-site-verification&quot; ...&gt;" value="' . esc_attr( $gsc_verify ) . '"></p>';
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-pin-verify">Pinterest domain verification</label><input id="dm-pin-verify" class="large-text" name="pinterest_verify" placeholder="Token or full &lt;meta name=&quot;p:domain_verify&quot; ...&gt;" value="' . esc_attr( $pinterest_verify ) . '"></p>';
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-bing-verify">Bing Webmaster verification</label><input id="dm-bing-verify" class="large-text" name="bing_verify" placeholder="Token or full &lt;meta name=&quot;msvalidate.01&quot; ...&gt;" value="' . esc_attr( $bing_verify ) . '"></p>';
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-ads-txt">Virtual <code>/ads.txt</code> (optional)</label><textarea id="dm-ads-txt" class="large-text code" rows="4" name="ads_txt" placeholder="google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0">' . esc_textarea( $ads_txt ) . '</textarea><span class="description" style="display:block">Served at <code>/ads.txt</code> if no physical file exists.</span></p>';
	echo '<hr>';
	echo '<h3>Spam Comment Blocking <span class="dm-pill dm-pill--ok">' . absint( $spam_blocked ) . ' blocked</span></h3>';
	echo '<p class="dm-field"><label><input type="hidden" name="spam_guard" value="0"><input type="checkbox" name="spam_guard" value="1" ' . checked( $spam_guard, true, false ) . '> Enable built-in spam blocking (honeypot, 2-second timer, link limit, BBCode &amp; pingback filter — zero CAPTCHA)</label></p>';
	echo '<p class="dm-field"><label><input type="hidden" name="hide_comment_url" value="0"><input type="checkbox" name="hide_comment_url" value="1" ' . checked( $hide_url, true, false ) . '> Remove the Website URL spam-magnet field from comment forms</label></p>';
	echo '<div class="dm-card-actions"><button type="submit" class="button button-primary">Save editorial settings</button></div></form>';

	author_fields();
	echo '</div>';
}

function render_trust_tab() {
	if ( on( 'setup' ) ) {
		dashboard();
	} else {
		echo '<section class="dm-card"><p class="dm-callout dm-callout--info">Enable the <strong>Readiness wizard</strong> in Modules to view launch checks and generate starter pages.</p><a class="button" href="?page=daymark&amp;tab=modules">Go to Modules</a></section>';
	}
	echo '<section class="dm-card"><div class="dm-card-head"><div><h2>Security &amp; Runtime Controls</h2><p class="dm-muted">View HTTPS, debug display, database schema, MailerLite source, emergency ad pause, and local subscriber retention.</p></div><a class="button button-primary" href="?page=daymark&amp;tab=security">Open Security Center</a></div></section>';
}

function render_audit_card( $limit = 15 ) {
	$events = array_slice( (array) get_option( 'daymark_security_events', [] ), 0, $limit );
	echo '<section class="dm-card"><h2>Recent Settings Activity</h2><p class="dm-muted">Up to 50 changes retained with WordPress user IDs. No email addresses, credentials or script contents.</p>';
	if ( ! $events ) {
		echo '<p class="dm-muted">No settings changes logged yet.</p>';
	} else {
		echo '<ul class="dm-audit-list">';
		foreach ( $events as $row ) {
			$time = isset( $row['time'] ) ? wp_date( 'Y-m-d H:i T', (int) $row['time'] ) : '';
			$actor = empty( $row['user_id'] ) ? 'User unknown' : 'User #' . absint( $row['user_id'] );
			echo '<li><time>' . esc_html( $time ) . '</time><span>' . esc_html( $actor . ' · ' . ( $row['event'] ?? '' ) ) . '</span></li>';
		}
		echo '</ul>';
	}
	echo '</section>';
}

function author_fields() {
	$id = get_current_user_id();
	echo '<section class="dm-card"><div class="dm-card-head dm-author-head"><div><h2>Your Author Profile</h2><p class="dm-muted">Shown automatically at the end of posts when Author box is enabled.</p></div><div class="dm-author-avatar">' . avatar( $id ) . '</div></div>';
	echo '<form class="dm-plain-form" method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '"><input type="hidden" name="action" value="daymark_author">';
	wp_nonce_field( 'daymark_author' );
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-author-bio">Expertise biography</label><textarea id="dm-author-bio" class="large-text" rows="3" name="description">' . esc_textarea( (string) get_user_meta( $id, 'description', true ) ) . '</textarea></p>';
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-author-photo">Local photo attachment ID</label><input id="dm-author-photo" class="regular-text" type="number" min="0" name="daymark_photo" value="' . esc_attr( (string) get_user_meta( $id, 'daymark_photo', true ) ) . '"></p>';
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-author-social">Authority URL (HTTPS)</label><input id="dm-author-social" class="regular-text" name="daymark_social" value="' . esc_attr( (string) get_user_meta( $id, 'daymark_social', true ) ) . '"></p>';
	echo '<div class="dm-card-actions"><button type="submit" class="button button-primary">Update my profile</button></div></form></section>';
}

add_action( 'admin_post_daymark_save', function () {
	$tab = sanitize_key( $_POST['tab'] ?? '' );
	$cat = absint( $_POST['category'] ?? 0 );
	guard( 'daymark_save_' . $tab . $cat );
	if ( ! in_array( $tab, [ 'modules', 'ads', 'email', 'offer', 'content' ], true ) || ( $cat && ( 'email' !== $tab || ! term_exists( $cat, 'category' ) ) ) ) {
		wp_die( 'Invalid settings section.' );
	}
	if ( 'ads' === $tab && ! current_user_can( 'unfiltered_html' ) ) {
		wp_die( 'Access denied' );
	}
	$o = (array) get_option( 'daymark_settings', [] );
	if ( 'modules' === $tab ) {
		$o['enabled'] = array_values( array_intersect( array_keys( modules() ), array_map( 'sanitize_key', (array) ( $_POST['enabled'] ?? [] ) ) ) );
	}
	$changed_slots = [];
	$old_token = $o['token'] ?? '';
	foreach ( fields( $tab, $cat ) as $key => $label ) {
		if ( in_array( $key, [ 'excluded_posts', 'excluded_categories' ], true ) ) {
			if ( ! isset( $_POST[ $key ] ) ) { continue; }
			$ids = wp_unslash( $_POST[ $key ] );
			if ( ! is_string( $ids ) || strlen( $ids ) > 4096 || ! preg_match( '/^[0-9,\s]*$/D', $ids ) ) {
				wp_die( 'Enter only numeric IDs separated by commas.' );
			}
			$o[ $key ] = array_values( array_filter( wp_parse_id_list( $ids ) ) );
			continue;
		}
		// Only an explicitly submitted empty textarea should clear a placement.
		if ( str_starts_with( $key, 'ad_' ) && ! isset( $_POST[ $key ] ) ) { continue; }
		$v = wp_unslash( $_POST[ $key ] ?? '' );
		if ( ! is_string( $v ) ) { continue; }
		if ( 'clear' === $key ) {
			if ( '1' === $v ) { unset( $o['token'] ); }
			continue;
		}
		if ( 'preview' === $key ) {
			$o['preview'] = '1' === $v ? 1 : 0;
			continue;
		}
		if ( 'token' === $key ) {
			$trimmed = trim( $v );
			if ( '' === $trimmed ) { continue; }
			if ( server_managed_token() ) { wp_die( 'MailerLite credentials are managed on the server.' ); }
			if ( '1' === ( $_POST['clear'] ?? '' ) ) { wp_die( 'Choose either replacement or removal of the stored token.' ); }
			if ( ! preg_match( '/\A[!-~]{1,4096}\z/', $trimmed ) ) { wp_die( 'Invalid API credential.' ); }
			$o['token'] = $trimmed;
			continue;
		}
		if ( strlen( $v ) > ( str_starts_with( $key, 'ad_' ) ? 131072 : 4096 ) ) {
			wp_die( 'Field exceeds the size limit.' );
		}
		if ( str_starts_with( $key, 'ad_' ) ) {
			// Browsers normalize textarea line endings even on a settings-only save.
			$code = str_replace( [ "\r\n", "\r" ], "\n", trim( $v ) );
			if ( $code === str_replace( [ "\r\n", "\r" ], "\n", trim( $o[ $key ] ?? '' ) ) ) { continue; }
			if ( '1' !== ( $_POST['confirm_ad_code'] ?? '' ) ) {
				wp_die( 'Review and confirm ad code changes before saving.', '', [ 'back_link' => true ] );
			}
			$changed_slots[] = $label;
			$o[ $key ] = $code;
		} elseif ( preg_match( '/(_url|_thanks|checkout)$/', $key ) ) {
			$trimmed = trim( $v );
			if ( '' !== $trimmed && ! safe_destination( $trimmed, str_ends_with( $key, '_thanks' ) ) ) {
				wp_die( 'Use an absolute HTTPS URL. Thank-you pages must share the site origin.' );
			}
			$o[ $key ] = '' === $trimmed ? '' : esc_url_raw( $trimmed, [ 'https', 'http' ] );
		} elseif ( 'minutes' === $key ) {
			$o[ $key ] = min( 10080, max( 1, absint( $v ) ) );
		} elseif ( 'frequency' === $key ) {
			$o[ $key ] = min( 20, max( 2, absint( $v ) ) );
		} elseif ( str_ends_with( $key, 'image' ) ) {
			$o[ $key ] = absint( $v );
		} elseif ( 'ga4_id' === $key ) {
			$trimmed = strtoupper( trim( $v ) );
			if ( '' !== $trimmed && ! valid_ga4_id( $trimmed ) ) { wp_die( 'Enter a valid GA4 Measurement ID (e.g. G-XXXXXXXXXX) or leave blank.' ); }
			$o[ $key ] = $trimmed;
		} elseif ( in_array( $key, [ 'gsc_verify', 'pinterest_verify', 'bing_verify' ], true ) ) {
			$trimmed = trim( $v );
			$clean = valid_verify_token( $trimmed );
			if ( '' !== $trimmed && '' === $clean ) { wp_die( 'Enter a valid verification token or meta tag, or leave blank.' ); }
			$o[ $key ] = $clean;
		} elseif ( 'ads_txt' === $key ) {
			$o[ $key ] = sanitize_ads_txt( $v );
		} elseif ( in_array( $key, [ 'spam_guard', 'hide_comment_url' ], true ) ) {
			$o[ $key ] = '0' === $v ? '0' : '1';
		} elseif ( str_ends_with( $key, '_group' ) ) {
			$trimmed = trim( $v );
			if ( ! preg_match( '/^[0-9]{0,64}$/D', $trimmed ) ) { wp_die( 'Invalid group ID.' ); }
			$o[ $key ] = $trimmed;
		} else {
			$o[ $key ] = sanitize_textarea_field( $v );
		}
	}
	if ( update_option( 'daymark_settings', $o, false ) ) {
		if ( $changed_slots ) {
			audit( 'Ad code changed · ' . implode( ', ', $changed_slots ) );
		} elseif ( $old_token !== ( $o['token'] ?? '' ) ) {
			audit( empty( $o['token'] ) ? 'Database token removed' : 'Database token updated' );
		} else {
			audit( 'Settings updated · ' . $tab );
		}
	}
	wp_safe_redirect( add_query_arg( [ 'page' => 'daymark', 'tab' => $tab, 'category' => $cat, 'dm_notice' => 'saved' ], admin_url( 'admin.php' ) ) );
	exit;
} );

add_action( 'admin_post_daymark_preset_modules', function () {
	guard( 'daymark_preset_modules' );
	$slug = sanitize_key( wp_unslash( $_POST['profile'] ?? '' ) );
	$profiles = module_profiles();
	if ( ! isset( $profiles[ $slug ] ) ) { wp_die( 'Invalid module profile.' ); }
	$o = (array) get_option( 'daymark_settings', [] );
	$o['enabled'] = array_values( array_intersect( array_keys( modules() ), $profiles[ $slug ]['modules'] ) );
	update_option( 'daymark_settings', $o, false );
	audit( 'Module profile applied · ' . $profiles[ $slug ]['label'] );
	wp_safe_redirect( admin_url( 'admin.php?page=daymark&tab=overview&dm_notice=preset_applied' ) );
	exit;
} );

add_action( 'admin_post_daymark_author', function () {
	guard( 'daymark_author' );
	$id = get_current_user_id();
	if ( ! current_user_can( 'edit_user', $id ) ) { wp_die( 'Access denied' ); }
	$social = trim( (string) wp_unslash( $_POST['daymark_social'] ?? '' ) );
	if ( '' !== $social && ! safe_destination( $social ) ) { wp_die( 'Use an absolute HTTPS URL for your authority link.' ); }
	update_user_meta( $id, 'description', sanitize_textarea_field( wp_unslash( $_POST['description'] ?? '' ) ) );
	update_user_meta( $id, 'daymark_photo', absint( $_POST['daymark_photo'] ?? 0 ) );
	update_user_meta( $id, 'daymark_social', '' === $social ? '' : esc_url_raw( $social, [ 'https', 'http' ] ) );
	audit( 'Author profile updated' );
	wp_safe_redirect( admin_url( 'admin.php?page=daymark&tab=content&dm_notice=author_saved' ) );
	exit;
} );

add_action( 'admin_enqueue_scripts', function ( $screen ) {
	if ( 'toplevel_page_daymark' === $screen ) {
		$admin_ver = (string) ( @filemtime( ROOT . 'assets/css/admin.css' ) ?: '2.4.0' );
		wp_enqueue_style( 'daymark-admin', get_theme_file_uri( 'assets/css/admin.css' ), [], $admin_ver );
		if ( 'importer' === sanitize_key( $_GET['tab'] ?? '' ) ) {
			$imp_ver = (string) ( @filemtime( ROOT . 'assets/js/html-importer.js' ) ?: '2.4.0' );
			wp_enqueue_script( 'daymark-importer', get_theme_file_uri( 'assets/js/html-importer.js' ), [], $imp_ver, true );
		}
	}
} );
