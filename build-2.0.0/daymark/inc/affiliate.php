<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

// Product records are reusable editorial data. Only shortcodes expose them.
add_action( 'init', function () {
	$caps = [
		'edit_post', 'read_post', 'delete_post', 'edit_posts', 'edit_others_posts',
		'publish_posts', 'read_private_posts', 'read', 'delete_posts', 'delete_private_posts',
		'delete_published_posts', 'delete_others_posts', 'edit_private_posts',
		'edit_published_posts', 'create_posts',
	];
	register_post_type( 'dm_product', [
		'labels' => [
			'name'          => 'Affiliate products',
			'singular_name' => 'Affiliate product',
			'add_new_item'  => 'Add affiliate product',
			'edit_item'     => 'Edit affiliate product',
			'not_found'     => 'No affiliate products yet.',
		],
		'public'          => false,
		'show_ui'         => true,
		'show_in_rest'    => false,
		'menu_icon'       => 'dashicons-cart',
		'rewrite'         => false,
		'query_var'       => false,
		'supports'        => [ 'title', 'thumbnail', 'excerpt' ],
		'capability_type' => 'dm_product',
		'capabilities'    => array_fill_keys( $caps, 'manage_options' ),
		'map_meta_cap'    => false,
	] );
} );

function product_destination( $value ) {
	if ( ! is_string( $value ) ) { return ''; }
	$value = trim( $value );
	if ( strlen( $value ) > 2048 || ! filter_var( $value, FILTER_VALIDATE_URL ) || 'https' !== wp_parse_url( $value, PHP_URL_SCHEME )
		|| null !== wp_parse_url( $value, PHP_URL_USER ) || null !== wp_parse_url( $value, PHP_URL_PASS ) ) { return ''; }
	return esc_url_raw( $value, [ 'https' ] );
}

add_action( 'add_meta_boxes_dm_product', function ( $post ) {
	add_meta_box( 'dm-product-details', 'Affiliate link and display', __NAMESPACE__ . '\\product_fields', 'dm_product', 'normal', 'high' );
	// Some themes have no featured image support. Keep the media picker available there too.
	if ( ! current_theme_supports( 'post-thumbnails', 'dm_product' ) && current_user_can( 'upload_files' ) ) {
		wp_enqueue_media( [ 'post' => $post ] );
		add_meta_box( 'postimagediv', 'Product image', 'post_thumbnail_meta_box', 'dm_product', 'side', 'low' );
	}
} );

function product_fields( $post ) {
	wp_nonce_field( 'daymark_product_' . $post->ID, 'dm_product_nonce' );
	$link = product_destination( get_post_meta( $post->ID, '_dm_product_url', true ) );
	?>
	<p>Use the post title for the product name, the excerpt for a short recommendation and the featured image for a photo.</p>
	<p><label for="dm-product-url">Affiliate destination (HTTPS)</label>
	<input class="widefat" type="url" pattern="https://.+" id="dm-product-url" name="dm_product_url" maxlength="2048" value="<?php echo esc_attr( $link ); ?>"></p>
	<?php if ( ! $link ) : ?><p><strong>No valid link saved.</strong> Products without a title and a valid link stay hidden.</p><?php endif; ?>
	<p><label for="dm-product-price">Price or price range (optional)</label><br>
	<input type="text" id="dm-product-price" name="dm_product_price" maxlength="50" value="<?php echo esc_attr( get_post_meta( $post->ID, '_dm_product_price', true ) ); ?>"></p>
	<p><label for="dm-product-cta">Button text</label><br>
	<input type="text" id="dm-product-cta" name="dm_product_cta" maxlength="60" placeholder="View product" value="<?php echo esc_attr( get_post_meta( $post->ID, '_dm_product_cta', true ) ); ?>"></p>
	<p>Publish the product, then paste this into a Shortcode block.</p>
	<code>[daymark_product id="<?php echo absint( $post->ID ); ?>"]</code>
	<p>To compare up to six products, replace the second ID with another published product ID.</p>
	<code>[daymark_compare ids="<?php echo absint( $post->ID ); ?>,456"]</code>
	<?php
}

add_filter( 'manage_dm_product_posts_columns', function ( $columns ) {
	$columns['dm_shortcode'] = 'Shortcode';
	return $columns;
} );
add_action( 'manage_dm_product_posts_custom_column', function ( $column, $id ) {
	if ( 'dm_shortcode' === $column ) { echo '<code>[daymark_product id="' . absint( $id ) . '"]</code>'; }
}, 10, 2 );

add_action( 'save_post_dm_product', function ( $id ) {
	$nonce = $_POST['dm_product_nonce'] ?? null;
	if ( ! is_string( $nonce ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $nonce ) ), 'daymark_product_' . $id )
		|| ! current_user_can( 'manage_options' ) || ! current_user_can( 'edit_post', $id )
		|| wp_is_post_revision( $id ) || wp_is_post_autosave( $id ) || ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) ) { return; }
	foreach ( [ 'url' => 2048, 'price' => 50, 'cta' => 60 ] as $key => $limit ) {
		$raw = $_POST[ 'dm_product_' . $key ] ?? null;
		if ( ! is_string( $raw ) ) { continue; }
		$value = wp_unslash( $raw );
		$value = 'url' === $key ? product_destination( $value ) : wp_html_excerpt( sanitize_text_field( $value ), $limit );
		if ( '' === $value ) {
			delete_post_meta( $id, '_dm_product_' . $key );
		} else {
			update_post_meta( $id, '_dm_product_' . $key, wp_slash( $value ) );
		}
	}
} );

function product_shortcode( $atts, $content, $tag ) {
	$compare = 'daymark_compare' === $tag;
	$ids = $atts[ $compare ? 'ids' : 'id' ] ?? '';
	if ( ! is_string( $ids ) || strlen( $ids ) > 150 ) { return ''; }
	$ids = array_unique( array_map( 'trim', explode( ',', $ids ) ) );
	if ( count( $ids ) > ( $compare ? 6 : 1 ) ) { return ''; }
	$products = [];
	foreach ( $ids as $id ) {
		if ( ! preg_match( '/^[1-9][0-9]{0,17}$/D', $id ) ) { continue; }
		$p = get_post( (int) $id );
		if ( ! $p || 'dm_product' !== $p->post_type || 'publish' !== $p->post_status || $p->post_password ) { continue; }
		$url = product_destination( get_post_meta( $id, '_dm_product_url', true ) );
		$title = trim( wp_strip_all_tags( $p->post_title ) );
		if ( ! $url || '' === $title ) { continue; }
		$cta = get_post_meta( $id, '_dm_product_cta', true ) ?: 'View product';
		$products[] = [
			'image' => get_post_thumbnail_id( $p ),
			'title' => $title,
			'note'  => wp_strip_all_tags( $p->post_excerpt ),
			'price' => get_post_meta( $id, '_dm_product_price', true ),
			'link'  => sprintf(
				'<a href="%s" rel="sponsored nofollow noopener noreferrer" aria-label="%s">%s</a>',
				esc_url( $url, [ 'https' ] ), esc_attr( $cta . ' — ' . $title ), esc_html( $cta )
			),
		];
	}
	if ( ! $products ) { return ''; }
	$notice = trim( (string) opt( 'notice' ) ) ?: 'We may earn a commission if you buy through these links.';
	ob_start();
	?>
	<aside class="dm-products" aria-label="Affiliate recommendations" style="border:1px solid currentColor;border-radius:var(--card-radius,12px);padding:1em;margin:1.5em 0">
		<p><small><?php echo esc_html( $notice ); ?></small></p>
		<?php if ( count( $products ) > 1 ) : ?>
			<div role="region" tabindex="0" aria-label="Product comparison" style="overflow-x:auto">
			<table style="width:100%;text-align:left;border-spacing:.5em">
				<caption>Product comparison</caption>
				<thead><tr><th scope="col">Product</th><th scope="col">Price</th><th scope="col">Shop</th></tr></thead>
				<tbody>
				<?php foreach ( $products as $item ) : ?>
					<tr>
						<th scope="row"><?php if ( $item['image'] ) { echo picture( $item['image'] ) . '<br>'; } ?>
							<?php echo esc_html( $item['title'] ); ?>
							<?php if ( $item['note'] ) { echo '<br><small>' . esc_html( $item['note'] ) . '</small>'; } ?>
						</th>
						<td><?php echo esc_html( $item['price'] ?: 'See seller' ); ?></td>
						<td><?php echo $item['link']; ?></td>
					</tr>
				<?php endforeach; ?>
				</tbody>
			</table></div>
		<?php else : $item = $products[0]; ?>
			<div style="display:flex;flex-wrap:wrap;align-items:center;gap:1em">
				<?php if ( $item['image'] ) { echo picture( $item['image'] ); } ?>
				<div style="flex:1 1 14em">
					<strong><?php echo esc_html( $item['title'] ); ?></strong>
					<?php if ( $item['note'] ) { echo '<p>' . esc_html( $item['note'] ) . '</p>'; } ?>
					<p><?php echo esc_html( $item['price'] ) . ' ' . $item['link']; ?></p>
				</div>
			</div>
		<?php endif; ?>
	</aside>
	<?php
	return ob_get_clean();
}
add_shortcode( 'daymark_product', __NAMESPACE__ . '\\product_shortcode' );
add_shortcode( 'daymark_compare', __NAMESPACE__ . '\\product_shortcode' );
