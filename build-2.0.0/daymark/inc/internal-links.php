<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

function internal_link_suggestions( $post_id, $limit = 5 ) {
	$post_id = absint( $post_id );
	$cats = $post_id ? wp_get_post_categories( $post_id ) : [];
	$tags = $post_id ? wp_get_post_tags( $post_id, [ 'fields' => 'ids' ] ) : [];
	$args = [
		'post_type'           => 'post',
		'post_status'         => 'publish',
		'posts_per_page'      => max( 1, min( 10, (int) $limit ) ),
		'post__not_in'        => $post_id ? [ $post_id ] : [],
		'ignore_sticky_posts' => true,
		'no_found_rows'       => true,
	];
	if ( $cats || $tags ) {
		$tax = [ 'relation' => 'OR' ];
		if ( $cats ) { $tax[] = [ 'taxonomy' => 'category', 'terms' => $cats ]; }
		if ( $tags ) { $tax[] = [ 'taxonomy' => 'post_tag', 'terms' => $tags ]; }
		$args['tax_query'] = $tax;
	}
	$items = [];
	foreach ( get_posts( $args ) as $p ) {
		$items[] = [
			'id'    => (int) $p->ID,
			'title' => html_entity_decode( wp_strip_all_tags( get_the_title( $p ) ), ENT_QUOTES | ENT_HTML5, 'UTF-8' ),
			'url'   => get_permalink( $p ),
		];
	}
	return $items;
}

function orphan_posts_count() {
	global $wpdb;
	$posts = $wpdb->get_results( "SELECT ID, post_content FROM {$wpdb->posts} WHERE post_type='post' AND post_status='publish' LIMIT 200" );
	if ( ! is_array( $posts ) || count( $posts ) < 2 ) { return 0; }
	$linked = [];
	$host = wp_parse_url( home_url(), PHP_URL_HOST );
	foreach ( $posts as $row ) {
		if ( ! preg_match_all( '/<a[^>]+href=["\']([^"\']+)["\']/i', (string) $row->post_content, $m ) ) { continue; }
		foreach ( $m[1] as $href ) {
			$h = wp_parse_url( $href, PHP_URL_HOST );
			if ( ! $h || ( $host && 0 === strcasecmp( $h, $host ) ) ) {
				$linked[ $href ] = true;
			}
		}
	}
	$orphans = 0;
	foreach ( $posts as $row ) {
		$url = get_permalink( $row->ID );
		$path = $url ? (string) wp_parse_url( $url, PHP_URL_PATH ) : '';
		$found = false;
		foreach ( array_keys( $linked ) as $href ) {
			if ( ( $url && str_contains( $href, $url ) ) || ( '/' !== $path && '' !== $path && str_contains( $href, $path ) ) || str_contains( $href, '?p=' . $row->ID ) ) {
				$found = true;
				break;
			}
		}
		if ( ! $found ) { ++$orphans; }
	}
	return $orphans;
}

add_action( 'add_meta_boxes_post', function () {
	add_meta_box( 'daymark-internal-links', 'Internal link suggestions', function ( $post ) {
		$items = internal_link_suggestions( $post->ID, 5 );
		if ( ! $items ) {
			echo '<p class="description">Publish more related posts to see internal link suggestions here.</p>';
			return;
		}
		echo '<p class="description">Same-category and shared-tag guides you can link to from this article.</p><ul style="margin:6px 0 0">';
		foreach ( $items as $it ) {
			$anchor = '<a href="' . esc_url( $it['url'] ) . '">' . esc_html( $it['title'] ) . '</a>';
			echo '<li style="margin:0 0 8px"><strong style="display:block">' . esc_html( $it['title'] ) . '</strong>';
			echo '<button type="button" class="button button-small" data-dm-copy-link="' . esc_attr( $it['url'] ) . '">Copy URL</button> ';
			echo '<button type="button" class="button button-small" data-dm-copy-link="' . esc_attr( $anchor ) . '">Copy HTML</button></li>';
		}
		echo '</ul>';
		echo '<script>document.addEventListener("click",e=>{const b=e.target.closest("[data-dm-copy-link]");if(!b)return;const v=b.getAttribute("data-dm-copy-link");navigator.clipboard?.writeText(v).then(()=>{const t=b.textContent;b.textContent="Copied";setTimeout(()=>{b.textContent=t},1200)}).catch(()=>{})});</script>';
	}, 'post', 'side', 'low' );
} );
