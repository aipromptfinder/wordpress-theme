<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

function content_asset( $path ) {
	return defined( __NAMESPACE__ . '\PORTABLE' ) ? plugins_url( $path, PORTABLE ) : get_theme_file_uri( $path );
}

function opt( $key, $fallback = '' ) {
	if ( 'enabled' === $key ) { $fallback = defaults(); }
	return get_option( 'daymark_settings', [] )[ $key ] ?? $fallback;
}
function on( $key ) {
	return in_array( $key, opt( 'enabled', defaults() ), true );
}
function story() {
	return is_singular( 'post' ) && ! is_feed() && ! post_password_required( get_queried_object_id() );
}
function entry() {
	return story() && get_the_ID() === get_queried_object_id();
}
function picture( $id, $size = 'thumbnail' ) {
	return wp_get_attachment_image( absint( $id ), $size, false, [ 'loading' => 'lazy', 'fetchpriority' => 'auto' ] );
}
function table( $suffix ) {
	global $wpdb;
	return $wpdb->prefix . 'theme_' . $suffix;
}
function defaults() {
	return [ 'cut','speed','homepage','navigator','studios','pin_studio','design','setup','metadata','context','pill','badge','dock','poll','guardian','robots','schema','quote','reading','progress','toc','inline','grid','pins','author','disclosure','offer' ];
}
function pinterest_pin( $image, $label = '' ) {
	$post = get_post();
	if ( ! $post || ! entry() || is_embed() || ! apply_filters( 'daymark_allow_pin', true, $post->ID ) || is_preview() || 'publish' !== $post->post_status || $post->post_password ) { return; }
	// The hero passes only an image. Recipe steps and inline photos supply their own label.
	$pin = 1 === func_num_args() && function_exists( __NAMESPACE__ . '\\pinterest_details' ) ? pinterest_details( $post->ID ) : [];
	$media = ! empty( $pin['image'] ) ? wp_get_attachment_image_url( $pin['image'], 'full' ) : '';
	if ( ! $media ) {
		$media = is_int( $image ) ? wp_get_attachment_image_url( $image, 'full' ) : esc_url_raw( $image, [ 'https', 'http' ] );
	}
	if ( ! $media || ! in_array( wp_parse_url( $media, PHP_URL_SCHEME ), [ 'http', 'https' ], true ) ) { return; }
	$title = html_entity_decode( wp_strip_all_tags( get_the_title( $post ) ), ENT_QUOTES | ENT_HTML5, 'UTF-8' );
	$title = ! empty( $pin['title'] ) ? $pin['title'] : $title;
	$description = ! empty( $pin['description'] ) ? $pin['description'] : $title . ( $label ? ' — ' . $label : '' );
	$args = [
		'url' => get_permalink( $post ), 'media' => $media, 'description' => $description,
	];
	if ( ! empty( $pin['title'] ) ) { $args['title'] = $title; }
	$url = 'https://www.pinterest.com/pin/create/button/?' . http_build_query( $args, '', '&', PHP_QUERY_RFC3986 );
	?>
	<a class="dm-pin" href="<?php echo esc_url( $url ); ?>" target="_blank" rel="noopener noreferrer nofollow" aria-label="<?php echo esc_attr( 'Save to Pinterest: ' . $description ); ?>">
		<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0a12 12 0 0 0-4.37 23.18c-.1-1-.17-2.53.04-3.62l1.55-6.57s-.39-.79-.39-1.95c0-1.83 1.06-3.2 2.38-3.2 1.13 0 1.67.85 1.67 1.86 0 1.13-.72 2.82-1.09 4.38-.31 1.31.66 2.38 1.95 2.38 2.33 0 4.12-2.46 4.12-6.01 0-3.14-2.25-5.34-5.47-5.34-3.72 0-5.91 2.79-5.91 5.68 0 1.13.43 2.34.97 3 .1.13.12.24.09.38l-.37 1.52c-.06.25-.2.31-.46.19-1.71-.8-2.78-3.3-2.78-5.31 0-4.32 3.14-8.28 9.05-8.28 4.75 0 8.44 3.38 8.44 7.9 0 4.72-2.98 8.52-7.12 8.52-1.39 0-2.7-.72-3.15-1.57l-.86 3.26c-.31 1.19-1.15 2.68-1.71 3.59A12 12 0 1 0 12 0Z"/></svg>Save
	</a>
	<?php
}
