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
function pinterest_pin( $image, $label = '' ) {
	$post = get_post();
	if ( ! $post || ! entry() || is_embed() || ! apply_filters( 'daymark_allow_pin', true, $post->ID ) || is_preview() || 'publish' !== $post->post_status || $post->post_password ) { return; }
	$media = is_int( $image ) ? wp_get_attachment_image_url( $image, 'full' ) : esc_url_raw( $image, [ 'https', 'http' ] );
	if ( ! $media || ! in_array( wp_parse_url( $media, PHP_URL_SCHEME ), [ 'http', 'https' ], true ) ) { return; }
	$title = html_entity_decode( wp_strip_all_tags( get_the_title( $post ) ), ENT_QUOTES | ENT_HTML5, 'UTF-8' );
	$description = $title . ( $label ? ' — ' . $label : '' );
	$url = 'https://www.pinterest.com/pin/create/button/?' . http_build_query( [
		'url' => get_permalink( $post ), 'media' => $media, 'description' => $description,
	], '', '&', PHP_QUERY_RFC3986 );
	?>
	<a class="dm-pin" href="<?php echo esc_url( $url ); ?>" target="_blank" rel="noopener noreferrer nofollow" aria-label="<?php echo esc_attr( 'Save to Pinterest: ' . $description ); ?>">
		<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0a12 12 0 0 0-4.37 23.18c-.1-1-.17-2.53.04-3.62l1.55-6.57s-.39-.79-.39-1.95c0-1.83 1.06-3.2 2.38-3.2 1.13 0 1.67.85 1.67 1.86 0 1.13-.72 2.82-1.09 4.38-.31 1.31.66 2.38 1.95 2.38 2.33 0 4.12-2.46 4.12-6.01 0-3.14-2.25-5.34-5.47-5.34-3.72 0-5.91 2.79-5.91 5.68 0 1.13.43 2.34.97 3 .1.13.12.24.09.38l-.37 1.52c-.06.25-.2.31-.46.19-1.71-.8-2.78-3.3-2.78-5.31 0-4.32 3.14-8.28 9.05-8.28 4.75 0 8.44 3.38 8.44 7.9 0 4.72-2.98 8.52-7.12 8.52-1.39 0-2.7-.72-3.15-1.57l-.86 3.26c-.31 1.19-1.15 2.68-1.71 3.59A12 12 0 1 0 12 0Z"/></svg>Save
	</a>
	<?php
}
function pin_studio_button( $image, $label = '' ) {
	if ( ! on( 'pin_studio' ) ) { return; }
	$post = get_post();
	if ( ! $post || ! entry() || is_embed() || is_preview() ) { return; }
	$media = is_int( $image ) ? wp_get_attachment_image_url( $image, 'full' ) : esc_url_raw( $image, [ 'https', 'http' ] );
	if ( ! $media ) { return; }
	$title = html_entity_decode( wp_strip_all_tags( get_the_title( $post ) ), ENT_QUOTES | ENT_HTML5, 'UTF-8' );
	$summary = wp_strip_all_tags( get_the_excerpt( $post ) );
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
