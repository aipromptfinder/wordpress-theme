<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

add_action( 'init', function () {
	wp_register_script(
		'daymark-studios-editor',
		get_theme_file_uri( 'assets/js/studios-editor.js' ),
		[ 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-components', 'wp-data', 'wp-core-data' ],
		'2.0.0',
		true
	);

	register_block_type( 'daymark/room-plan', [
		'api_version'           => 3,
		'editor_script_handles' => [ 'daymark-studios-editor' ],
		'supports'              => [ 'html' => false, 'multiple' => false ],
		'attributes'            => [
			'title'    => [ 'type' => 'string', 'default' => 'Room Refresh Planner' ],
			'budget'   => [ 'type' => 'number', 'default' => 150 ],
			'swatches' => [ 'type' => 'string', 'default' => '' ],
			'items'    => [ 'type' => 'string', 'default' => '' ],
			'tasks'    => [ 'type' => 'string', 'default' => '' ],
		],
		'render_callback'       => __NAMESPACE__ . '\\render_room_plan',
	] );

	register_block_type( 'daymark/prompt-studio', [
		'api_version'           => 3,
		'editor_script_handles' => [ 'daymark-studios-editor' ],
		'supports'              => [ 'html' => false, 'multiple' => false ],
		'attributes'            => [
			'title'        => [ 'type' => 'string', 'default' => 'Prompt Direction Studio' ],
			'basePrompt'   => [ 'type' => 'string', 'default' => '' ],
			'imageId'      => [ 'type' => 'number', 'default' => 0 ],
			'looks'        => [ 'type' => 'string', 'default' => '' ],
			'defaultModel' => [ 'type' => 'string', 'default' => 'universal' ],
		],
		'render_callback'       => __NAMESPACE__ . '\\render_prompt_studio',
	] );

	register_block_type( 'daymark/coloring-studio', [
		'api_version'           => 3,
		'editor_script_handles' => [ 'daymark-studios-editor' ],
		'supports'              => [ 'html' => false, 'multiple' => false ],
		'attributes'            => [
			'title'     => [ 'type' => 'string', 'default' => 'Interactive Coloring Studio' ],
			'imageId'   => [ 'type' => 'number', 'default' => 0 ],
			'paperSize' => [ 'type' => 'string', 'default' => 'US Letter · Portrait' ],
		],
		'render_callback'       => __NAMESPACE__ . '\\render_coloring_studio',
	] );

	register_block_type( 'daymark/field-note', [
		'api_version'           => 3,
		'editor_script_handles' => [ 'daymark-studios-editor' ],
		'supports'              => [ 'html' => false, 'multiple' => true ],
		'attributes'            => [
			'headline' => [ 'type' => 'string', 'default' => 'Field note' ],
			'body'     => [ 'type' => 'string', 'default' => '' ],
			'tip'      => [ 'type' => 'string', 'default' => '' ],
			'specs'    => [ 'type' => 'string', 'default' => '' ],
			'symptoms' => [ 'type' => 'string', 'default' => '' ],
		],
		'render_callback'       => __NAMESPACE__ . '\\render_field_note',
	] );
} );

function parse_pipe_lines( $raw, $expected_cols = 2 ) {
	$out = [];
	if ( ! is_string( $raw ) || '' === trim( $raw ) ) { return $out; }
	foreach ( preg_split( '/\R/', $raw ) as $line ) {
		$line = trim( $line );
		if ( '' === $line ) { continue; }
		$parts = array_map( 'trim', explode( '|', $line ) );
		while ( count( $parts ) < $expected_cols ) { $parts[] = ''; }
		$out[] = array_slice( $parts, 0, $expected_cols );
	}
	return $out;
}

function parse_plain_lines( $raw ) {
	$out = [];
	if ( ! is_string( $raw ) || '' === trim( $raw ) ) { return $out; }
	foreach ( preg_split( '/\R/', $raw ) as $line ) {
		$line = sanitize_text_field( $line );
		if ( '' !== $line ) { $out[] = $line; }
	}
	return $out;
}

function safe_hex( $raw, $fallback = '#96482A' ) {
	$hex = sanitize_hex_color( trim( (string) $raw ) );
	return $hex ?: $fallback;
}

function render_room_plan( $attrs ) {
	$post_id = get_the_ID() ?: get_queried_object_id();
	$title   = sanitize_text_field( (string) ( $attrs['title'] ?? 'Room Refresh Planner' ) ) ?: 'Room Refresh Planner';
	$budget  = max( 10, min( 99999, (float) ( $attrs['budget'] ?? 150 ) ) );

	$swatches = [];
	foreach ( parse_pipe_lines( $attrs['swatches'] ?? '', 3 ) as [ $hex, $name, $role ] ) {
		$swatches[] = [
			'hex'  => strtoupper( safe_hex( $hex ) ),
			'name' => sanitize_text_field( $name ) ?: 'Tone',
			'role' => sanitize_text_field( $role ) ?: 'Accent',
		];
	}
	$items = [];
	foreach ( parse_pipe_lines( $attrs['items'] ?? '', 2 ) as [ $name, $price ] ) {
		$name = sanitize_text_field( $name );
		if ( '' === $name ) { continue; }
		$items[] = [
			'name'  => $name,
			'price' => round( max( 0, min( 99999, (float) preg_replace( '/[^0-9.]/', '', $price ) ) ), 2 ),
		];
	}
	$tasks = parse_plain_lines( $attrs['tasks'] ?? '' );

	$payload = [
		'postId'   => absint( $post_id ),
		'title'    => $title,
		'budget'   => $budget,
		'swatches' => $swatches,
		'items'    => $items,
		'tasks'    => $tasks,
	];

	ob_start();
	?>
	<section id="daymark-studio" class="dm-studio dm-room-studio" data-post="<?php echo absint( $post_id ); ?>" data-room="<?php echo esc_attr( wp_json_encode( $payload ) ); ?>" aria-label="<?php echo esc_attr( $title ); ?>">
		<div class="dm-studio-head">
			<div>
				<span class="dm-studio-kicker">Interactive room plan</span>
				<h2><?php echo esc_html( $title ); ?></h2>
			</div>
			<div class="dm-studio-meta">Target budget: <strong>$<?php echo esc_html( number_format_i18n( $budget, 0 ) ); ?></strong></div>
		</div>
		<?php if ( $swatches ) { ?>
		<div class="dm-room-swatches-fallback">
			<?php foreach ( $swatches as $sw ) { ?>
			<div class="dm-swatch-card">
				<span class="dm-swatch-chip" style="background:<?php echo esc_attr( $sw['hex'] ); ?>"></span>
				<strong><?php echo esc_html( $sw['name'] ); ?></strong>
				<small><?php echo esc_html( $sw['role'] . ' · ' . $sw['hex'] ); ?></small>
			</div>
			<?php } ?>
		</div>
		<?php } ?>
		<?php if ( $items ) { ?>
		<div class="dm-room-block">
			<h3>Shopping list</h3>
			<ul class="dm-room-list-fallback">
				<?php foreach ( $items as $item ) { ?>
				<li><span><?php echo esc_html( $item['name'] ); ?></span><b>$<?php echo esc_html( number_format_i18n( $item['price'], 2 ) ); ?></b></li>
				<?php } ?>
			</ul>
		</div>
		<?php } ?>
		<?php if ( $tasks ) { ?>
		<div class="dm-room-block">
			<h3>Styling checklist</h3>
			<ul class="dm-room-tasks-fallback">
				<?php foreach ( $tasks as $task ) { ?>
				<li><label><input type="checkbox"><span><?php echo esc_html( $task ); ?></span></label></li>
				<?php } ?>
			</ul>
		</div>
		<?php } ?>
	</section>
	<?php
	return ob_get_clean();
}

function render_prompt_studio( $attrs ) {
	$post_id = get_the_ID() ?: get_queried_object_id();
	$title   = sanitize_text_field( (string) ( $attrs['title'] ?? 'Prompt Direction Studio' ) ) ?: 'Prompt Direction Studio';
	$base    = sanitize_textarea_field( (string) ( $attrs['basePrompt'] ?? '' ) );
	$img_id  = absint( $attrs['imageId'] ?? 0 ) ?: (int) get_post_thumbnail_id( $post_id );
	$img_url = $img_id && wp_attachment_is_image( $img_id ) ? (string) wp_get_attachment_image_url( $img_id, 'large' ) : '';
	$model   = sanitize_key( (string) ( $attrs['defaultModel'] ?? 'universal' ) );
	if ( ! in_array( $model, [ 'universal', 'midjourney', 'flux' ], true ) ) { $model = 'universal'; }

	$looks = [];
	foreach ( parse_pipe_lines( $attrs['looks'] ?? '', 4 ) as [ $name, $direction, $colors, $att ] ) {
		$name = sanitize_text_field( $name );
		if ( '' === $name ) { continue; }
		$att_id = absint( $att );
		$look_url = $att_id && wp_attachment_is_image( $att_id ) ? (string) wp_get_attachment_image_url( $att_id, 'large' ) : '';
		$clean_colors = [];
		foreach ( preg_split( '/[\s,]+/', trim( $colors ), -1, PREG_SPLIT_NO_EMPTY ) as $c ) {
			$c = ltrim( $c, '#' );
			if ( preg_match( '/^[0-9a-fA-F]{6}$/', $c ) ) { $clean_colors[] = '#' . strtoupper( $c ); }
		}
		$looks[] = [
			'name'      => $name,
			'direction' => sanitize_textarea_field( $direction ),
			'colors'    => array_slice( $clean_colors, 0, 3 ),
			'image'     => $look_url,
		];
	}

	$payload = [
		'postId'       => absint( $post_id ),
		'title'        => $title,
		'basePrompt'   => $base,
		'image'        => $img_url,
		'looks'        => $looks,
		'defaultModel' => $model,
	];

	ob_start();
	?>
	<section id="daymark-studio" class="dm-studio dm-prompt-studio" data-post="<?php echo absint( $post_id ); ?>" data-prompt="<?php echo esc_attr( wp_json_encode( $payload ) ); ?>" aria-label="<?php echo esc_attr( $title ); ?>">
		<div class="dm-studio-head">
			<div>
				<span class="dm-studio-kicker">Interactive prompt studio</span>
				<h2><?php echo esc_html( $title ); ?></h2>
			</div>
		</div>
		<?php if ( $img_url ) { ?>
		<figure class="dm-ps-fallback-img"><img src="<?php echo esc_url( $img_url ); ?>" alt="<?php echo esc_attr( $title ); ?>" loading="lazy" decoding="async"></figure>
		<?php } ?>
		<div class="dm-ps-fallback-box">
			<p><?php echo esc_html( $base ); ?></p>
		</div>
		<?php if ( $looks ) { ?>
		<ul class="dm-ps-fallback-looks">
			<?php foreach ( $looks as $look ) { ?>
			<li><strong><?php echo esc_html( $look['name'] ); ?>:</strong> <?php echo esc_html( $look['direction'] ); ?></li>
			<?php } ?>
		</ul>
		<?php } ?>
	</section>
	<?php
	return ob_get_clean();
}

function render_coloring_studio( $attrs ) {
	$post_id = get_the_ID() ?: get_queried_object_id();
	$title   = sanitize_text_field( (string) ( $attrs['title'] ?? 'Interactive Coloring Studio' ) ) ?: 'Interactive Coloring Studio';
	$paper   = sanitize_text_field( (string) ( $attrs['paperSize'] ?? 'US Letter · Portrait' ) ) ?: 'US Letter · Portrait';
	$img_id  = absint( $attrs['imageId'] ?? 0 ) ?: (int) get_post_thumbnail_id( $post_id );
	$img_url = $img_id && wp_attachment_is_image( $img_id ) ? (string) wp_get_attachment_image_url( $img_id, 'full' ) : '';

	$payload = [
		'postId'    => absint( $post_id ),
		'title'     => $title,
		'paperSize' => $paper,
		'image'     => $img_url,
	];

	ob_start();
	?>
	<section id="daymark-studio" class="dm-studio dm-paint-studio" data-post="<?php echo absint( $post_id ); ?>" data-paint="<?php echo esc_attr( wp_json_encode( $payload ) ); ?>" aria-label="<?php echo esc_attr( $title ); ?>">
		<div class="dm-studio-head">
			<div>
				<span class="dm-studio-kicker">Interactive coloring studio</span>
				<h2><?php echo esc_html( $title ); ?></h2>
			</div>
			<div class="dm-studio-meta"><?php echo esc_html( $paper ); ?></div>
		</div>
		<?php if ( $img_url ) { ?>
		<div class="dm-paint-fallback">
			<img src="<?php echo esc_url( $img_url ); ?>" alt="<?php echo esc_attr( $title ); ?>" loading="lazy" decoding="async">
			<p><a class="dm-btn" href="<?php echo esc_url( $img_url ); ?>" download>Download blank printable</a></p>
		</div>
		<?php } else { ?>
		<p>Select a line-art image in the block editor to activate the interactive coloring canvas.</p>
		<?php } ?>
	</section>
	<?php
	return ob_get_clean();
}

function render_field_note( $attrs ) {
	$post_id  = get_the_ID() ?: get_queried_object_id();
	$headline = sanitize_text_field( (string) ( $attrs['headline'] ?? 'Field note' ) ) ?: 'Field note';
	$body     = sanitize_textarea_field( (string) ( $attrs['body'] ?? '' ) );
	$tip      = sanitize_textarea_field( (string) ( $attrs['tip'] ?? '' ) );
	$specs    = array_values( array_filter( parse_pipe_lines( $attrs['specs'] ?? '', 3 ), static fn( $r ) => '' !== $r[0] ) );
	$symptoms = array_values( array_filter( parse_pipe_lines( $attrs['symptoms'] ?? '', 2 ), static fn( $r ) => '' !== $r[0] && '' !== $r[1] ) );

	static $seq = 0;
	++$seq;
	$tip_id = 'fn-tip-' . $seq;

	ob_start();
	?>
	<section id="field-note<?php echo $seq > 1 ? '-' . absint( $seq ) : ''; ?>" class="dm-field-note" data-post="<?php echo absint( $post_id ); ?>" aria-label="<?php echo esc_attr( $headline ); ?>">
		<div class="dm-note-top"><span>Field note</span><b>Verified tips</b></div>
		<h2><?php echo esc_html( $headline ); ?></h2>
		<?php if ( $body ) { ?><p><?php echo esc_html( $body ); ?></p><?php } ?>
		<?php if ( $tip ) { ?>
		<div class="dm-pro-tip">
			<div><span>Make it easier</span><p><?php echo esc_html( $tip ); ?></p></div>
			<button type="button" class="dm-clip-btn" data-clip-id="<?php echo esc_attr( $tip_id ); ?>" data-clip-label="<?php echo esc_attr( $headline ); ?>" data-clip-text="<?php echo esc_attr( $tip ); ?>" aria-pressed="false">+ Clip</button>
		</div>
		<?php } ?>
		<?php if ( $specs ) { ?>
		<details class="dm-bench-ledger">
			<summary><span>Bench-test ledger</span><small><?php echo esc_html( count( $specs ) . ( 1 === count( $specs ) ? ' verified spec' : ' verified specs' ) ); ?></small></summary>
			<table>
				<thead><tr><th>Check</th><th>Target</th><th>Condition</th></tr></thead>
				<tbody>
				<?php foreach ( $specs as [ $check, $target, $cond ] ) { ?>
					<tr><td><?php echo esc_html( $check ); ?></td><td><b><?php echo esc_html( $target ); ?></b></td><td><?php echo esc_html( $cond ); ?></td></tr>
				<?php } ?>
				</tbody>
			</table>
		</details>
		<?php } ?>
		<?php if ( $symptoms ) { ?>
		<div class="dm-diag-box" data-symptoms="<?php echo esc_attr( wp_json_encode( $symptoms ) ); ?>">
			<span class="dm-diag-label">Troubleshoot a symptom</span>
			<div class="dm-diag-chips" role="group" aria-label="Symptom checks">
				<?php foreach ( $symptoms as $i => [ $label ] ) { ?>
				<button type="button" class="dm-diag-chip" data-diag-idx="<?php echo absint( $i ); ?>" aria-pressed="false"><?php echo esc_html( $label ); ?></button>
				<?php } ?>
			</div>
			<div class="dm-diag-answer" aria-live="polite" hidden></div>
		</div>
		<?php } ?>
	</section>
	<?php
	return ob_get_clean();
}

function find_daymark_block( $post_id, $block_name ) {
	$raw = (string) get_post_field( 'post_content', $post_id, 'raw' );
	if ( ! has_block( $block_name, $raw ) ) { return null; }
	foreach ( parse_blocks( $raw ) as $block ) {
		if ( ( $block['blockName'] ?? '' ) === $block_name ) { return $block; }
	}
	return null;
}

function current_studio_meta( $post_id = 0 ) {
	$post_id = $post_id ?: ( story() ? get_queried_object_id() : 0 );
	if ( ! $post_id ) { return null; }
	static $cache = [];
	if ( array_key_exists( $post_id, $cache ) ) { return $cache[ $post_id ]; }

	$recipe = function_exists( __NAMESPACE__ . '\\current_recipe' ) ? current_recipe() : null;
	if ( $recipe ) {
		$total = isset( $recipe['total'] ) ? $recipe['total'] . ' min' : ( isset( $recipe['cook'] ) ? $recipe['cook'] . ' min' : 'Tested' );
		$serv  = $recipe['servings'] ? 'Serves ' . $recipe['servings'] : 'Scalable';
		return $cache[ $post_id ] = [
			'type'      => 'recipe',
			'badge'     => $total . ' · ' . $serv,
			'cta'       => 'Get the recipe',
			'target'    => '#recipe',
			'print_url' => '',
			'facts'     => [ [ 'Makes', $serv ], [ 'Total time', $total ] ],
		];
	}

	$room = find_daymark_block( $post_id, 'daymark/room-plan' );
	if ( $room ) {
		$budget = max( 10, (int) ( $room['attrs']['budget'] ?? 150 ) );
		$items  = count( parse_pipe_lines( $room['attrs']['items'] ?? '', 2 ) );
		return $cache[ $post_id ] = [
			'type'      => 'room',
			'badge'     => 'Room plan · $' . $budget . ' budget',
			'cta'       => 'Make my room plan',
			'target'    => '#daymark-studio',
			'print_url' => '',
			'facts'     => [ [ 'Plan budget', '$' . $budget . ' target' ], [ 'Format', $items ? $items . ( 1 === $items ? ' shoppable item' : ' shoppable items' ) : 'Editable planner' ] ],
		];
	}

	$prompt = find_daymark_block( $post_id, 'daymark/prompt-studio' );
	if ( $prompt ) {
		$looks = count( parse_pipe_lines( $prompt['attrs']['looks'] ?? '', 4 ) );
		$look_n = max( 1, $looks );
		return $cache[ $post_id ] = [
			'type'      => 'prompt',
			'badge'     => 'Prompt studio · ' . $look_n . ( 1 === $look_n ? ' look' : ' looks' ),
			'cta'       => 'Try this prompt',
			'target'    => '#daymark-studio',
			'print_url' => '',
			'facts'     => [ [ 'Works with', 'Midjourney · Flux · ChatGPT' ], [ 'Studio options', ( $looks ? $looks . ( 1 === $looks ? ' look' : ' looks' ) : 'Custom looks' ) . ' · 4 ratios' ] ],
		];
	}

	$paint = find_daymark_block( $post_id, 'daymark/coloring-studio' );
	if ( $paint ) {
		$paper  = sanitize_text_field( (string) ( $paint['attrs']['paperSize'] ?? 'US Letter · Portrait' ) ) ?: 'US Letter · Portrait';
		$img_id = absint( $paint['attrs']['imageId'] ?? 0 ) ?: (int) get_post_thumbnail_id( $post_id );
		$url    = $img_id && wp_attachment_is_image( $img_id ) ? (string) wp_get_attachment_image_url( $img_id, 'full' ) : '';
		return $cache[ $post_id ] = [
			'type'      => 'coloring',
			'badge'     => 'Free printable · Interactive',
			'cta'       => 'Color this page',
			'target'    => '#daymark-studio',
			'print_url' => $url,
			'facts'     => [ [ 'Print size', $paper ], [ 'Tools', 'Color online · Print blank' ] ],
		];
	}

	return $cache[ $post_id ] = null;
}

function studio_schema( $data, $id ) {
	if ( 'Recipe' === ( $data['@type'] ?? '' ) ) { return $data; }
	$room = find_daymark_block( $id, 'daymark/room-plan' );
	if ( $room ) {
		$tasks = parse_plain_lines( $room['attrs']['tasks'] ?? '' );
		if ( $tasks ) {
			$steps = [];
			foreach ( $tasks as $i => $text ) {
				$steps[] = [ '@type' => 'HowToStep', 'position' => $i + 1, 'text' => $text ];
			}
			return [
				'@type'       => 'HowTo',
				'name'        => $data['headline'] ?? get_the_title( $id ),
				'description' => wp_strip_all_tags( get_the_excerpt( $id ) ),
				'author'      => $data['author'] ?? [],
				'step'        => $steps,
			];
		}
	}
	$paint = find_daymark_block( $id, 'daymark/coloring-studio' );
	if ( $paint ) {
		return [
			'@type'       => 'HowTo',
			'name'        => $data['headline'] ?? get_the_title( $id ),
			'description' => wp_strip_all_tags( get_the_excerpt( $id ) ),
			'author'      => $data['author'] ?? [],
			'step'        => [
				[ '@type' => 'HowToStep', 'position' => 1, 'text' => 'Preview palette ideas directly on the interactive coloring canvas.' ],
				[ '@type' => 'HowToStep', 'position' => 2, 'text' => 'Print the blank outline or download your colored PNG at high resolution.' ],
			],
		];
	}
	return $data;
}

add_action( 'wp_enqueue_scripts', function () {
	if ( ! story() || ! on( 'studios' ) ) { return; }
	$id = get_queried_object_id();
	$has_room   = has_block( 'daymark/room-plan', $id );
	$has_prompt = has_block( 'daymark/prompt-studio', $id );
	$has_paint  = has_block( 'daymark/coloring-studio', $id );
	$has_note   = has_block( 'daymark/field-note', $id );
	$has_recipe = has_block( 'daymark/recipe', $id );

	if ( $has_room || $has_prompt || $has_paint || $has_note || $has_recipe ) {
		wp_enqueue_style( 'daymark-studios', get_theme_file_uri( 'assets/css/studios.css' ), [ 'daymark' ], '2.0.0' );
		wp_enqueue_script( 'daymark-studios-core', get_theme_file_uri( 'assets/js/studios-core.js' ), [], '2.0.0', [ 'strategy' => 'defer', 'in_footer' => true ] );
	}
	if ( $has_recipe ) {
		wp_enqueue_script( 'daymark-recipe-studio', get_theme_file_uri( 'assets/js/recipe-studio.js' ), [ 'daymark-studios-core' ], '2.0.0', [ 'strategy' => 'defer', 'in_footer' => true ] );
	}
	if ( $has_room ) {
		wp_enqueue_style( 'daymark-room-studio', get_theme_file_uri( 'assets/css/room-studio.css' ), [ 'daymark-studios' ], '2.0.0' );
		wp_enqueue_script( 'daymark-room-studio', get_theme_file_uri( 'assets/js/room-studio.js' ), [ 'daymark-studios-core' ], '2.0.0', [ 'strategy' => 'defer', 'in_footer' => true ] );
	}
	if ( $has_prompt ) {
		wp_enqueue_style( 'daymark-prompt-studio', get_theme_file_uri( 'assets/css/prompt-studio.css' ), [ 'daymark-studios' ], '2.0.0' );
		wp_enqueue_script( 'daymark-prompt-studio', get_theme_file_uri( 'assets/js/prompt-studio.js' ), [ 'daymark-studios-core' ], '2.0.0', [ 'strategy' => 'defer', 'in_footer' => true ] );
	}
	if ( $has_paint ) {
		wp_enqueue_style( 'daymark-paint-studio', get_theme_file_uri( 'assets/css/paint-studio.css' ), [ 'daymark-studios' ], '2.0.0' );
		wp_enqueue_script( 'daymark-paint-studio', get_theme_file_uri( 'assets/js/paint-studio.js' ), [ 'daymark-studios-core' ], '2.0.0', [ 'strategy' => 'defer', 'in_footer' => true ] );
	}
}, 1006 );

add_action( 'daymark_footer_after', function () {
	if ( ! story() ) { return; }
	?>
	<div id="dm-live-dock" class="dm-live-dock" hidden aria-label="Active cooking timers"></div>
	<div id="dm-toast" class="dm-toast" role="status" aria-live="polite"></div>
	<dialog id="dm-modal" class="dm-modal" aria-labelledby="dm-modal-title">
		<div class="dm-modal-head">
			<h2 id="dm-modal-title"></h2>
			<button type="button" class="dm-modal-close" aria-label="Close dialog">×</button>
		</div>
		<div id="dm-modal-body"></div>
	</dialog>
	<?php
}, 50 );
