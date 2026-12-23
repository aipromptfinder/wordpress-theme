<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;
function pages() {
	return [
		'about'=>'<h2>Our mission</h2><p>We publish practical reporting and explain how we reach our conclusions. Author profiles accompany our stories.</p>',
		'contact'=>'<h2>Corrections and questions</h2><p>Send the article link and supporting information to ' . esc_html( get_option( 'admin_email' ) ) . '.</p>',
		'privacy-policy'=>'<h2>Reader data</h2><p>We store newsletter signups locally and may send them to MailerLite. We use hashed network addresses to limit votes, and browser storage for signup preferences and offer deadlines. Contact us about access and deletion.</p>',
		'affiliate-disclosure'=>'<h2>How we earn revenue</h2><p>We may receive commissions on purchases through links. Contact us with questions about sourcing, sponsorship or corrections.</p>',
	];
}
function page_labels() {
	return [
		'about'                => 'About page',
		'contact'              => 'Contact page',
		'privacy-policy'       => 'Privacy Policy page',
		'affiliate-disclosure' => 'Affiliate Disclosure page',
	];
}
function page_id( $slug ) {
	if ( 'privacy-policy' === $slug && get_option( 'wp_page_for_privacy_policy' ) && get_post( get_option( 'wp_page_for_privacy_policy' ) ) ) { return (int) get_option( 'wp_page_for_privacy_policy' ); }
	$p = get_page_by_path( $slug );
	if ( $p ) { return $p->ID; }
	$ids = get_posts( [ 'post_type'=>'page','title'=>ucwords( str_replace( '-', ' ', $slug ) ),'post_status'=>'any','fields'=>'ids','numberposts'=>1 ] );
	return $ids[0] ?? 0;
}
add_action( 'admin_post_daymark_pages', function () {
	guard( 'daymark_pages' );
	if ( ! on( 'setup' ) ) { wp_die( 'Enable the setup wizard first.' ); }
	if ( ! current_user_can( 'edit_pages' ) ) { wp_die( 'Access denied' ); }
	$created = 0;
	foreach ( pages() as $slug=>$copy ) {
		if ( ! page_id( $slug ) ) {
			$inserted = wp_insert_post( [ 'post_type'=>'page','post_status'=>'draft','post_name'=>$slug,'post_title'=>ucwords( str_replace( '-', ' ', $slug ) ),'post_content'=>$copy ] );
			if ( $inserted && ! is_wp_error( $inserted ) ) { ++$created; }
		}
	}
	if ( $created ) {
		audit( 'Starter core pages generated (' . $created . ')' );
	}
	wp_safe_redirect( admin_url( 'admin.php?page=daymark&tab=trust&dm_notice=' . ( $created ? 'pages_created' : 'pages_none' ) ) );
	exit;
} );
function readiness_checks() {
	$checks = [];
	$labels = page_labels();
	foreach ( pages() as $slug=>$copy ) {
		$id = page_id( $slug );
		$status = $id ? get_post_status( $id ) : '';
		$ok = $id && 'publish' === $status;
		if ( $ok ) {
			$detail = 'Published';
			$action_label = 'Edit page';
			$action_url = get_edit_post_link( $id, 'raw' ) ?: admin_url( 'post.php?post=' . absint( $id ) . '&action=edit' );
		} elseif ( $id ) {
			$detail = 'Exists as ' . ( $status ?: 'draft' ) . ' — publish to pass';
			$action_label = 'Edit draft';
			$action_url = get_edit_post_link( $id, 'raw' ) ?: admin_url( 'post.php?post=' . absint( $id ) . '&action=edit' );
		} else {
			$detail = 'Missing — create starter draft below';
			$action_label = '';
			$action_url = '';
		}
		$checks[] = [
			'key'          => 'page_' . $slug,
			'label'        => $labels[ $slug ] ?? ucwords( str_replace( '-', ' ', $slug ) ),
			'ok'           => (bool) $ok,
			'detail'       => $detail,
			'action_url'   => $action_url,
			'action_label' => $action_label,
		];
	}
	$https = 'https' === wp_parse_url( home_url(), PHP_URL_SCHEME );
	$checks[] = [
		'key'          => 'https',
		'label'        => 'HTTPS active',
		'ok'           => $https,
		'detail'       => $https ? 'Public site URL uses HTTPS' : 'Switch WordPress Site Address to https:// before launch',
		'action_url'   => $https ? '' : admin_url( 'options-general.php' ),
		'action_label' => $https ? '' : 'General settings',
	];
	$brand_ok = ( function_exists( 'has_custom_logo' ) && has_custom_logo() ) || ( function_exists( 'has_site_icon' ) && has_site_icon() );
	$checks[] = [
		'key'          => 'brand',
		'label'        => 'Site Logo or Site Icon set',
		'ok'           => (bool) $brand_ok,
		'detail'       => $brand_ok ? 'Brand mark configured in Site Identity' : 'Upload a logo or favicon in Site Identity',
		'action_url'   => admin_url( 'customize.php?autofocus[section]=title_tagline' ),
		'action_label' => $brand_ok ? 'Edit identity' : 'Set logo / icon',
	];
	$disc_ok = on( 'disclosure' ) && '' !== trim( (string) opt( 'notice' ) );
	$checks[] = [
		'key'          => 'disclosure',
		'label'        => 'Affiliate & editorial disclosure configured',
		'ok'           => $disc_ok,
		'detail'       => $disc_ok ? 'Module enabled with disclosure text' : 'Enable disclosure module and enter notice text',
		'action_url'   => admin_url( 'admin.php?page=daymark&tab=content' ),
		'action_label' => $disc_ok ? 'Edit notice' : 'Configure notice',
	];
	$preview_ok = (bool) large_preview();
	$checks[] = [
		'key'          => 'robots',
		'label'        => 'WordPress large image preview directive',
		'ok'           => $preview_ok,
		'detail'       => $preview_ok ? 'max-image-preview:large active' : 'Check Search Engine Visibility and SEO robots settings',
		'action_url'   => $preview_ok ? '' : admin_url( 'options-reading.php' ),
		'action_label' => $preview_ok ? '' : 'Reading settings',
	];
	$counts = function_exists( 'wp_count_posts' ) ? wp_count_posts( 'post' ) : (object) [ 'publish' => 0 ];
	$published = (int) ( $counts->publish ?? 0 );
	$checks[] = [
		'key'          => 'post_count',
		'label'        => 'Minimum published posts (10+ for ad networks)',
		'ok'           => $published >= 10,
		'detail'       => $published . ' / 10 published',
		'action_url'   => $published >= 10 ? '' : admin_url( 'post-new.php' ),
		'action_label' => $published >= 10 ? '' : 'Write post',
	];
	$posts = get_posts( [ 'numberposts'=>50, 'has_password'=>false ] );
	$wide = $bio = 0;
	foreach ( $posts as $p ) {
		$wide += (int) (bool) wide( $p->ID );
		$bio += (int) (bool) trim( (string) get_the_author_meta( 'description', $p->post_author ) );
	}
	$n = count( $posts );
	$checks[] = [
		'key'          => 'wide_images',
		'label'        => 'Recent posts with 1200px featured images',
		'ok'           => $n > 0 && $wide === $n,
		'detail'       => $n ? "$wide / $n posts ready" : 'No published posts yet',
		'action_url'   => admin_url( 'edit.php' ),
		'action_label' => 'Review posts',
	];
	if ( ! $n ) {
		$self_bio = (bool) trim( (string) get_the_author_meta( 'description', get_current_user_id() ) );
		$checks[] = [
			'key'          => 'author_bio',
			'label'        => 'Your author biography',
			'ok'           => $self_bio,
			'detail'       => $self_bio ? 'Bio completed' : 'Add a short expertise bio under Editorial',
			'action_url'   => admin_url( 'admin.php?page=daymark&tab=content' ),
			'action_label' => $self_bio ? 'Edit profile' : 'Add bio',
		];
	} else {
		$checks[] = [
			'key'          => 'author_bio',
			'label'        => 'Recent posts with author biographies',
			'ok'           => $bio === $n,
			'detail'       => "$bio / $n posts have author bio",
			'action_url'   => admin_url( 'admin.php?page=daymark&tab=content' ),
			'action_label' => 'Edit profile',
		];
	}
	return $checks;
}
function dashboard() {
	$checks = readiness_checks();
	$total = count( $checks );
	$passed = count( array_filter( $checks, static fn( $c ) => ! empty( $c['ok'] ) ) );
	$missing_pages = 0;
	foreach ( array_keys( pages() ) as $slug ) {
		if ( ! page_id( $slug ) ) { ++$missing_pages; }
	}
	echo '<section class="dm-card">';
	echo '<div class="dm-card-head"><div><h2>Ad-Network &amp; Launch Readiness</h2><p class="dm-muted">Live checks update automatically as you publish legal pages, configure notices, and add posts.</p></div>';
	echo '<span class="dm-pill ' . ( $passed === $total ? 'dm-pill--ok' : 'dm-pill--warn' ) . '">' . esc_html( $passed . ' / ' . $total . ' passed' ) . '</span></div>';
	echo '<progress class="dm-progress" max="' . absint( $total ) . '" value="' . absint( $passed ) . '"></progress>';
	echo '<ul class="dm-check-list">';
	foreach ( $checks as $item ) {
		$ok = ! empty( $item['ok'] );
		echo '<li class="dm-check-row ' . ( $ok ? 'is-ok' : 'is-pending' ) . '">';
		echo '<span class="dm-check-icon" aria-hidden="true">' . ( $ok ? '✓' : '!' ) . '</span>';
		echo '<div class="dm-check-copy"><strong>' . esc_html( $item['label'] ) . '</strong><span>' . esc_html( $item['detail'] ) . '</span></div>';
		if ( ! empty( $item['action_url'] ) && ! empty( $item['action_label'] ) ) {
			echo '<a class="button button-small" href="' . esc_url( $item['action_url'] ) . '">' . esc_html( $item['action_label'] ) . '</a>';
		}
		echo '</li>';
	}
	echo '</ul>';
	echo '<div class="dm-card-actions">';
	if ( $missing_pages ) {
		action_button( 'daymark_pages', 'Create missing starter drafts (' . $missing_pages . ')', 'primary' );
	} else {
		echo '<span class="dm-muted">All 4 core pages exist. Publish any remaining drafts above.</span>';
	}
	echo '<a class="button" href="' . esc_url( admin_url( 'edit.php?post_type=page' ) ) . '">View all pages</a>';
	echo '</div></section>';
}
function profile( $user ) {
	if ( ! on( 'author' ) ) { return; }
	wp_nonce_field( 'daymark_profile', 'daymark_profile_nonce' );
	foreach ( [ 'photo'=>'Local author photo attachment ID','social'=>'Social or authority URL' ] as $field=>$label ) {
		echo '<p><label>' . esc_html( $label ) . ' <input name="daymark_' . esc_attr( $field ) . '" value="' . esc_attr( get_user_meta( $user->ID, 'daymark_' . $field, true ) ) . '"></label></p>';
	}
}
function save_profile( $id ) {
	if ( ! current_user_can( 'edit_user', $id ) || ! wp_verify_nonce( sanitize_text_field( $_POST['daymark_profile_nonce'] ?? '' ), 'daymark_profile' ) ) { return; }
	update_user_meta( $id, 'daymark_photo', absint( $_POST['daymark_photo'] ?? 0 ) );
	update_user_meta( $id, 'daymark_social', esc_url_raw( wp_unslash( $_POST['daymark_social'] ?? '' ) ) );
}
foreach ( [ 'show_user_profile','edit_user_profile' ] as $hook ) { add_action( $hook, __NAMESPACE__ . '\\profile' ); }
foreach ( [ 'personal_options_update','edit_user_profile_update' ] as $hook ) { add_action( $hook, __NAMESPACE__ . '\\save_profile' ); }
add_action( 'daymark_entry_content_after', function () {
	if ( ! entry() ) { return; }
	if ( on( 'disclosure' ) && opt( 'notice' ) ) { echo '<p class="daymark-notice">' . esc_html( opt( 'notice' ) ) . '</p>'; }
	if ( ! on( 'author' ) ) { return; }
	$id = get_the_author_meta( 'ID' );
	echo '<section class="daymark-box daymark-author">' . avatar( $id ) . '<div><a href="' . esc_url( get_author_posts_url( $id ) ) . '">' . esc_html( get_the_author() ) . '</a><p>' . esc_html( wp_trim_words( get_the_author_meta( 'description' ), 24 ) ) . '</p>';
	foreach ( [ 'Website'=>get_the_author_meta( 'user_url' ),'Profile'=>get_user_meta( $id, 'daymark_social', true ) ] as $label=>$url ) {
		if ( $url ) { echo '<a rel="me" href="' . esc_url( $url ) . '">' . esc_html( $label ) . '</a> '; }
	}
	echo '</div></section>';
}, 10 );
