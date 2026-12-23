<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

add_action( 'add_meta_boxes_post', function () {
	add_meta_box( 'daymark-guide-builder', 'Field Guide · Build a chapter', __NAMESPACE__ . '\guide_builder', 'post', 'normal' );
} );
add_action( 'admin_enqueue_scripts', function ( $hook ) {
	if ( in_array( $hook, [ 'post.php', 'post-new.php' ], true ) && 'post' === get_current_screen()->post_type ) {
		wp_enqueue_media();
		wp_enqueue_script( 'daymark-guide-builder', get_theme_file_uri( 'assets/js/guide-editor.js' ), [ 'media-editor' ], '1.2.0', true );
	}
} );
function guide_builder() {
	?>
	<div id="dm-builder">
	<p>Set a featured image and excerpt first. Build each chapter here, then paste it in a Shortcode block or the classic text editor. Edit the chapter directly in your post after inserting it.</p>
	<?php foreach ( [ 'n'=>'Chapter number', 'label'=>'Guide label', 'title'=>'Heading', 'x'=>'Optional pin X (%)', 'y'=>'Optional pin Y (%)', 'colors'=>'Optional colors (#eadcc6,#938954)' ] as $key=>$label ) { ?>
	<p><label><?php echo esc_html( $label ); ?> <input type="text" data-key="<?php echo esc_attr( $key ); ?>" value="<?php echo 'n' === $key ? '1' : ''; ?>"></label></p>
	<?php } ?>
	<p><?php foreach ( [ 'image'=>'Main photo', 'before'=>'Before photo', 'detail'=>'Detail photo' ] as $key=>$label ) { ?>
	<button type="button" class="button" data-media="<?php echo esc_attr( $key ); ?>"><?php echo esc_html( $label ); ?></button>
	<?php } ?></p>
	<p><label><input type="checkbox"> Add rug calculator</label></p>
	<label>Chapter text<textarea rows="3" class="widefat"></textarea></label>
	<p><button type="button" class="button button-primary" data-copy-step>Copy chapter</button> <button type="button" class="button" data-next>Next chapter</button> <span role="status"></span></p>
	<textarea aria-label="Chapter shortcode" class="widefat" rows="4" readonly></textarea>
	</div>
	<?php
}