<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

function field_guide() {
	return story() && has_shortcode( get_post_field( 'post_content', get_queried_object_id(), 'raw' ), 'daymark_step' );
}

add_action( 'wp_enqueue_scripts', function () {
	if ( ! field_guide() ) { return; }
	wp_enqueue_style( 'daymark-guide', get_theme_file_uri( 'assets/css/guide.css' ), [ 'daymark' ], '1.2.0' );
	wp_enqueue_script_module( 'daymark-guide', get_theme_file_uri( 'assets/js/guide.js' ), [], '1.2.0' );
}, 1001 );

function guide_steps() {
	preg_match_all( '/' . get_shortcode_regex( [ 'daymark_step' ] ) . '/s', get_post_field( 'post_content', get_queried_object_id(), 'raw' ), $matches, PREG_SET_ORDER );
	$steps = [];
	foreach ( $matches as $m ) {
		if ( '[' !== $m[1] ) { $steps[] = shortcode_parse_atts( $m[3] ); }
	}
	return $steps;
}

function guide_photo( $id, $lead = false ) {
	return wp_get_attachment_image( absint( $id ), 'large', false, [
		'loading' => $lead ? 'eager' : 'lazy', 'fetchpriority' => $lead ? 'high' : 'auto',
		'sizes' => '(max-width:760px) 100vw, 560px',
	] );
}

add_shortcode( 'daymark_step', function ( $atts, $content ) {
	$a = shortcode_atts( [ 'n'=>1, 'label'=>'', 'title'=>'', 'image'=>0, 'before'=>0, 'detail'=>0, 'tool'=>'', 'colors'=>'' ], $atts );
	$n = absint( $a['n'] );
	$photo = guide_photo( $a['image'] );
	$before = $a['before'] ? guide_photo( $a['before'] ) : '';
	$compare = $photo && $before;
	ob_start();
	?>
	<section class="spread" id="step-<?php echo $n; ?>">
	<?php if ( $photo ) { ?>
	<div class="visual"><div class="photo<?php echo $compare ? ' pair' : ''; ?>" data-id="<?php echo absint( $a['image'] ); ?>">
		<?php echo $photo; ?>
		<?php if ( $compare ) { ?>
		<div class="front"><?php echo $before; ?></div>
		<span class="tag">Before</span><span class="tag end">After</span><span class="grab" aria-hidden="true">↔</span>
		<input type="range" aria-label="Before and after" value="50">
		<?php } ?>
	</div><?php if ( $compare ) { ?><div class="caption">Drag to compare</div><?php } ?></div>
	<?php } ?>
	<div class="copy"><small><?php echo esc_html( sprintf( '%02d / %02d · %s', $n, count( guide_steps() ), $a['label'] ) ); ?></small>
	<h2 id="idea-<?php echo $n; ?>"><?php echo esc_html( $a['title'] ); ?></h2>
	<?php echo wp_kses_post( wpautop( trim( (string) $content ) ) ); ?>
	<?php if ( $a['detail'] ) { echo guide_photo( $a['detail'] ); } ?>
	<?php if ( 'rug' === $a['tool'] ) { ?>
	<div class="tool" hidden><div class="row">Sofa width <button type="button" aria-label="Narrower sofa">−</button><b></b><button type="button" aria-label="Wider sofa">+</button></div>
	<output aria-live="polite"></output>Suggested rug size. Tape the outline on your floor to check doors and walkways.</div>
	<?php } ?>
	<?php if ( $a['colors'] ) { ?>
	<div class="palette"><?php foreach ( explode( ',', $a['colors'] ) as $hex ) {
		$color = sanitize_hex_color( trim( $hex ) );
		if ( $color ) { echo '<i title="' . esc_attr( $color ) . '" style="background:' . esc_attr( $color ) . '"></i>'; }
	} ?></div><?php } ?>
	</div></section>
	<?php
	return ob_get_clean();
} );
