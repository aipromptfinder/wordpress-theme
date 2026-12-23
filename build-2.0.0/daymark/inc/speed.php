<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;
function guest_speed() {
	return on( 'speed' ) && ! is_admin() && ! is_user_logged_in() && ! is_customize_preview();
}
add_action( 'wp', function () {
	if ( ! guest_speed() ) { return; }
	remove_action( 'wp_head', 'print_emoji_detection_script', 7 );
	remove_action( 'wp_print_styles', 'print_emoji_styles' );
	remove_action( 'wp_enqueue_scripts', 'wp_enqueue_emoji_styles' );
	remove_action( 'wp_head', 'wp_oembed_add_host_js' );
	remove_action( 'wp_head', 'wp_oembed_add_discovery_links' );
	remove_action( 'wp_head', 'wp_shortlink_wp_head', 10 );
	remove_action( 'wp_head', 'rsd_link' );
	remove_action( 'wp_head', 'wlwmanifest_link' );
	remove_action( 'wp_head', 'wp_generator' );
} );
add_action( 'wp_enqueue_scripts', function () {
	if ( guest_speed() ) {
		foreach ( [ 'jquery','jquery-core','jquery-migrate','wp-embed' ] as $key ) {
			wp_dequeue_script( $key );
			wp_deregister_script( $key );
		}
		$content = is_singular() ? (string) get_post_field( 'post_content', get_queried_object_id() ) : '';
		// Retain core CSS for complex, styled and third-party blocks.
		$plain = ! preg_match( '~<!-- wp:(?!(?:paragraph|heading|image)(?: -->)|daymark/(?:recipe|ingredients|step|room-plan|prompt-studio|coloring-studio|field-note) )~', $content );
		if ( ! is_singular() || $plain ) {
			foreach ( [ 'wp-block-library','wp-block-library-theme','global-styles','classic-theme-styles' ] as $handle ) { wp_dequeue_style( $handle ); }
		}
	}
	$css_ver = (string) ( @filemtime( ROOT . 'assets/css/main.css' ) ?: '2.0.0' );
	wp_enqueue_style( 'daymark', get_theme_file_uri( 'assets/css/main.css' ), [], $css_ver );
	// Inline the small design-token sheet to avoid a second stylesheet request.
	$tokens = file_get_contents( ROOT . 'style.css' );
	wp_add_inline_style( 'daymark', substr( $tokens, strpos( $tokens, ':root' ) ) . design_css() );
	$js_ver = (string) ( @filemtime( ROOT . 'assets/js/main.min.js' ) ?: '2.0.0' );
	wp_enqueue_script( 'daymark', get_theme_file_uri( 'assets/js/main.min.js' ), [], $js_ver, [ 'strategy'=>'defer','in_footer'=>true ] );
	if ( story() && on( 'pin_studio' ) ) {
		$pc_ver = (string) ( @filemtime( ROOT . 'assets/css/pin-studio.css' ) ?: '2.4.0' );
		$pj_ver = (string) ( @filemtime( ROOT . 'assets/js/pin-studio.js' ) ?: '2.4.0' );
		wp_add_inline_script( 'daymark', 'window.daymarkPinAssets=' . wp_json_encode( [
			'css' => add_query_arg( 'ver', $pc_ver, get_theme_file_uri( 'assets/css/pin-studio.css' ) ),
			'js'  => add_query_arg( 'ver', $pj_ver, get_theme_file_uri( 'assets/js/pin-studio.js' ) ),
		] ) . ';', 'before' );
	}
}, 999 );
add_action( 'wp_head', function () {
	if ( ! story() || is_admin() || is_feed() || is_embed() ) { return; }
	$thumb_id = (int) get_post_thumbnail_id( get_queried_object_id() );
	if ( ! $thumb_id ) { return; }
	$src = wp_get_attachment_image_url( $thumb_id, 'large' );
	if ( ! $src ) { return; }
	$srcset = wp_get_attachment_image_srcset( $thumb_id, 'large' );
	echo '<link rel="preload" as="image" href="' . esc_url( $src ) . '"';
	if ( $srcset ) {
		echo ' imagesrcset="' . esc_attr( $srcset ) . '" imagesizes="(max-width: 760px) 100vw, 760px"';
	}
	echo ' fetchpriority="high">' . "\n";
}, 1 );
add_filter( 'wp_content_img_tag', function ( $html, $context, $id ) {
	if ( ! guest_speed() ) { return $html; }
	$img = new \WP_HTML_Tag_Processor( $html );
	if ( ! $img->next_tag( 'IMG' ) ) { return $html; }
	$img->set_attribute( 'loading', 'lazy' );
	$img->set_attribute( 'decoding', 'async' );
	$img->remove_attribute( 'fetchpriority' );
	if ( $id && ( ! $img->get_attribute( 'width' ) || ! $img->get_attribute( 'height' ) ) ) {
		$size = wp_get_attachment_image_src( $id, 'full' );
		if ( $size ) {
			$img->set_attribute( 'width', $size[1] );
			$img->set_attribute( 'height', $size[2] );
		}
	}
	return $img->get_updated_html();
}, 20, 3 );
function hero() {
	if ( ! post_password_required() ) {
		the_post_thumbnail( 'large', [ 'class'=>'hero','loading'=>'eager','decoding'=>'sync','fetchpriority'=>'high','sizes'=>'(max-width: 760px) 100vw, 760px' ] );
	}
}
function navigation() {
	if ( has_nav_menu( 'primary' ) ) {
		wp_nav_menu( [ 'theme_location'=>'primary','depth'=>1,'container'=>false ] );
		return;
	}
	foreach ( get_categories( [ 'number'=>5,'orderby'=>'count','order'=>'DESC' ] ) as $cat ) {
		echo '<a href="' . esc_url( get_category_link( $cat ) ) . '">' . esc_html( $cat->name ) . '</a>';
	}
}
function kicker() {
	$id = category( get_the_ID() );
	if ( $id ) { echo '<a class="kicker" href="' . esc_url( get_category_link( $id ) ) . '">' . esc_html( get_cat_name( $id ) ) . '</a>'; }
}
function feed_cards( $q, $feature = false ) {
	$page = max( 1, (int) $q->get( 'paged' ) );
	if ( ! $q->post_count && ! get_query_var( 'daymark_pins' ) ) { echo '<p>No stories found.</p>'; get_search_form(); }
	if ( $feature && 1 === $page && $q->have_posts() ) {
		$q->the_post(); ?>
		<article class="lead"><?php hero(); ?><div><?php kicker(); ?>
		<h1><a href="<?php the_permalink(); ?>"><?php the_title(); ?></a></h1>
		<p><?php echo esc_html( wp_trim_words( get_the_excerpt(), 23 ) ); ?></p>
		<a class="more" href="<?php the_permalink(); ?>">Read the story →</a></div></article>
	<?php }
	if ( $q->current_post + 1 < $q->post_count ) {
		echo '<h2 class="section-title">Latest stories</h2><div class="stories">';
		while ( $q->have_posts() ) {
			$q->the_post(); ?>
			<article><a href="<?php the_permalink(); ?>" tabindex="-1" aria-hidden="true"><?php echo picture( get_post_thumbnail_id(), 'medium_large' ); ?></a>
			<?php kicker(); ?><h3><a href="<?php the_permalink(); ?>"><?php the_title(); ?></a></h3>
			<small><?php echo esc_html( get_the_date() ); ?></small></article>
		<?php }
		echo '</div>';
	}
	echo '<nav class="pages" aria-label="Pages">' . wp_kses_post( paginate_links( [ 'current'=>$page,'total'=>$q->max_num_pages ] ) ) . '</nav>';
	wp_reset_postdata();
}
