<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;
function category( $id ) {
	$cats = wp_get_post_categories( $id );
	foreach ( [ '_yoast_wpseo_primary_category', 'rank_math_primary_category' ] as $key ) {
		$primary = absint( get_post_meta( $id, $key, true ) );
		if ( in_array( $primary, $cats, true ) ) { return $primary; }
	}
	return $cats[0] ?? 0;
}
function related( $n ) {
	global $displayed_post_ids;
	static $pool;
	if ( null === $pool ) {
		$id = get_queried_object_id();
		$displayed_post_ids = array_merge( (array) $displayed_post_ids, [ $id ] );
		$pool = get_posts( [ 'category__in' => [ category( $id ) ], 'post__not_in' => $displayed_post_ids, 'has_password' => false, 'numberposts' => 9 ] );
	}
	$items = array_splice( $pool, 0, $n );
	$displayed_post_ids = array_merge( $displayed_post_ids, wp_list_pluck( $items, 'ID' ) );
	return $items;
}
function card( $p, $label = '' ) {
	$post_id = is_object( $p ) ? (int) $p->ID : absint( $p );
	$cat_id = category( $post_id );
	$cat_name = $cat_id ? get_cat_name( $cat_id ) : '';
	$mins = function_exists( __NAMESPACE__ . '\\post_minutes' ) ? post_minutes( $p ) : 1;
	$kicker = $label ? ( $cat_name ? $label . ' · ' . $cat_name : $label ) : ( $cat_name ? $cat_name . ' · ' . $mins . ' min' : $mins . ' min read' );
	$cls = $label ? 'daymark-card daymark-read-next' : 'daymark-card';
	$extra = '';
	$cta = '';
	if ( $label ) {
		$excerpt = wp_trim_words( wp_strip_all_tags( get_the_excerpt( $p ) ), 18 );
		if ( $excerpt ) { $extra = '<em>' . esc_html( $excerpt ) . '</em>'; }
		$cta = '<b class="dm-rn-btn" aria-hidden="true">Open →</b>';
	}
	echo '<a class="' . esc_attr( $cls ) . '" href="' . esc_url( get_permalink( $p ) ) . '"><span>' . picture( get_post_thumbnail_id( $p ), 'medium' ) . '</span><strong><small>' . esc_html( $kicker ) . '</small>' . esc_html( get_the_title( $p ) ) . $extra . '</strong>' . $cta . '</a>';
}
function grid( $items, $label ) {
	if ( ! $items ) { return; }
	echo '<section class="daymark-box dm-keep-reading"><span class="dmh-kicker">Continue exploring</span><h2>' . esc_html( $label ) . '</h2><div class="daymark-grid">';
	foreach ( $items as $item ) { card( $item ); }
	echo '</div></section>';
}
add_action( 'daymark_entry_content_after', function () {
	if ( ! entry() ) { return; }
	if ( ! opt( 'enabled' ) ) { return; }
	if ( on( 'share' ) ) { echo share(); }
	if ( on( 'grid' ) ) { grid( related( 4 ), 'Keep Reading' ); }
}, 40 );
add_action( 'pre_get_posts', function ( $q ) {
	if ( ! on( 'pins' ) || is_admin() || ! $q->is_main_query() || ! $q->is_category() || $q->is_feed() ) { return; }
	$pins = get_posts( [ 'cat' => $q->get_queried_object_id(), 'meta_key' => '_daymark_pin', 'meta_value' => '1', 'numberposts' => -1, 'fields' => 'ids', 'has_password' => false ] );
	$q->set( 'daymark_pins', $pins );
	$q->set( 'post__not_in', array_merge( (array) $q->get( 'post__not_in', [] ), $pins ) );
} );
add_action( 'daymark_primary_content_top', function () {
	if ( is_category() && ! is_paged() ) { grid( get_query_var( 'daymark_pins' ), 'Start Here' ); }
} );
