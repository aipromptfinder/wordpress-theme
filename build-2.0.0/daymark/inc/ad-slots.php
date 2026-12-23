<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;
function slots() {
	return [ 'top' => 'Sidebar top', 'middle' => 'Sidebar middle', 'bottom' => 'Sidebar bottom', 'inline' => 'In content', 'after' => 'After post' ];
}
function slot_specs() {
	return [
		'top'    => [ 'size' => '300 × 250', 'placement' => 'Desktop sidebar rail above the fold' ],
		'middle' => [ 'size' => '300 × 250', 'placement' => 'Desktop sidebar rail between sections' ],
		'bottom' => [ 'size' => '300 × 600 / 300 × 250 · Sticky', 'placement' => 'Desktop sticky bottom rail slot' ],
		'inline' => [ 'size' => '728 × 90 desktop / 300 × 250 mobile', 'placement' => 'Between complete paragraphs in post body' ],
		'after'  => [ 'size' => '728 × 90 desktop / 300 × 250 mobile', 'placement' => 'After article content, above related posts' ],
	];
}
function ad( $key ) {
	if ( ads_paused() || ! on( 'ads' ) || ! story() || is_customize_preview() && ! opt( 'preview' ) ) { return; }
	$id = get_queried_object_id();
	if ( in_array( $id, (array) opt( 'excluded_posts', [] ), true )
		|| ( opt( 'excluded_categories' ) && has_category( opt( 'excluded_categories' ), $id ) ) ) { return; }
	$code = opt( 'ad_' . $key );
	if ( is_customize_preview() ) { $code = ''; }
	if ( ! $code && ! opt( 'preview' ) ) { return; }
	echo '<div class="daymark-ad daymark-' . esc_attr( $key ) . '">';
	// Executable markup is restricted to manage_options plus unfiltered_html.
	echo $code ?: esc_html( slots()[ $key ] );
	echo '</div>';
}
add_action( 'daymark_entry_content_after', function () { if ( entry() ) { ad( 'after' ); } }, 15 );
add_action( 'daymark_sidebars_after', function () { if ( story() ) { ad( 'bottom' ); } } );
