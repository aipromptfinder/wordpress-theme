<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

function valid_pin_image( $id ) {
	$id = absint( $id );
	return $id && wp_attachment_is_image( $id ) && 'trash' !== get_post_status( $id ) ? $id : 0;
}

function pinterest_details( $post_id ) {
	$raw_creatives = get_post_meta( $post_id, '_daymark_pinterest_creatives', true );
	$creatives = [];
	if ( is_string( $raw_creatives ) && '' !== $raw_creatives ) {
		$decoded = json_decode( $raw_creatives, true );
		if ( is_array( $decoded ) ) {
			foreach ( array_slice( $decoded, 0, 3 ) as $item ) {
				if ( ! is_array( $item ) ) { continue; }
				$img = valid_pin_image( $item['image'] ?? 0 );
				if ( ! $img ) { continue; }
				$creatives[] = [
					'image'       => $img,
					'title'       => wp_html_excerpt( sanitize_text_field( (string) ( $item['title'] ?? '' ) ), 100, '' ),
					'description' => wp_html_excerpt( sanitize_text_field( (string) ( $item['description'] ?? '' ) ), 500, '' ),
				];
			}
		}
	}
	return [
		'title'       => get_post_meta( $post_id, '_daymark_pinterest_title', true ),
		'description' => get_post_meta( $post_id, '_daymark_pinterest_description', true ),
		'image'       => valid_pin_image( get_post_meta( $post_id, '_daymark_pinterest_image', true ) ),
		'creatives'   => $creatives,
	];
}

function pinterest_creatives_markup( $post_id ) {
	if ( ! on( 'pins' ) && ! on( 'cut' ) ) { return ''; }
	$pin = pinterest_details( $post_id );
	if ( empty( $pin['creatives'] ) ) { return ''; }
	$post_title = html_entity_decode( wp_strip_all_tags( get_the_title( $post_id ) ), ENT_QUOTES | ENT_HTML5, 'UTF-8' );
	$permalink = get_permalink( $post_id );
	$out = '<details class="dm-more-pins"><summary>More Pins to Save (' . count( $pin['creatives'] ) . ')</summary><div class="dm-more-pins-grid">';
	foreach ( $pin['creatives'] as $idx => $c ) {
		$media = wp_get_attachment_image_url( $c['image'], 'large' );
		if ( ! $media ) { continue; }
		$label = $c['title'] ?: ( $post_title . ' — Pin ' . ( $idx + 2 ) );
		$desc = $c['description'] ?: $label;
		$save = 'https://www.pinterest.com/pin/create/button/?' . http_build_query( [
			'url'         => $permalink,
			'media'       => wp_get_attachment_image_url( $c['image'], 'full' ) ?: $media,
			'description' => $desc,
		], '', '&', PHP_QUERY_RFC3986 );
		$img_html = wp_get_attachment_image( $c['image'], 'medium_large', false, [
			'loading'              => 'lazy',
			'decoding'             => 'async',
			'data-pin-description' => $desc,
			'data-pin-media'       => wp_get_attachment_image_url( $c['image'], 'full' ) ?: $media,
		] );
		$out .= '<figure class="dm-alt-pin">' . $img_html . '<figcaption>' . esc_html( $label ) . '</figcaption>';
		$out .= '<a class="dm-pin" href="' . esc_url( $save ) . '" target="_blank" rel="noopener noreferrer nofollow" data-pin-log>Save Pin</a></figure>';
	}
	return $out . '</div></details>';
}

add_action( 'add_meta_boxes_post', function () {
	add_meta_box( 'daymark-pinterest', 'Pinterest sharing', __NAMESPACE__ . '\\pinterest_box', 'post', 'side' );
} );

function pinterest_box( $post ) {
	$pin = pinterest_details( $post->ID );
	$featured = get_post_thumbnail_id( $post );
	$source = $pin['image'] ?: $featured;
	$meta = $source ? wp_get_attachment_metadata( $source ) : [];
	wp_nonce_field( 'daymark_pinterest_' . $post->ID, 'daymark_pinterest_nonce' );
	?>
	<p class="description">Customize the hero Save link, Pin Studio, and up to 3 extra Pin creatives.</p>
	<p><label for="dm-pin-title">Share title</label>
	<input class="widefat" id="dm-pin-title" name="dm_pin_title" maxlength="100" value="<?php echo esc_attr( $pin['title'] ); ?>" placeholder="Use post title"></p>
	<p><label for="dm-pin-description">Share description</label>
	<textarea class="widefat" rows="4" id="dm-pin-description" name="dm_pin_description" maxlength="500" placeholder="Use share title"><?php echo esc_textarea( $pin['description'] ); ?></textarea></p>
	<p><strong>Optional Pinterest image</strong></p>
	<div id="dm-pin-preview"><?php if ( $pin['image'] ) { echo wp_get_attachment_image( $pin['image'], 'thumbnail' ); } ?></div>
	<?php if ( current_user_can( 'upload_files' ) ) : ?>
		<input id="dm-pin-image" name="dm_pin_image" type="hidden" value="<?php echo absint( $pin['image'] ); ?>">
		<button class="button" type="button" id="dm-pin-pick" data-target="dm-pin-image" data-preview="dm-pin-preview" data-clear="dm-pin-clear">Choose image</button>
		<button class="button-link" type="button" id="dm-pin-clear" data-target="dm-pin-image" data-preview="dm-pin-preview" <?php echo $pin['image'] ? '' : 'hidden'; ?>>Use featured image</button>
	<?php endif; ?>
	<hr>
	<p><strong>Extra Pin creatives (optional, up to 3)</strong></p>
	<?php for ( $i = 0; $i < 3; $i++ ) :
		$slot = $pin['creatives'][ $i ] ?? [ 'image' => 0, 'title' => '', 'description' => '' ];
		?>
		<fieldset style="border:1px solid #dcdcde;padding:8px;margin:0 0 8px">
			<legend>Pin <?php echo (int) ( $i + 2 ); ?></legend>
			<div id="dm-pin-alt-preview-<?php echo (int) $i; ?>"><?php if ( $slot['image'] ) { echo wp_get_attachment_image( $slot['image'], 'thumbnail' ); } ?></div>
			<?php if ( current_user_can( 'upload_files' ) ) : ?>
				<input type="hidden" id="dm-pin-alt-img-<?php echo (int) $i; ?>" name="dm_pin_alt_image[<?php echo (int) $i; ?>]" value="<?php echo absint( $slot['image'] ); ?>">
				<button class="button button-small dm-pin-alt-pick" type="button" data-target="dm-pin-alt-img-<?php echo (int) $i; ?>" data-preview="dm-pin-alt-preview-<?php echo (int) $i; ?>" data-clear="dm-pin-alt-clear-<?php echo (int) $i; ?>">Choose image</button>
				<button class="button-link dm-pin-alt-clear" type="button" id="dm-pin-alt-clear-<?php echo (int) $i; ?>" data-target="dm-pin-alt-img-<?php echo (int) $i; ?>" data-preview="dm-pin-alt-preview-<?php echo (int) $i; ?>" <?php echo $slot['image'] ? '' : 'hidden'; ?>>Remove</button>
			<?php endif; ?>
			<input class="widefat" style="margin-top:4px" name="dm_pin_alt_title[<?php echo (int) $i; ?>]" maxlength="100" value="<?php echo esc_attr( $slot['title'] ); ?>" placeholder="Pin title (optional)">
			<textarea class="widefat" style="margin-top:4px" rows="2" name="dm_pin_alt_description[<?php echo (int) $i; ?>]" maxlength="500" placeholder="Pin description (optional)"><?php echo esc_textarea( $slot['description'] ); ?></textarea>
		</fieldset>
	<?php endfor; ?>
	<p><strong>Last saved settings</strong></p>
	<ul class="ul-disc">
		<li><?php echo $featured ? 'Featured image set.' : 'Add a featured image to show the hero Save button.'; ?></li>
		<li><?php echo $pin['title'] ? 'Custom title set.' : 'Using the post title.'; ?></li>
		<li><?php echo $pin['description'] ? 'Custom description set.' : 'Add a description to explain why readers should save this post.'; ?></li>
		<li><?php echo esc_html( sprintf( '%d extra Pin creative(s) saved.', count( $pin['creatives'] ) ) ); ?></li>
		<?php if ( $source ) : ?>
			<li><?php echo esc_html( $pin['image'] ? 'Custom image' : 'Featured image' ); ?>
			<?php if ( ! empty( $meta['width'] ) && ! empty( $meta['height'] ) ) : ?>
				<?php echo esc_html( sprintf( '(%d × %d)', $meta['width'], $meta['height'] ) ); ?>
				<?php echo abs( $meta['width'] / $meta['height'] - 2 / 3 ) < 0.02 ? ' · 2:3 portrait' : ' · Consider a 2:3 portrait crop.'; ?>
			<?php endif; ?></li>
			<li><?php echo get_post_meta( $source, '_wp_attachment_image_alt', true ) ? 'Image alt text set.' : 'Check the image alt text in Media Library.'; ?></li>
		<?php endif; ?>
	</ul>
	<?php
}

add_action( 'admin_enqueue_scripts', function ( $hook ) {
	if ( ! in_array( $hook, [ 'post.php', 'post-new.php' ], true ) || 'post' !== get_current_screen()->post_type || ! current_user_can( 'upload_files' ) ) { return; }
	wp_enqueue_media();
	wp_add_inline_script( 'media-editor', <<<'JS'
document.addEventListener('click', event => {
	const btn = event.target.closest('#dm-pin-pick, #dm-pin-clear, .dm-pin-alt-pick, .dm-pin-alt-clear');
	if (!btn) return;
	const field = document.getElementById(btn.dataset.target || 'dm-pin-image');
	const preview = document.getElementById(btn.dataset.preview || 'dm-pin-preview');
	if (!field || !preview) return;
	const isClear = btn.id === 'dm-pin-clear' || btn.classList.contains('dm-pin-alt-clear');
	if (isClear) {
		field.value = '0';
		preview.replaceChildren();
		btn.hidden = true;
		return;
	}
	const clear = document.getElementById(btn.dataset.clear || 'dm-pin-clear');
	const frame = wp.media({title: 'Pinterest image', library: {type: 'image'}, multiple: false, button: {text: 'Use for Pinterest'}});
	frame.once('select', () => {
		const item = frame.state().get('selection').first().toJSON();
		const image = new Image();
		image.src = item.sizes?.thumbnail?.url || item.url;
		image.alt = item.alt || '';
		image.style.maxWidth = '100%';
		preview.replaceChildren(image);
		field.value = item.id;
		if (clear) clear.hidden = false;
	});
	frame.open();
});
JS
	);
} );

add_action( 'save_post_post', function ( $post_id ) {
	$nonce = $_POST['daymark_pinterest_nonce'] ?? '';
	if ( ! is_string( $nonce ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $nonce ) ), 'daymark_pinterest_' . $post_id )
		|| ! current_user_can( 'edit_post', $post_id ) || wp_is_post_revision( $post_id ) || wp_is_post_autosave( $post_id )
		|| ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) ) { return; }
	foreach ( [ 'title' => 100, 'description' => 500 ] as $key => $limit ) {
		$value = $_POST[ 'dm_pin_' . $key ] ?? null;
		if ( ! is_string( $value ) ) { continue; }
		$clean = wp_html_excerpt( sanitize_text_field( wp_unslash( $value ) ), $limit );
		if ( '' === $clean ) {
			delete_post_meta( $post_id, '_daymark_pinterest_' . $key );
		} else {
			update_post_meta( $post_id, '_daymark_pinterest_' . $key, wp_slash( $clean ) );
		}
	}
	if ( ! current_user_can( 'upload_files' ) ) { return; }
	$raw = $_POST['dm_pin_image'] ?? null;
	if ( is_string( $raw ) && ctype_digit( $raw ) ) {
		$id = absint( $raw );
		if ( ! $id ) {
			delete_post_meta( $post_id, '_daymark_pinterest_image' );
		} elseif ( wp_attachment_is_image( $id ) && current_user_can( 'read_post', $id ) && 'trash' !== get_post_status( $id ) ) {
			update_post_meta( $post_id, '_daymark_pinterest_image', $id );
		}
	}
	if ( isset( $_POST['dm_pin_alt_image'] ) && is_array( $_POST['dm_pin_alt_image'] ) ) {
		$alt_titles = is_array( $_POST['dm_pin_alt_title'] ?? null ) ? $_POST['dm_pin_alt_title'] : [];
		$alt_descs  = is_array( $_POST['dm_pin_alt_description'] ?? null ) ? $_POST['dm_pin_alt_description'] : [];
		$saved = [];
		for ( $i = 0; $i < 3; $i++ ) {
			$img_raw = $_POST['dm_pin_alt_image'][ $i ] ?? '';
			if ( ! is_string( $img_raw ) || ! ctype_digit( $img_raw ) ) { continue; }
			$img_id = absint( $img_raw );
			if ( ! $img_id || ! wp_attachment_is_image( $img_id ) || ! current_user_can( 'read_post', $img_id ) || 'trash' === get_post_status( $img_id ) ) { continue; }
			$t = is_string( $alt_titles[ $i ] ?? null ) ? wp_html_excerpt( sanitize_text_field( wp_unslash( $alt_titles[ $i ] ) ), 100, '' ) : '';
			$d = is_string( $alt_descs[ $i ] ?? null ) ? wp_html_excerpt( sanitize_text_field( wp_unslash( $alt_descs[ $i ] ) ), 500, '' ) : '';
			$saved[] = [ 'image' => $img_id, 'title' => $t, 'description' => $d ];
		}
		if ( empty( $saved ) ) {
			delete_post_meta( $post_id, '_daymark_pinterest_creatives' );
		} else {
			update_post_meta( $post_id, '_daymark_pinterest_creatives', wp_slash( wp_json_encode( $saved ) ) );
		}
	}
} );
