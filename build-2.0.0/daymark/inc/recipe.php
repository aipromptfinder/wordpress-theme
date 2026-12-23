<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

add_action( 'init', function () {
	wp_register_script( 'daymark-recipe-editor', content_asset( 'assets/js/recipe-editor.js' ),
		[ 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-data', 'wp-components', 'wp-core-data', 'wp-editor' ], '2.3.0', true );
	foreach ( [
		'recipe' => [ 'summary', 'prep', 'cook', 'servings', 'cuisine', 'course', 'equipment', 'swaps', 'storage', 'nutrition' ],
		'ingredients' => [ 'lines' ],
		'step' => [ 'label', 'instruction', 'image' ],
	] as $name => $keys ) {
		$args = [
			'api_version' => 3,
			'editor_script_handles' => [ 'daymark-recipe-editor' ],
			'supports' => [ 'html' => false, 'multiple' => 'step' === $name ],
			'attributes' => array_fill_keys( $keys, [ 'type' => 'string' ] ),
		];
		if ( 'step' === $name ) { $args['attributes']['image'] = [ 'type' => 'number' ]; }
		if ( 'recipe' === $name ) {
			$args['render_callback'] = __NAMESPACE__ . '\\render_recipe';
		} else {
			$args['parent'] = [ 'daymark/recipe' ];
		}
		register_block_type( 'daymark/' . $name, $args );
	}
} );

function recipe_fields( $block ) {
	$text = static fn( $value ) => is_string( $value ) ? sanitize_text_field( $value ) : '';
	$a = $block['attrs'] ?? [];
	$r = [ 'ingredients' => [], 'steps' => [] ];
	foreach ( [ 'summary', 'course', 'cuisine', 'servings' ] as $key ) {
		$r[ $key ] = $text( $a[ $key ] ?? '' );
	}
	foreach ( [ 'equipment', 'swaps', 'storage', 'nutrition' ] as $key ) {
		$r[ $key ] = is_string( $a[ $key ] ?? null ) ? sanitize_textarea_field( $a[ $key ] ) : '';
	}
	foreach ( [ 'prep', 'cook' ] as $key ) {
		$value = $text( $a[ $key ] ?? '' );
		$r[ $key ] = preg_match( '/^\d{1,6}$/D', $value ) ? (int) $value : null;
	}
	if ( isset( $r['prep'], $r['cook'] ) ) { $r['total'] = $r['prep'] + $r['cook']; }
	foreach ( $block['innerBlocks'] as $child ) {
		$attrs = $child['attrs'] ?? [];
		if ( 'daymark/ingredients' === $child['blockName'] && is_string( $attrs['lines'] ?? null ) ) {
			foreach ( preg_split( '/\R/', $attrs['lines'] ) as $line ) {
				$line = $text( $line );
				if ( '' !== $line ) { $r['ingredients'][] = $line; }
			}
		}
		if ( 'daymark/step' !== $child['blockName'] ) { continue; }
		$instruction = $text( $attrs['instruction'] ?? '' );
		if ( '' === $instruction ) { continue; }
		$image = is_int( $attrs['image'] ?? null ) ? absint( $attrs['image'] ) : 0;
		$r['steps'][] = [
			'name' => $text( $attrs['label'] ?? '' ) ?: 'Step ' . ( count( $r['steps'] ) + 1 ),
			'text' => $instruction,
			'image' => $image && wp_attachment_is_image( $image ) ? $image : 0,
		];
	}
	return $r;
}

function current_recipe() {
	if ( ! story() ) { return null; }
	$id = get_queried_object_id();
	static $cache = [];
	if ( array_key_exists( $id, $cache ) ) { return $cache[ $id ]; }
	$raw = get_post_field( 'post_content', $id, 'raw' );
	$cache[ $id ] = null;
	if ( ! has_block( 'daymark/recipe', $raw ) || str_contains( $raw, '<!--nextpage-->' ) ) { return null; }
	$blocks = array_values( array_filter( parse_blocks( $raw ), static fn( $b ) => 'daymark/recipe' === $b['blockName'] ) );
	if ( 1 === count( $blocks ) ) { $cache[ $id ] = recipe_fields( $blocks[0] ); }
	return $cache[ $id ];
}

function recipe_schema( $data, $id ) {
	$r = current_recipe();
	$image = get_the_post_thumbnail_url( $id, 'full' );
	if ( ! $r || ! $r['ingredients'] || ! $r['steps'] || ! $image || ! $data['headline'] ) { return $data; }
	$data['@type'] = 'Recipe';
	$data['name'] = html_entity_decode( $data['headline'], ENT_QUOTES | ENT_HTML5, 'UTF-8' );
	unset( $data['headline'] );
	$data['image'] = [ $image ];
	foreach ( [ 'summary'=>'description', 'course'=>'recipeCategory', 'cuisine'=>'recipeCuisine', 'servings'=>'recipeYield' ] as $key=>$field ) {
		if ( '' !== $r[ $key ] ) { $data[ $field ] = $r[ $key ]; }
	}
	foreach ( [ 'prep', 'cook', 'total' ] as $key ) {
		if ( isset( $r[ $key ] ) ) { $data[ $key . 'Time' ] = 'PT' . $r[ $key ] . 'M'; }
	}
	$data['recipeIngredient'] = $r['ingredients'];
	foreach ( $r['steps'] as $index=>$step ) {
		$item = [ '@type'=>'HowToStep', 'name'=>$step['name'], 'text'=>$step['text'], 'url'=>get_permalink( $id ) . '#recipe-step-' . ( $index + 1 ) ];
		if ( $step['image'] ) { $item['image'] = wp_get_attachment_image_url( $step['image'], 'full' ); }
		$data['recipeInstructions'][] = $item;
	}
	return $data;
}

add_action( 'wp_enqueue_scripts', function () {
	if ( story() && has_block( 'daymark/recipe', get_queried_object_id() ) ) {
		wp_enqueue_style( 'daymark-recipe', content_asset( 'assets/css/recipe.css' ), [ 'daymark' ], '2.3.0' );
	}
}, 1005 );

function render_recipe( $attributes, $content, $block ) {
	$r = recipe_fields( $block->parsed_block );
	$post_id = get_the_ID() ?: get_queried_object_id();
	$steps_payload = [];
	foreach ( $r['steps'] as $i => $step ) {
		$steps_payload[] = [
			'num'   => $i + 1,
			'name'  => $step['name'],
			'text'  => $step['text'],
			'image' => $step['image'] ? (string) wp_get_attachment_image_url( $step['image'], 'large' ) : '',
		];
	}
	$payload = [
		'postId'      => absint( $post_id ),
		'title'       => html_entity_decode( wp_strip_all_tags( get_the_title( $post_id ) ), ENT_QUOTES | ENT_HTML5, 'UTF-8' ),
		'summary'     => $r['summary'],
		'prep'        => $r['prep'],
		'cook'        => $r['cook'],
		'total'       => $r['total'] ?? null,
		'servings'    => is_numeric( $r['servings'] ) ? max( 1, (int) $r['servings'] ) : 2,
		'course'      => $r['course'],
		'cuisine'     => $r['cuisine'],
		'ingredients' => $r['ingredients'],
		'steps'       => $steps_payload,
	];
	ob_start();
	?>
	<section class="dm-recipe" id="recipe" data-post="<?php echo absint( $post_id ); ?>" data-recipe="<?php echo esc_attr( wp_json_encode( $payload ) ); ?>" aria-label="Recipe">
	<?php if ( $r['summary'] && ( ! current_recipe() || ! has_post_thumbnail() ) ) { ?>
		<p><?php echo esc_html( $r['summary'] ); ?></p>
	<?php } ?>
	<?php if ( $r['steps'] ) { ?>
	<details class="dm-reel">
		<summary><span>Visual contents<em>Follow the recipe step by step</em></span><b><?php echo count( $r['steps'] ); ?> steps</b></summary>
		<nav aria-label="Recipe steps">
		<?php foreach ( $r['steps'] as $i=>$step ) { ?>
			<a href="#recipe-step-<?php echo $i + 1; ?>">
				<?php if ( $step['image'] ) { echo picture( $step['image'], 'medium_large' ); } else { ?>
					<svg class="dm-pot" viewBox="0 0 120 100" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
						<path d="M22 51h76l-6 29q-2 9-11 9H39q-9 0-11-9ZM21 51H9q0 12 14 12m76-12h12q0 12-14 12M20 43q40-22 80 0ZM52 33q8-16 16 0M38 25C27 14 46 13 36 5m45 20C70 14 89 13 79 5M34 60l3 15"/>
					</svg>
				<?php } ?>
				<span><?php printf( '%02d', $i + 1 ); ?><br><?php echo esc_html( $step['name'] ); ?></span>
			</a>
		<?php } ?>
		</nav>
	</details>
	<?php } ?>
	<div class="dm-method">
	<p class="dm-course"><?php echo esc_html( implode( ' · ', array_filter( [ $r['course'], $r['cuisine'] ] ) ) ); ?></p>
	<div class="dm-recipe-toolbar" data-recipe-toolbar hidden></div>
	<dl>
	<?php foreach ( [ 'prep'=>'Prep', 'cook'=>'Cook', 'total'=>'Total', 'servings'=>'Servings' ] as $key=>$label ) {
		if ( ! isset( $r[ $key ] ) || '' === $r[ $key ] ) { continue; } ?>
		<div><dt><?php echo esc_html( $label ); ?></dt><dd><?php echo esc_html( $r[ $key ] . ( 'servings' === $key ? '' : ' min' ) ); ?></dd></div>
	<?php } ?>
	</dl>
	<?php if ( $r['equipment'] ) { ?>
	<h2>Equipment</h2>
	<p data-recipe-note="Equipment"><?php echo nl2br( esc_html( $r['equipment'] ) ); ?></p>
	<?php } ?>
	<?php if ( $r['ingredients'] ) { ?>
	<h2 id="recipe-ingredients">Ingredients</h2>
	<ul data-recipe-ingredients><?php foreach ( $r['ingredients'] as $i => $line ) { ?>
		<li><label><input type="checkbox" data-ing-idx="<?php echo absint( $i ); ?>"><span><?php echo esc_html( $line ); ?></span></label></li>
	<?php } ?></ul>
	<?php } ?>
	<?php if ( $r['steps'] ) { ?><h2 id="recipe-method">Method</h2><?php } ?>
	<?php foreach ( $r['steps'] as $i=>$step ) { ?>
		<section id="recipe-step-<?php echo $i + 1; ?>" data-step-idx="<?php echo absint( $i ); ?>">
			<h3><?php echo esc_html( sprintf( '%02d · %s', $i + 1, $step['name'] ) ); ?></h3>
			<?php if ( $step['image'] ) { ?>
				<div class="dm-step-photo"><?php echo picture( $step['image'], 'large' ); pinterest_pin( $step['image'], $step['name'] ); ?></div>
			<?php } ?>
			<p><?php echo esc_html( $step['text'] ); ?></p>
			<div class="dm-step-actions" data-step-actions="<?php echo absint( $i ); ?>"></div>
		</section>
	<?php } ?>
	<?php foreach ( [ 'swaps'=>'Ingredient substitutions', 'storage'=>'Storage and reheating', 'nutrition'=>'Nutrition per serving' ] as $key=>$label ) {
		if ( '' === $r[ $key ] ) { continue; }
		?>
		<h2><?php echo esc_html( $label ); ?></h2>
		<p data-recipe-note="<?php echo esc_attr( $label ); ?>"><?php echo nl2br( esc_html( $r[ $key ] ) ); ?></p>
	<?php } ?>
	</div></section>
	<?php
	return ob_get_clean();
}
