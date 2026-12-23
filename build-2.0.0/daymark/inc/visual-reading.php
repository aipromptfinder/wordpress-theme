<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

function visual_reading() {
	return story() && on( 'reading' ) && ! is_embed();
}

add_action( 'wp_enqueue_scripts', function () {
	if ( visual_reading() ) {
		wp_enqueue_style( 'daymark-reading', get_theme_file_uri( 'assets/css/reading.css' ), [ 'daymark' ], '1.6.2' );
	}
}, 1002 );

// Only move complete, leading prose paragraphs. Galleries, blocks and embeds stay intact.
function reading_intro( &$html ) {
	$offset = 0;
	$tags = new Markup( $html );
	$inside = false;
	$count = 0;
	while ( $tags->next_tag( [ 'tag_closers' => 'visit' ] ) ) {
		$tag = $tags->get_tag();
		if ( ! $inside ) {
			if ( 'P' !== $tag || $tags->is_tag_closer() ) { break; }
			[ $start ] = $tags->position();
			if ( trim( substr( $html, $offset, $start - $offset ) ) !== '' ) { break; }
			$inside = true;
		} elseif ( 'P' === $tag && $tags->is_tag_closer() ) {
			[, $end] = $tags->position();
			if ( strlen( wp_strip_all_tags( substr( $html, 0, $end ) ) ) > 650 ) { break; }
			$offset = $end;
			$inside = false;
			if ( ++$count >= 3 ) { break; }
		} elseif ( ! in_array( $tag, [ 'A', 'STRONG', 'EM', 'B', 'I', 'SPAN', 'BR', 'SUP', 'SUB', 'CODE', 'MARK' ], true ) ) {
			break;
		}
	}
	$intro = substr( $html, 0, $offset );
	$html = substr( $html, $offset );
	return $intro;
}
