<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;
final class Markup extends \WP_HTML_Tag_Processor {
	public function position() {
		$this->set_bookmark( 'daymark' );
		$b = $this->bookmarks['daymark'];
		return [ $b->start, $b->start + $b->length ];
	}
}
function compose( $html, $outline = false ) {
	global $daymark_toc;
	if ( ( ! $outline && ( ! entry() || ! is_main_query() || ! in_the_loop() ) ) || ! array_intersect( opt( 'enabled', [] ), [ 'toc', 'email', 'inline', 'poll', 'ads' ] ) ) { return $html; }
	$tags = new Markup( $html );
	$offsets = $changes = $seen = [];
	$links = '';
	$depth = $index = $toc_num = $protected = 0;
	$heading = null;
	$anchor = '';
	$guide = ! $outline && field_guide();
	$sections = [];
	$studio_depth = 0;
	while ( $tags->next_tag( [ 'tag_closers' => 'visit' ] ) ) {
		$tag = $tags->get_tag();
		$close = $tags->is_tag_closer();
		if ( in_array( $tag, [ 'BLOCKQUOTE','FIGURE','TABLE','FORM','PRE','ASIDE','NAV','DETAILS','UL','OL','DIV','SECTION','TEMPLATE' ], true ) ) {
			if ( ! $close && 'SECTION' === $tag ) {
				$sid = (string) $tags->get_attribute( 'id' );
				$scls = (string) $tags->get_attribute( 'class' );
				if ( 'recipe' === $sid || 'daymark-studio' === $sid || str_contains( $scls, 'dm-field-note' ) || str_contains( $scls, 'dm-studio' ) ) {
					$studio_depth = $depth + 1;
				}
			}
			$depth = max( 0, $depth + ( $close ? -1 : 1 ) );
			if ( $close && $studio_depth && $depth < $studio_depth ) { $studio_depth = 0; }
		}
		if ( ! $depth && $close && ( $guide ? 'SECTION' : 'P' ) === $tag ) { $offsets[] = $tags->position()[1]; }
		if ( ! $guide && ! $depth && ! $close && in_array( $tag, [ 'H2','H3' ], true ) ) {
			$sections[] = $tags->position()[0];
		}
		if ( 'A' === $tag && ! $close && null !== $tags->get_attribute( 'download' ) ) {
			$protected = count( $offsets ) + 1;
		}
		if ( ! on( 'toc' ) || ! in_array( $tag, [ 'H2','H3' ], true ) ) { continue; }
		// Include top-level headings and main H2s inside studio/recipe/field-note sections, skipping nested sub-headings.
		$in_studio_h2 = ( 'H2' === $tag && $studio_depth && $depth <= $studio_depth + 1 );
		if ( $depth && ! $in_studio_h2 ) { continue; }
		[ $start, $end ] = $tags->position();
		if ( ! $close ) {
			++$index;
			$anchor = (string) $tags->get_attribute( 'id' );
			if ( ! $anchor ) {
				$anchor = 'daymark-' . get_queried_object_id() . '-' . $index;
				$changes[ $start + 3 ] = ' id="' . esc_attr( $anchor ) . '"';
			}
			$heading = $end;
		} elseif ( null !== $heading && ! isset( $seen[ $anchor ] ) ) {
			$title = trim( wp_strip_all_tags( substr( $html, $heading, $start - $heading ) ) );
			if ( '' !== $title ) {
				++$toc_num;
				$links .= '<a class="daymark-' . esc_attr( $tag ) . '" data-toc-target="' . esc_attr( $anchor ) . '" href="#' . esc_attr( rawurlencode( $anchor ) ) . '"><span>' . esc_html( sprintf( '%02d', $toc_num ) ) . '</span>' . esc_html( $title ) . '</a>';
				$seen[ $anchor ] = true;
			}
			$heading = null;
		}
	}
	$daymark_toc = $links ? '<details class="daymark-box daymark-toc"><summary>In This Guide</summary>' . $links . '</details>' : '';
	if ( $outline ) { return $daymark_toc; }
	$n = count( $offsets );
	// Keep a short recipe, prompt or download together before showing discovery tools.
	$visual = ! $guide && visual_reading();
	$compact = $visual && $n <= 6 && str_word_count( wp_strip_all_tags( $html ) ) <= 300;
	$step = max( 2, (int) opt( 'frequency', 5 ) );
	$events = [];
	if ( $compact ) {
		// Break only between complete sections, never between a caption and its photo.
		$end = strlen( $html );
		$boundary = max( $offsets[1] ?? $end, $protected ? ( $offsets[ $protected - 1 ] ?? $end ) : 0 );
		$breaks = array_values( array_filter( $sections, static fn( $at ) => $at >= $boundary ) );
		$mid = $breaks[1] ?? $end;
		if ( on( 'inline' ) ) { $events[ $mid ][] = 'inline'; }
		if ( on( 'ads' ) && $n > $step ) { $events[ $breaks[2] ?? $end ][] = 'ad'; }
		foreach ( [ 'poll', 'inline', 'email' ] as $key ) {
			if ( on( $key ) ) { $events[ $end ][] = $key; }
		}
	} else {
		$minimum = $visual ? max( 2, $protected ) : 1;
		foreach ( [ 25 => 'email', 30 => 'inline', 60 => 'poll', 70 => 'inline' ] as $pct => $key ) {
			$i = max( $minimum, (int) round( $pct * $n / 100 ) );
			if ( on( $key ) ) { $events[ $offsets[ $i - 1 ] ?? strlen( $html ) ][] = $key; }
		}
		if ( on( 'ads' ) ) {
			for ( $i = $step; $i < $n; $i += $step ) {
				if ( $i >= $minimum ) { $events[ $offsets[ $i - 1 ] ][] = 'ad'; }
			}
		}
	}
	ksort( $events );
	foreach ( $events as $at => $widgets ) {
		ob_start();
		foreach ( $widgets as $widget ) {
			switch ( $widget ) {
				case 'email': signup( get_the_ID() ); break;
				case 'poll': poll_box(); break;
				case 'inline': foreach ( related( 1 ) as $p ) { card( $p, 'Read Next' ); } break;
				case 'ad': ad( 'inline' ); break;
			}
		}
		$changes[ $at ] = ( $changes[ $at ] ?? '' ) . ob_get_clean();
	}
	krsort( $changes );
	foreach ( $changes as $at => $markup ) { $html = substr_replace( $html, $markup, $at, 0 ); }
	return $guide ? $html : '<div class="mobile-guide">' . $daymark_toc . '</div>' . $html;
}
add_filter( 'the_content', __NAMESPACE__ . '\\compose', 95 );
add_action( 'daymark_sidebars_before', function () {
	global $daymark_toc;
	if ( ! story() ) { return; }
	ad( 'top' );
	echo '<div class="guide-rail">';
	if ( ! isset( $daymark_toc ) && on( 'toc' ) ) {
		compose( get_post_field( 'post_content', get_queried_object_id(), 'raw' ), true );
	}
	if ( ! empty( $daymark_toc ) ) { echo str_replace( '<details ', '<details open ', $daymark_toc ); }
	echo '</div>';
	ad( 'middle' );
} );
