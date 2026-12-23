<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;
function seo() {
	return apply_filters( 'daymark_external_schema', defined( 'WPSEO_VERSION' ) || defined( 'RANK_MATH_VERSION' ) || defined( 'AIOSEO_VERSION' ) || defined( 'SEOPRESS_VERSION' ) || defined( 'THE_SEO_FRAMEWORK_VERSION' ) || defined( 'SLIM_SEO_VER' ) );
}
function large_preview() {
	$robots = apply_filters( 'wp_robots', [] );
	return 'large' === ( $robots['max-image-preview'] ?? '' ) && empty( $robots['noindex'] ) && empty( $robots['noimageindex'] );
}
add_filter( 'wp_robots', function ( $robots ) {
	if ( on( 'robots' ) && ( is_singular( 'post' ) || is_admin() ) && get_option( 'blog_public' ) && empty( $robots['noindex'] ) && empty( $robots['noimageindex'] ) ) {
		$robots['max-image-preview'] ??= 'large';
	}
	return $robots;
}, 99 );
function wide( $id ) {
	$img = wp_get_attachment_image_src( get_post_thumbnail_id( $id ), 'full' );
	return $img && $img[1] >= 1200 ? $img[0] : '';
}
add_action( 'wp_head', function () {
	if ( ! on( 'schema' ) || ! story() || seo() ) { return; }
	$id = get_queried_object_id();
	$author = get_post_field( 'post_author', $id );
	$data = [
		'@context' => 'https://schema.org', '@type' => 'Article',
		'headline' => wp_strip_all_tags( get_the_title( $id ) ),
		'mainEntityOfPage' => get_permalink( $id ),
		'datePublished' => get_post_time( DATE_W3C, true, $id ),
		'dateModified' => get_post_modified_time( DATE_W3C, true, $id ),
		'author' => [ '@type' => 'Person', 'name' => get_the_author_meta( 'display_name', $author ), 'url' => get_author_posts_url( $author ) ],
	];
	if ( wide( $id ) ) { $data['image'] = [ wide( $id ) ]; }
	$data = recipe_schema( $data, $id );
	if ( function_exists( __NAMESPACE__ . '\\studio_schema' ) ) {
		$data = studio_schema( $data, $id );
	}
	unset( $data['@context'] );
	$cat_id = category( $id );
	$crumbs = [
		[ '@type' => 'ListItem', 'position' => 1, 'name' => 'Home', 'item' => home_url( '/' ) ],
	];
	if ( $cat_id ) {
		$crumbs[] = [ '@type' => 'ListItem', 'position' => 2, 'name' => get_cat_name( $cat_id ), 'item' => get_category_link( $cat_id ) ];
	}
	$crumbs[] = [ '@type' => 'ListItem', 'position' => count( $crumbs ) + 1, 'name' => wp_strip_all_tags( get_the_title( $id ) ), 'item' => get_permalink( $id ) ];
	$graph = [
		'@context' => 'https://schema.org',
		'@graph'   => [
			[ '@type' => 'BreadcrumbList', 'itemListElement' => $crumbs ],
			$data,
		],
	];
	echo '<script type="application/ld+json">' . wp_json_encode( $graph, JSON_HEX_TAG | JSON_HEX_AMP ) . '</script>';
}, 99 );
add_action( 'admin_enqueue_scripts', function () {
	$s = get_current_screen();
	if ( 'post' === $s->base && 'post' === $s->post_type && on( 'guardian' ) ) {
		wp_enqueue_media();
		wp_enqueue_script( 'daymark-editor', get_theme_file_uri( 'assets/js/editor.js' ), [ 'wp-data' ], '1.6.0', true );
	}
} );
add_action( 'add_meta_boxes_post', function () {
	if ( ! array_intersect( opt( 'enabled', [] ), [ 'guardian','poll','badge','pins' ] ) ) { return; }
	add_meta_box( 'daymark', 'Discover Pre-Flight Guardian', function ( $p ) {
		wp_nonce_field( 'daymark_meta', 'daymark_nonce' );
		if ( on( 'guardian' ) ) {
			echo '<p id="daymark-width">Checking featured image…</p><p>WordPress large preview: ' . ( large_preview() ? 'enabled' : 'verify robots settings' ) . '</p><p id="daymark-schema" data-active="' . ( on( 'schema' ) && ! seo() ? '1' : '0' ) . '">' . ( seo() ? 'External SEO detected. Verify its Article and Person output.' : ( on( 'schema' ) ? 'Article + Person with publication and update dates' : 'Plugin schema disabled' ) ) . '</p>';
		}
		if ( on( 'pins' ) ) { echo '<label><input type="checkbox" name="daymark_pin" value="1" ' . checked( get_post_meta( $p->ID, '_daymark_pin', true ), 1, false ) . '> Pin as “Start Here” Post</label>'; }
		foreach ( [ 'review' => 'Reviewer name (only if reviewed)', 'question' => 'Poll question', 'choices' => '3–4 choices, one per line' ] as $key => $label ) {
			if ( on( 'review' === $key ? 'badge' : 'poll' ) ) {
				echo '<p><label>' . esc_html( $label ) . '<textarea class="widefat" name="daymark_' . esc_attr( $key ) . '">' . esc_textarea( get_post_meta( $p->ID, '_daymark_' . $key, true ) ) . '</textarea></label></p>';
			}
		}
	}, 'post', 'side' );
} );
add_action( 'save_post_post', function ( $id ) {
	if ( ! current_user_can( 'edit_post', $id ) || wp_is_post_autosave( $id ) || ! wp_verify_nonce( sanitize_text_field( $_POST['daymark_nonce'] ?? '' ), 'daymark_meta' ) ) { return; }
	if ( on( 'pins' ) ) { update_post_meta( $id, '_daymark_pin', isset( $_POST['daymark_pin'] ) ? 1 : 0 ); }
	foreach ( [ 'review','question','choices' ] as $key ) {
		if ( isset( $_POST[ 'daymark_' . $key ] ) ) { update_post_meta( $id, '_daymark_' . $key, sanitize_textarea_field( wp_unslash( $_POST[ 'daymark_' . $key ] ) ) ); }
	}
} );
