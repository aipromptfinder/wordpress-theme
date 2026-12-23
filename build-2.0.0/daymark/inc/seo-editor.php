<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

// Share the existing external ownership filter with the schema and robots modules.
function seo() {
	$external = defined( 'WPSEO_VERSION' ) || defined( 'RANK_MATH_VERSION' ) || defined( 'AIOSEO_VERSION' )
		|| defined( 'SEOPRESS_VERSION' ) || defined( 'THE_SEO_FRAMEWORK_VERSION' ) || defined( 'SLIM_SEO_VER' );
	return (bool) apply_filters( 'daymark_external_schema', $external );
}

function seo_editor_enabled() {
	return on( 'guardian' ) && ! seo();
}

add_action( 'add_meta_boxes', function ( $type ) {
	if ( ! in_array( $type, [ 'post', 'page' ], true ) || ! seo_editor_enabled() ) { return; }
	add_meta_box( 'daymark-search', 'Daymark search appearance', function ( $post ) {
		wp_nonce_field( 'daymark_search_' . $post->ID, 'daymark_search_nonce' );
		?>
		<p><label>Search title <small>(≤ 60 chars ideal)</small>
			<input class="widefat" type="text" name="daymark_search_title" maxlength="150" value="<?php echo esc_attr( get_post_meta( $post->ID, '_daymark_search_title', true ) ); ?>">
		</label></p>
		<p class="description">Leave blank for the WordPress title. Site name and page numbering stay in place.</p>
		<p><label>Meta description <small>(≤ 155 chars ideal)</small>
			<textarea class="widefat" name="daymark_search_description" rows="3" maxlength="320"><?php echo esc_textarea( get_post_meta( $post->ID, '_daymark_search_description', true ) ); ?></textarea>
		</label></p>
		<p class="description">Blank uses excerpt, recipe summary, or the opening authored text automatically.</p>
		<p><label><input type="checkbox" name="daymark_search_noindex" value="1" <?php checked( get_post_meta( $post->ID, '_daymark_search_noindex', true ), '1' ); ?>> Ask search engines to exclude this page (noindex)</label></p>
		<p class="description">Anyone with the URL can still visit a public page. These fields apply while Daymark Guardian manages search metadata.</p>
		<?php
	}, $type, 'side' );
} );

function save_search_fields( $id ) {
	$nonce = $_POST['daymark_search_nonce'] ?? '';
	if ( ! is_string( $nonce ) || '' === $nonce || wp_is_post_revision( $id ) || wp_is_post_autosave( $id )
		|| ! current_user_can( 'edit_post', $id ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $nonce ) ), 'daymark_search_' . $id )
		|| ! seo_editor_enabled() ) { return; }
	foreach ( [ 'title' => 150, 'description' => 320 ] as $field => $limit ) {
		$key = 'daymark_search_' . $field;
		if ( ! isset( $_POST[ $key ] ) || ! is_string( $_POST[ $key ] ) ) { continue; }
		$value = wp_html_excerpt( sanitize_text_field( wp_unslash( $_POST[ $key ] ) ), $limit, '' );
		if ( '' === $value ) {
			delete_post_meta( $id, '_' . $key );
		} else {
			update_post_meta( $id, '_' . $key, wp_slash( $value ) );
		}
	}
	if ( '1' === ( $_POST['daymark_search_noindex'] ?? '' ) ) {
		update_post_meta( $id, '_daymark_search_noindex', '1' );
	} else {
		delete_post_meta( $id, '_daymark_search_noindex' );
	}
}
add_action( 'save_post_post', __NAMESPACE__ . '\\save_search_fields' );
add_action( 'save_post_page', __NAMESPACE__ . '\\save_search_fields' );

function plain_content_summary( $raw ) {
	if ( ! is_string( $raw ) || '' === $raw ) { return ''; }
	$stripped = preg_replace( '/<!--.*?-->/s', ' ', $raw );
	$stripped = strip_shortcodes( (string) $stripped );
	$stripped = wp_strip_all_tags( $stripped, true );
	$stripped = trim( preg_replace( '/\s+/u', ' ', (string) $stripped ) );
	return '' === $stripped ? '' : wp_html_excerpt( $stripped, 155, '…' );
}

function search_field( $field ) {
	if ( is_admin() || ! is_singular( [ 'post', 'page' ] ) || is_feed() || is_embed() || ! seo_editor_enabled() ) { return ''; }
	$id = get_queried_object_id();
	if ( ! $id || 'publish' !== get_post_status( $id ) || ( 'noindex' !== $field && '' !== get_post_field( 'post_password', $id ) ) ) { return ''; }
	$value = get_post_meta( $id, '_daymark_search_' . $field, true );
	if ( 'description' !== $field || '' !== $value ) { return $value; }
	// Use authored text only. Avoid running shortcodes or dynamic block renderers in wp_head.
	$excerpt = get_post_field( 'post_excerpt', $id );
	if ( ! $excerpt && function_exists( __NAMESPACE__ . '\\current_recipe' ) ) {
		$excerpt = current_recipe()['summary'] ?? '';
	}
	if ( $excerpt ) {
		return wp_html_excerpt( sanitize_text_field( strip_shortcodes( $excerpt ) ), 160, '…' );
	}
	return plain_content_summary( get_post_field( 'post_content', $id, 'raw' ) );
}
add_filter( 'document_title_parts', function ( $parts ) {
	$title = search_field( 'title' );
	if ( '' !== $title ) { $parts['title'] = esc_html( $title ); }
	return $parts;
} );
add_action( 'wp_head', function () {
	$description = search_field( 'description' );
	if ( '' !== $description ) { echo '<meta name="description" content="' . esc_attr( $description ) . '">' . "\n"; }
}, 2 );
add_action( 'wp_head', function () {
	if ( is_admin() || ! is_singular( [ 'post', 'page' ] ) || is_feed() || is_embed() || ! seo_editor_enabled() ) { return; }
	$id = get_queried_object_id();
	if ( ! $id || 'publish' !== get_post_status( $id ) || '' !== get_post_field( 'post_password', $id ) ) { return; }
	$title = search_field( 'title' ) ?: html_entity_decode( wp_strip_all_tags( get_the_title( $id ) ), ENT_QUOTES | ENT_HTML5, 'UTF-8' );
	$desc = search_field( 'description' );
	$url = get_permalink( $id );
	$pin = function_exists( __NAMESPACE__ . '\\pinterest_details' ) ? pinterest_details( $id ) : [ 'image' => 0 ];
	$img_id = ! empty( $pin['image'] ) ? (int) $pin['image'] : (int) get_post_thumbnail_id( $id );
	$img = $img_id ? wp_get_attachment_image_url( $img_id, 'large' ) : '';
	echo '<meta property="og:type" content="' . ( is_singular( 'post' ) ? 'article' : 'website' ) . '">' . "\n";
	echo '<meta property="og:title" content="' . esc_attr( $title ) . '">' . "\n";
	if ( $desc ) { echo '<meta property="og:description" content="' . esc_attr( $desc ) . '">' . "\n"; }
	if ( $url ) { echo '<meta property="og:url" content="' . esc_url( $url ) . '">' . "\n"; }
	if ( $img ) { echo '<meta property="og:image" content="' . esc_url( $img ) . '">' . "\n"; }
	echo '<meta name="twitter:card" content="' . ( $img ? 'summary_large_image' : 'summary' ) . '">' . "\n";
}, 3 );
add_filter( 'wp_robots', function ( $robots ) {
	if ( '1' === search_field( 'noindex' ) ) {
		unset( $robots['index'], $robots['all'] );
		$robots['noindex'] = true;
	}
	return $robots;
}, 98 );
