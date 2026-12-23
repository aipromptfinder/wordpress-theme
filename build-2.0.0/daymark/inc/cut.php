<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;
function cut_enabled() {
	if ( ! on( 'cut' ) || ! story() || current_recipe() || is_preview() || is_embed() ) {
		return false;
	}
	$id = get_queried_object_id();
	$post = get_post( $id );
	return $post && 'publish' === $post->post_status && ! $post->post_password
		&& ( has_post_thumbnail( $id ) || false !== stripos( $post->post_content, '<img' ) )
		&& apply_filters( 'daymark_allow_cut', true, $id );
}
function pin_studio_button( $image, $label = '' ) {
	if ( ! on( 'pin_studio' ) ) { return; }
	$post = get_post();
	if ( ! $post || ! entry() || is_embed() || is_preview() || ! apply_filters( 'daymark_allow_pin', true, $post->ID ) ) { return; }
	$pin = 1 === func_num_args() ? pinterest_details( $post->ID ) : [];
	$media = ! empty( $pin['image'] ) ? wp_get_attachment_image_url( $pin['image'], 'full' ) : '';
	if ( ! $media ) {
		$media = is_int( $image ) ? wp_get_attachment_image_url( $image, 'full' ) : esc_url_raw( $image, [ 'https', 'http' ] );
	}
	if ( ! $media ) { return; }
	$title = html_entity_decode( wp_strip_all_tags( get_the_title( $post ) ), ENT_QUOTES | ENT_HTML5, 'UTF-8' );
	$title = ! empty( $pin['title'] ) ? $pin['title'] : $title;
	$summary = ! empty( $pin['description'] ) ? $pin['description'] : wp_strip_all_tags( get_the_excerpt( $post ) );
	$cat_id = category( $post->ID );
	$cat_name = $cat_id ? get_cat_name( $cat_id ) : get_bloginfo( 'name' );
	$domain = wp_parse_url( home_url(), PHP_URL_HOST ) ?: 'yoursite.com';
	$mode = ( function_exists( __NAMESPACE__ . '\\current_studio_meta' ) && ( current_studio_meta( $post->ID )['type'] ?? '' ) === 'coloring' ) ? 'coloring' : 'photo';
	?>
	<button type="button" class="dm-pin-studio"
		data-pin-src="<?php echo esc_url( $media ); ?>"
		data-pin-title="<?php echo esc_attr( $label ? $title . ' — ' . $label : $title ); ?>"
		data-pin-summary="<?php echo esc_attr( $summary ); ?>"
		data-pin-site="<?php echo esc_attr( get_bloginfo( 'name' ) ); ?>"
		data-pin-domain="<?php echo esc_attr( $domain ); ?>"
		data-pin-category="<?php echo esc_attr( $cat_name ); ?>"
		data-pin-url="<?php echo esc_url( get_permalink( $post ) ); ?>"
		data-pin-mode="<?php echo esc_attr( $mode ); ?>"
		aria-label="Open Pinterest Pin Studio">
		<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 15l3-3 3 3 4-5"/></svg>Pin Studio
	</button>
	<?php
}

// Add sibling links outside any existing image links. Leave related cards, studios and ads alone.
add_filter( 'the_content', function ( $html ) {
	if ( ! entry() || ! in_the_loop() || ! is_main_query() || field_guide() || ! str_contains( $html, '<img' ) ) { return $html; }
	$tags = new Markup( $html );
	$host = null;
	$insert = [];
	$excluded = 0;
	while ( $tags->next_tag( [ 'tag_closers' => 'visit' ] ) ) {
		$tag = $tags->get_tag();
		$close = $tags->is_tag_closer();
		if ( in_array( $tag, [ 'NAV','ASIDE','BUTTON','BLOCKQUOTE','FORM','SECTION','DIV','TEMPLATE' ], true ) ) {
			$excluded = max( 0, $excluded + ( $close ? -1 : 1 ) );
		}
		if ( $excluded ) { continue; }
		if ( ! $close && in_array( $tag, [ 'FIGURE','P' ], true ) ) {
			$host = $tag;
			$start = $tags->position()[1];
			$count = 0;
			$media = '';
			$skip = null !== $tags->get_attribute( 'data-no-cut' ) || null !== $tags->get_attribute( 'data-no-pin' );
		} elseif ( $host && 'IMG' === $tag && ! $close ) {
			++$count;
			$src = (string) $tags->get_attribute( 'src' );
			if ( (int) $tags->get_attribute( 'width' ) < 300 || null !== $tags->get_attribute( 'nopin' )
				|| null !== $tags->get_attribute( 'data-no-pin' ) || null !== $tags->get_attribute( 'data-no-cut' )
				|| ! wp_is_internal_link( $src ) ) { continue; }
			$media = $src;
			$label = sanitize_text_field( (string) $tags->get_attribute( 'alt' ) );
			if ( preg_match( '/\bwp-image-(\d+)\b/', (string) $tags->get_attribute( 'class' ), $match ) ) {
				$media = wp_get_attachment_image_url( (int) $match[1], 'full' ) ?: $src;
			}
		} elseif ( $close && $tag === $host ) {
			$host = null;
			if ( $skip || 1 !== $count || ! $media ) { continue; }
			$end = $tags->position()[0];
			if ( 'P' === $tag && trim( wp_strip_all_tags( substr( $html, $start, $end - $start ) ) ) ) { continue; }
			ob_start();
			pinterest_pin( $media, $label );
			$insert[ $end ] = ob_get_clean();
		}
	}
	foreach ( array_reverse( $insert, true ) as $at=>$link ) { $html = substr_replace( $html, $link, $at, 0 ); }
	return $html;
}, 90 );
