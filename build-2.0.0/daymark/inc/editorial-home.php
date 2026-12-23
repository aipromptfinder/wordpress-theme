<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

function editorial_home() {
	return on( 'homepage' ) && ( is_home() || is_front_page() );
}

function home_labels() {
	$labels = [
		'general'  => [ 'Read the story', 'Related inspiration', 'All guides' ],
		'bedroom'  => [ 'See the room', 'Bedroom inspiration', 'All room ideas' ],
		'recipe'   => [ 'Get the recipe', 'Recipes to try', 'All recipes' ],
		'prompts'  => [ 'Try the prompt', 'Image prompts', 'All prompts' ],
		'coloring' => [ 'Get the printable', 'Coloring pages', 'All coloring pages' ],
	];
	return $labels[ get_theme_mod( 'dm_home_topic', 'general' ) ] ?? $labels['general'];
}

function home_proof_copy() {
	$copy = [
		'general' => [
			'kicker'   => 'Why readers bookmark us',
			'heading'  => 'Made to be used, not just read.',
			'promises' => [
				[ 'Photo-first clarity', 'Every guide leads with the outcome you came for, followed by crisp steps you can scan in seconds.' ],
				[ 'Built-in reader tools', 'Scale recipes, check budgets, copy prompts or print pages straight inside the article without extra apps.' ],
				[ 'Zero clutter, fast loads', 'No intrusive popups blocking the steps, reserved ad spacing and lightweight pages tuned for mobile.' ],
			],
		],
		'bedroom' => [
			'kicker'   => 'Home Bedroom Refresh',
			'heading'  => 'Made to be used, not just read.',
			'promises' => [
				[ 'Real daylight swatches', 'Test colors under morning, golden hour and lamp warmth with live LRV and undertone readings.' ],
				[ 'Budgeted shopping plans', 'Mark items you already own, add your own finds and track total spend before you buy.' ],
				[ 'One-page takeaway', 'Clip notes and print a single styling sheet ready for the weekend.' ],
			],
		],
		'recipe' => [
			'kicker'   => 'Spoon & Skillet',
			'heading'  => 'Built for the counter, not just the feed.',
			'promises' => [
				[ 'Instant scaling & metric', 'Switch between US and metric or double a batch with crisp cooking fractions.' ],
				[ 'Step timers & Stove HUD', 'Start countdown timers straight from the method and keep them pinned while you cook.' ],
				[ 'Hands-free Cook Mode', 'Open one step at a time with matched ingredients and optional screen wake lock.' ],
			],
		],
		'prompts' => [
			'kicker'   => 'Prompt Atelier',
			'heading'  => 'Editable scenes with zero guesswork.',
			'promises' => [
				[ 'Visual before/after wipe', 'Compare the original scene against lighting and material variations before copying.' ],
				[ 'Model-ready syntax', 'Switch cleanly between Universal, Midjourney flags and Flux natural framing.' ],
				[ 'Variant tray', 'Save up to six favorite prompt combinations locally right inside the guide.' ],
			],
		],
		'coloring' => [
			'kicker'   => 'Coloring Club',
			'heading'  => 'Screen-free printables plus live color play.',
			'promises' => [
				[ 'Tap-to-fill studio', 'Preview palettes right on the line art with undo, harmony presets and progress tracking.' ],
				[ 'Crisp US Letter prints', 'Print blank outlines for crayons or save a high-res colored PNG with one tap.' ],
				[ 'No email walls', 'Every featured page opens cleanly for quick afternoon activities.' ],
			],
		],
	];
	return $copy[ get_theme_mod( 'dm_home_topic', 'general' ) ] ?? $copy['general'];
}

function navigator_config() {
	$configs = [
		'general' => [
			'heading'   => 'Find the right guide fast',
			'intro'     => 'Answer two quick questions and we will point you straight to the best guide in our library.',
			'questions' => [
				[ 'label' => 'How much time do you have?', 'options' => [ '5 minutes', 'An afternoon', 'Deep dive' ] ],
				[ 'label' => 'What do you want right now?', 'options' => [ 'Quick win', 'Step-by-step plan', 'Fresh inspiration', 'Save for later' ] ],
			],
			'reasons' => [
				'A fast, focused read you can finish right away with actionable highlights inside.',
				'A structured walkthrough designed so you can start immediately without guesswork.',
				'A visual pick chosen to spark ideas you can adapt to your own project.',
				'One of our highest-utility guides—worth bookmarking in your Saved list.',
			],
		],
		'bedroom' => [
			'heading'   => 'Find the right room upgrade',
			'intro'     => 'Answer two quick questions and we will point you to one guide—plus the planner built into it.',
			'questions' => [
				[ 'label' => 'Where are you starting from?', 'options' => [ 'Renting a room', 'I own my place', 'A tiny or odd space' ] ],
				[ 'label' => 'What do you want to fix first?', 'options' => [ 'The whole room', 'The bed', 'The light', 'One cluttered surface' ] ],
			],
			'reasons' => [
				'Start with a renter-friendly refresh, sample budget and daylight-checked palette you can copy.',
				'Make the bed the focal point with simple layered textures and balanced contrast.',
				'Upgrade bedside glow first—lower light and warm bulbs transform the whole room.',
				'Reset one key surface in five minutes: clear it, group essentials and leave breathing room.',
			],
		],
		'recipe' => [
			'heading'   => 'Decide what to cook next',
			'intro'     => 'Tell us who is at the table and what kind of plate you want. Every match includes scaling and Cook Mode.',
			'questions' => [
				[ 'label' => 'Who is at the table?', 'options' => [ 'Cooking for two', 'A small crowd', 'Cooking with kids' ] ],
				[ 'label' => 'What do you need?', 'options' => [ 'Dinner tonight', 'A slow breakfast', 'Something fresh', 'A sweet treat' ] ],
			],
			'reasons' => [
				'A bright weeknight favorite with interactive scaling, ingredient checks and step timers.',
				'A cozy plate worth taking slowly—prep ahead with clean unit conversions.',
				'Fresh, low-fuss flavors ready straight from the board with minimal stove time.',
				'A dependable crowd-pleaser built for simple batching and easy cleanup.',
			],
		],
		'prompts' => [
			'heading'   => 'Choose your next prompt',
			'intro'     => 'Pick the scene and mood you are after. Open the matched guide to test directions and copy model syntax.',
			'questions' => [
				[ 'label' => 'What are you making?', 'options' => [ 'A fantasy scene', 'A close-up or macro', 'A photo-style scene' ] ],
				[ 'label' => 'Which direction sounds right?', 'options' => [ 'Warm and dreamy', 'Moody light', 'Graphic and layered', 'Surprise me' ] ],
			],
			'reasons' => [
				'Open this prompt in the studio to compare warm daylight against alternate framing ratios.',
				'Built for moody contrast and crisp rim light—switch syntax for Midjourney or Flux in one click.',
				'Layered textures and balanced composition ready to copy and save as custom variants.',
				'A versatile prompt pick you can remix with custom lighting, materials and aspect ratios.',
			],
		],
		'coloring' => [
			'heading'   => 'Pick a page for right now',
			'intro'     => 'Choose who is coloring and how much time you have. Color live on screen or print a crisp US Letter sheet.',
			'questions' => [
				[ 'label' => 'Who is coloring?', 'options' => [ 'A young artist (3–6)', 'An older kid (7–10)', 'A grown-up minute' ] ],
				[ 'label' => 'How much time do you have?', 'options' => [ 'Five minutes', 'Fifteen minutes', 'A long afternoon', 'Print a blank sheet' ] ],
			],
			'reasons' => [
				'Bold outlines and friendly shapes made for quick wins with crayons or markers.',
				'A charming scene with balanced detail to test harmony presets right on the page.',
				'Open the coloring studio for a calm screen-free print or relaxed digital fill.',
				'Ready for crisp US Letter printing—tap once to print blank outlines straight away.',
			],
		],
	];
	return $configs[ get_theme_mod( 'dm_home_topic', 'general' ) ] ?? $configs['general'];
}

add_action( 'customize_register', function ( $wp ) {
	$choices = [ 'general'=>'Editorial', 'bedroom'=>'Bedroom decor', 'recipe'=>'Recipes', 'prompts'=>'AI image prompts', 'coloring'=>'Coloring pages' ];
	$wp->add_setting( 'dm_home_topic', [
		'default'=>'general',
		'sanitize_callback'=>static function ( $value ) use ( $choices ) {
			return isset( $choices[ $value ] ) ? $value : 'general';
		},
	] );
	$wp->add_control( 'dm_home_topic', [ 'section'=>'title_tagline', 'label'=>'Homepage topic', 'type'=>'select', 'choices'=>$choices ] );
} );
add_filter( 'body_class', function ( $classes ) {
	if ( editorial_home() || visual_reading() || story() ) {
		$classes[] = 'dm-topic-' . sanitize_html_class( get_theme_mod( 'dm_home_topic', 'general' ) );
	}
	return $classes;
} );

add_action( 'wp_enqueue_scripts', function () {
	if ( ! editorial_home() ) { return; }
	wp_enqueue_style( 'daymark-home', get_theme_file_uri( 'assets/css/home.css' ), [ 'daymark' ], '2.0.0' );
	wp_enqueue_script( 'daymark-home', get_theme_file_uri( 'assets/js/home.js' ), [], '2.0.0', [ 'strategy'=>'defer', 'in_footer'=>true ] );
}, 1001 );

function home_heart() {
	return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 21C9 18 2 13 2 7.8A5.3 5.3 0 0 1 12 5a5.3 5.3 0 0 1 10 2.8C22 13 15 18 12 21Z"/></svg>';
}

function home_collection() {
	?>
	<button type="button" class="dm-open" aria-label="Saved stories" aria-haspopup="dialog" aria-controls="dm-saved-dialog" hidden>
		<?php echo home_heart(); ?>
		<span class="dm-open-badge" hidden>0</span>
	</button>
	<dialog id="dm-saved-dialog" class="dm-list" aria-labelledby="dm-list-title">
		<div class="dm-list-head">
			<h2 id="dm-list-title">Saved guides</h2>
			<form method="dialog"><button aria-label="Close saved guides">×</button></form>
		</div>
		<p class="dm-list-empty">Tap the heart or Bookmark button on any guide to save it on this device.</p>
		<ul></ul>
	</dialog>
	<?php
}

function post_minutes( $post ) {
	$content = is_object( $post ) ? (string) $post->post_content : (string) get_post_field( 'post_content', $post );
	return max( 1, (int) ceil( count( preg_split( '/\s+/u', wp_strip_all_tags( $content ), -1, PREG_SPLIT_NO_EMPTY ) ) / 220 ) );
}

function post_cat_slugs( $post_id ) {
	$terms = get_the_category( $post_id );
	if ( ! $terms || is_wp_error( $terms ) ) { return []; }
	return array_values( array_filter( array_map( static fn( $t ) => sanitize_html_class( $t->slug ), $terms ) ) );
}

function home_lead_card( $post ) {
	$title = get_the_title( $post ) ?: __( 'Untitled', 'daymark' );
	$id = get_post_thumbnail_id( $post );
	$url = get_permalink( $post );
	$excerpt = wp_trim_words( get_the_excerpt( $post ), 22 );
	$labels = home_labels();
	$eyebrow = trim( (string) layout( 'featured_label' ) ) ?: 'Editor’s pick';
	?>
	<article class="dm-tile dmh-lead" data-story="<?php echo absint( $post->ID ); ?>" data-story-url="<?php echo esc_url( $url ); ?>" data-story-title="<?php echo esc_attr( $title ); ?>">
		<a class="dm-story" href="<?php echo esc_url( $url ); ?>">
			<div class="dmh-copy">
				<span class="dmh-label"><?php echo esc_html( $eyebrow ); ?></span>
				<h1><?php echo esc_html( $title ); ?></h1>
				<?php if ( $excerpt ) { ?><p><?php echo esc_html( $excerpt ); ?></p><?php } ?>
				<span class="dmh-action"><?php echo esc_html( $labels[0] ); ?> <span aria-hidden="true">→</span></span>
			</div>
			<span class="dmh-frame"><?php
			if ( $id ) {
				echo wp_get_attachment_image( $id, 'large', false, [
					'alt'=>'', 'loading'=>'eager', 'fetchpriority'=>'high', 'decoding'=>'sync',
					'sizes'=>'(max-width: 760px) 100vw, (max-width: 1260px) 52vw, 640px',
				] );
			} else { echo '<span class="dmh-fallback" aria-hidden="true">' . esc_html( get_bloginfo( 'name' ) ) . '</span>'; }
			?></span>
		</a>
		<button class="dm-save" type="button" aria-pressed="false" aria-label="<?php echo esc_attr( 'Save ' . $title ); ?>" hidden><?php echo home_heart(); ?></button>
	</article>
	<?php
}

function home_pick_card( $post ) {
	$title = get_the_title( $post ) ?: __( 'Untitled', 'daymark' );
	$id = get_post_thumbnail_id( $post );
	$url = get_permalink( $post );
	$cat_id = category( $post->ID );
	$cat_name = $cat_id ? get_cat_name( $cat_id ) : get_bloginfo( 'name' );
	?>
	<article class="dm-tile dmh-pick" data-story="<?php echo absint( $post->ID ); ?>" data-story-url="<?php echo esc_url( $url ); ?>" data-story-title="<?php echo esc_attr( $title ); ?>">
		<a class="dm-story" href="<?php echo esc_url( $url ); ?>">
			<span class="dmh-frame"><?php
			if ( $id ) {
				echo wp_get_attachment_image( $id, 'medium_large', false, [
					'alt'=>'', 'loading'=>'lazy', 'decoding'=>'async',
					'sizes'=>'(max-width: 760px) 48vw, 320px',
				] );
			} else { echo '<span class="dmh-fallback" aria-hidden="true">' . esc_html( get_bloginfo( 'name' ) ) . '</span>'; }
			?></span>
			<span class="dmh-label"><?php echo esc_html( $cat_name ); ?></span>
			<h2><?php echo esc_html( $title ); ?></h2>
		</a>
		<button class="dm-save" type="button" aria-pressed="false" aria-label="<?php echo esc_attr( 'Save ' . $title ); ?>" hidden><?php echo home_heart(); ?></button>
	</article>
	<?php
}

function home_grid_tile( $post ) {
	$title = get_the_title( $post ) ?: __( 'Untitled', 'daymark' );
	$id = get_post_thumbnail_id( $post );
	$url = get_permalink( $post );
	$cat_id = category( $post->ID );
	$cat_name = $cat_id ? get_cat_name( $cat_id ) : '';
	$slugs = implode( ' ', post_cat_slugs( $post->ID ) );
	?>
	<article class="dm-tile tile" data-story="<?php echo absint( $post->ID ); ?>" data-story-url="<?php echo esc_url( $url ); ?>" data-story-title="<?php echo esc_attr( $title ); ?>" data-cats="<?php echo esc_attr( $slugs ); ?>">
		<a class="dm-story" href="<?php echo esc_url( $url ); ?>">
			<span class="dmh-frame"><?php
			if ( $id ) {
				echo wp_get_attachment_image( $id, 'medium_large', false, [
					'alt'=>'', 'loading'=>'lazy', 'decoding'=>'async',
					'sizes'=>'(max-width: 760px) 48vw, 380px',
				] );
			} else { echo '<span class="dmh-fallback" aria-hidden="true">' . esc_html( get_bloginfo( 'name' ) ) . '</span>'; }
			?></span>
			<?php if ( $cat_name ) { ?><small><?php echo esc_html( $cat_name ); ?></small><?php } ?>
			<h3><?php echo esc_html( $title ); ?></h3>
		</a>
		<button class="dm-save" type="button" aria-pressed="false" aria-label="<?php echo esc_attr( 'Save ' . $title ); ?>" hidden><?php echo home_heart(); ?></button>
	</article>
	<?php
}

function render_navigator( $posts ) {
	if ( ! on( 'navigator' ) || count( $posts ) < 2 ) { return; }
	$cfg = navigator_config();
	$nav_posts = [];
	foreach ( array_slice( $posts, 0, 12 ) as $idx => $p ) {
		$cat_id = category( $p->ID );
		$nav_posts[] = [
			'id'       => (int) $p->ID,
			'num'      => sprintf( '%02d', $idx + 1 ),
			'title'    => get_the_title( $p ) ?: __( 'Untitled', 'daymark' ),
			'url'      => get_permalink( $p ),
			'category' => $cat_id ? get_cat_name( $cat_id ) : get_bloginfo( 'name' ),
			'minutes'  => post_minutes( $p ),
			'excerpt'  => wp_trim_words( get_the_excerpt( $p ), 20 ),
		];
	}
	$first = $nav_posts[0];
	$first_reason = $cfg['reasons'][0] ?? $first['excerpt'];
	$payload = [
		'posts'   => $nav_posts,
		'reasons' => $cfg['reasons'],
		'cols'    => count( $cfg['questions'][1]['options'] ),
	];
	?>
	<section id="navigator" class="dmh-nav" aria-labelledby="dmh-nav-title" data-nav-values="0-0" data-nav-posts="<?php echo esc_attr( wp_json_encode( $payload ) ); ?>">
		<div class="dmh-nav-head">
			<span class="dmh-kicker">Outcome navigator</span>
			<h2 id="dmh-nav-title"><?php echo esc_html( $cfg['heading'] ); ?></h2>
			<p><?php echo esc_html( $cfg['intro'] ); ?></p>
		</div>
		<div class="dmh-nav-grid">
			<div class="dmh-nav-questions">
				<?php foreach ( $cfg['questions'] as $qi => $group ) { ?>
				<div class="dmh-nav-q" role="group" aria-labelledby="dmh-nav-q-<?php echo absint( $qi ); ?>">
					<span class="dmh-nav-q-label" id="dmh-nav-q-<?php echo absint( $qi ); ?>"><?php echo esc_html( $group['label'] ); ?></span>
					<div class="dmh-nav-options">
						<?php foreach ( $group['options'] as $oi => $label ) { ?>
						<button type="button" data-nav-opt="<?php echo absint( $qi ) . '-' . absint( $oi ); ?>" aria-pressed="<?php echo 0 === $oi ? 'true' : 'false'; ?>"><?php echo esc_html( $label ); ?></button>
						<?php } ?>
					</div>
				</div>
				<?php } ?>
			</div>
			<article class="dmh-nav-result" aria-live="polite" aria-atomic="true">
				<span class="dmh-nav-tag">
					<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 3l2.2 6.1L20 11l-5.8 1.9L12 19l-2.2-6.1L4 11l5.8-1.9L12 3Z"/></svg>
					Your next guide
				</span>
				<small data-nav-cat><?php echo esc_html( $first['category'] . ' · Guide ' . $first['num'] ); ?></small>
				<h3 data-nav-title><?php echo esc_html( $first['title'] ); ?></h3>
				<p data-nav-reason><?php echo esc_html( $first_reason ); ?></p>
				<div class="dmh-nav-actions">
					<a class="dm-btn" data-nav-link href="<?php echo esc_url( $first['url'] ); ?>">Open this guide <span aria-hidden="true">→</span></a>
					<span class="dmh-nav-meta" data-nav-meta><?php echo esc_html( $first['minutes'] . ' min read' ); ?></span>
				</div>
			</article>
		</div>
	</section>
	<?php
}

function editorial_feed( $query ) {
	$all = array_values( (array) $query->posts );
	if ( ! $all ) { feed_cards( $query ); return; }
	$page = max( 1, (int) $query->get( 'paged' ) );
	$labels = home_labels();

	// Pick a pinned Start Here guide inside this set when available.
	$start_post = $all[0];
	foreach ( $all as $candidate ) {
		if ( '1' === (string) get_post_meta( $candidate->ID, '_daymark_pin', true ) ) {
			$start_post = $candidate;
			break;
		}
	}

	// Collect unique real WordPress categories represented on this page.
	$cats = [];
	foreach ( $all as $p ) {
		$terms = get_the_category( $p->ID );
		if ( ! $terms || is_wp_error( $terms ) ) { continue; }
		foreach ( $terms as $term ) {
			$slug = sanitize_html_class( $term->slug );
			if ( ! isset( $cats[ $slug ] ) ) {
				$cats[ $slug ] = $term->name;
			}
		}
	}

	echo '<div class="dmh">';
	$featured = 1 === $page && 'mosaic' === layout( 'lead_style' );
	if ( $featured ) {
		$lead = $all[0];
		$picks = array_slice( $all, 1, 2 );
		echo '<section class="dmh-mosaic" aria-label="Featured stories">';
		home_lead_card( $lead );
		if ( $picks ) {
			echo '<div class="dmh-picks">';
			foreach ( $picks as $pick ) { home_pick_card( $pick ); }
			echo '</div>';
		}
		echo '</section>';

	}
	if ( 1 === $page && layout( 'show_nav_box' ) ) { render_navigator( $all ); }

	$latest_cap = layout( 'latest_count' );
	$grid_posts = ( 'all' !== $latest_cap && ctype_digit( (string) $latest_cap ) ) ? array_slice( $all, 0, (int) $latest_cap ) : $all;
	$custom_latest = trim( (string) layout( 'latest_title' ) );
	$grid_heading = '' !== $custom_latest ? $custom_latest : ( 1 === $page ? $labels[2] : 'Latest guides' );
	echo '<section class="dmh-index" aria-labelledby="dmh-heading">';
	$heading = $featured ? 'h2' : 'h1';
	echo '<div class="dmh-bar"><' . $heading . ' id="dmh-heading">' . esc_html( $grid_heading ) . ' <span class="dmh-count" data-dmh-count>(' . count( $grid_posts ) . ')</span></' . $heading . '>';
	if ( layout( 'filters' ) && count( $cats ) > 1 ) {
		echo '<div class="dmh-filters" role="group" aria-label="Filter by category">';
		echo '<button type="button" data-cat="all" class="active" aria-pressed="true">All</button>';
		foreach ( $cats as $slug => $name ) {
			echo '<button type="button" data-cat="' . esc_attr( $slug ) . '" aria-pressed="false">' . esc_html( $name ) . '</button>';
		}
		echo '</div>';
	}
	echo '</div>';
	echo '<div class="dmh-gallery gallery" aria-live="polite">';
	foreach ( $grid_posts as $item ) { home_grid_tile( $item ); }
	echo '</div></section>';

	// Skip the large promo block on brand-new sites (< 3 posts) so the homepage stays clean.
	if ( 1 === $page && layout( 'proof' ) && count( $all ) >= 3 ) {
		$proof = home_proof_copy();
		?>
		<section class="home-proof" aria-labelledby="dm-proof-title">
			<div class="proof-head">
				<span class="dmh-kicker"><?php echo esc_html( $proof['kicker'] ); ?></span>
				<h2 id="dm-proof-title"><?php echo esc_html( $proof['heading'] ); ?></h2>
			</div>
			<div class="proof-grid">
				<?php foreach ( $proof['promises'] as $i => $promise ) { ?>
				<article class="proof-card">
					<span class="proof-num"><?php echo esc_html( sprintf( '%02d', $i + 1 ) ); ?></span>
					<h3><?php echo esc_html( $promise[0] ); ?></h3>
					<p><?php echo esc_html( $promise[1] ); ?></p>
				</article>
				<?php } ?>
			</div>
			<div class="proof-cta">
				<p><b>Start with the guide everyone begins with.</b><span><?php echo esc_html( get_the_title( $start_post ) ); ?></span></p>
				<a class="dm-btn" href="<?php echo esc_url( get_permalink( $start_post ) ); ?>">Open the start-here guide <span aria-hidden="true">→</span></a>
			</div>
		</section>
		<?php
	}
	if ( 1 === $page && layout( 'home_signup' ) && on( 'email' ) ) { signup( 0 ); }

	echo '<nav class="pages" aria-label="Pages">' . wp_kses_post( paginate_links( [ 'current'=>$page, 'total'=>$query->max_num_pages ] ) ) . '</nav>';
	echo '</div>';
}
