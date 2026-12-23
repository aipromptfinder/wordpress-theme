<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;
add_action( 'daymark_body_top', function () {
	if ( ! story() || ! opt( 'enabled' ) ) { return; }
	if ( on( 'context' ) || on( 'pill' ) || on( 'badge' ) || on( 'slide' ) ) {
		// Runs before the browser paints the header, including on cached responses.
		wp_print_inline_script_tag( <<<'JS'
(()=>{let u=navigator.userAgent,r=document.referrer,p=new URLSearchParams(location.search),f=/FBAN|FBAV|FB_IAB/i.test(u)||p.has('fbclid')||p.has('FBAN')||p.has('FBAV')||/^https?:\/\/([\w-]+\.)*facebook\.com\//i.test(r),d=/^android-app:\/\/com.google.android.googlequicksearchbox|^https?:\/\/(www\.)?google\.[a-z.]+\/(discover|feed)/i.test(r)||p.get('utm_source')==='discover'||(/Android.*Chrome/.test(u)&&/^https?:\/\/(www\.)?google\.[a-z.]+\/$/i.test(r));if(f||d)document.body.classList.add(f?'is-fb-iab':'is-discover')})();
JS );
	}
	if ( on( 'progress' ) ) { echo '<div id="daymark-progress" aria-hidden="true"></div>'; }
} );
add_filter( 'body_class', function ( $classes ) {
	if ( story() ) {
		foreach ( [ 'context', 'reading' ] as $key ) {
			if ( on( $key ) ) { $classes[] = 'daymark-' . $key; }
		}
	}
	return $classes;
} );
add_action( 'daymark_entry_top', function () {
	if ( entry() && opt( 'enabled' ) ) { echo '<span id="daymark-start" hidden></span>'; }
} );
add_action( 'daymark_entry_content_before', function () {
	if ( ! entry() || ! on( 'badge' ) ) { return; }
	$review = get_post_meta( get_the_ID(), '_daymark_review', true );
	
	echo '<div class="daymark-badge">Updated ' . esc_html( get_the_modified_date() ) . ' · ' . minutes() . ' min read · ' . esc_html( $review ? 'Reviewed by ' . $review : 'By ' . get_the_author() ) . '</div>';
} );
function share( $quote = '' ) {
	$url = get_permalink();
	return '<div class="daymark-box daymark-share">' . ( $quote ? '<blockquote>' . esc_html( $quote ) . '</blockquote>' : '' ) . '<a target="_blank" rel="noopener noreferrer" href="' . esc_url( 'https://www.facebook.com/sharer/sharer.php?u=' . rawurlencode( $url ) ) . '">Share to Facebook</a> <button type="button" data-copy="' . esc_attr( $url ) . '">' . ( $quote ? 'Copy Quote' : 'Copy link' ) . '</button> <button type="button" data-share="' . esc_attr( $url ) . '">Share…</button></div>';
}
add_shortcode( 'fb_hook_quote', function ( $args, $content = '' ) {
	$text = wp_strip_all_tags( (string) $content );
	return on( 'quote' ) && story() ? share( $text ) : esc_html( $text );
} );
add_action( 'daymark_footer_after', function () {
	if ( ! story() || ! opt( 'enabled' ) ) { return; }
	foreach ( [ 'dock' => 2, 'pill' => 1, 'slide' => 0 ] as $type => $count ) {
		if ( ! on( $type ) ) { continue; }
		$items = $count ? related( $count ) : [];
		if ( $count && ! $items ) { continue; }
		if ( ! $count && ( ! on( 'email' ) || ! gift( category( get_queried_object_id() ) ) ) ) { continue; }
		echo '<aside hidden class="daymark-float daymark-box" id="daymark-' . esc_attr( $type ) . '"><button type="button" class="daymark-close" aria-label="Dismiss">×</button>';
		if ( 'slide' === $type ) { signup( get_queried_object_id(), true ); }
		if ( 'dock' === $type ) { echo '<strong>' . esc_html( apply_filters( 'daymark_dock_heading', 'Before you go · Readers clicked next' ) ) . '</strong>'; }
		foreach ( $items as $p ) {
			if ( 'pill' === $type ) {
				echo '<a href="' . esc_url( get_permalink( $p ) ) . '">Next up: ' . esc_html( get_the_title( $p ) ) . ' →</a>';
			} else { card( $p ); }
		}
		echo '</aside>';
	}
} );