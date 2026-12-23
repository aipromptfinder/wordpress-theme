<?php
namespace Daymark;
get_header();
while ( have_posts() ) {
	the_post();
	if ( field_guide() ) {
		get_template_part( 'field-guide' );
		continue;
	}
	$post_id = get_the_ID();
	$author  = (int) get_the_author_meta( 'ID' );
	$cat_id  = category( $post_id );
	$studio  = function_exists( __NAMESPACE__ . '\\current_studio_meta' ) ? current_studio_meta( $post_id ) : null;
	$mins    = minutes();
	$thumb_id = (int) get_post_thumbnail_id( $post_id );

	// Render content early so $GLOBALS['daymark_toc'] is populated and intro isn't duplicated.
	ob_start();
	the_content();
	$body = ob_get_clean();
	$outline = '<div class="mobile-guide">' . ( $GLOBALS['daymark_toc'] ?? '' ) . '</div>';
	if ( $GLOBALS['daymark_toc'] ?? '' ) {
		if ( str_starts_with( $body, $outline ) ) {
			$body = substr( $body, strlen( $outline ) );
		}
	} else {
		$outline = '';
	}
	$deck = has_excerpt( $post_id ) ? wp_strip_all_tags( get_the_excerpt( $post_id ) ) : '';
	if ( ! $deck ) {
		$extracted = reading_intro( $body );
		$deck = trim( wp_strip_all_tags( $extracted ) );
	}
	$primary_cta = $studio['cta'] ?? ( $outline ? 'Jump to guide' : 'Start reading' );
	$primary_target = $studio['target'] ?? '#entry-body';
	$facts = $studio['facts'] ?? [ [ 'Read time', $mins . ' minutes' ], [ 'Updated', get_the_modified_date() ] ];
	$badge_label = $studio['badge'] ?? ( $mins . ' min read' );
	$next_pick = layout( 'next_story' ) && ( on( 'inline' ) || on( 'grid' ) ) ? related( 1 ) : [];
	$next_post = $next_pick[0] ?? null;
	$review = get_post_meta( $post_id, '_daymark_review', true );
	?>
	<article <?php post_class( 'dm-reading dm-article-v2' ); ?>>
		<?php do_action( 'daymark_entry_top' ); ?>
		<?php if ( layout( 'crumbs' ) ) { ?>
		<nav class="dm-breadcrumbs" aria-label="Breadcrumb">
			<a href="<?php echo esc_url( home_url( '/' ) ); ?>">Home</a>
			<?php if ( $cat_id ) { ?>
			<span aria-hidden="true">›</span>
			<a href="<?php echo esc_url( get_category_link( $cat_id ) ); ?>"><?php echo esc_html( get_cat_name( $cat_id ) ); ?></a>
			<?php } ?>
			<span aria-hidden="true">›</span>
			<span aria-current="page"><?php the_title(); ?></span>
		</nav>
		<?php } ?>

		<header class="story-hero<?php echo $thumb_id ? '' : ' story-hero--no-photo'; ?>">
			<?php if ( $thumb_id ) { ?>
			<figure class="hero-photo">
				<?php hero(); ?>
				<span class="cover-stamp"><?php echo esc_html( $badge_label ); ?></span>
				<div class="hero-pin-actions">
					<?php pinterest_pin( $thumb_id ); ?>
					<?php pin_studio_button( $thumb_id ); ?>
				</div>
			</figure>
			<?php } ?>
			<div class="story-head">
				<div class="eyebrow">
					<?php if ( $cat_id ) { ?><a class="kicker" href="<?php echo esc_url( get_category_link( $cat_id ) ); ?>"><?php echo esc_html( get_cat_name( $cat_id ) ); ?></a><?php } else { ?><span class="kicker"><?php bloginfo( 'name' ); ?></span><?php } ?>
				</div>
				<h1><?php the_title(); ?></h1>
				<?php if ( $deck ) { ?><p class="lead"><?php echo esc_html( wp_trim_words( $deck, 34 ) ); ?></p><?php } ?>
				<?php if ( on( 'metadata' ) ) { ?>
				<div class="byline">
					<?php echo avatar( $author ); ?>
					<div>
						<a href="<?php echo esc_url( get_author_posts_url( $author ) ); ?>"><?php the_author(); ?></a>
						<span>Updated <?php echo esc_html( get_the_modified_date() ); ?> · <?php echo absint( $mins ); ?> min read</span>
					</div>
				</div>
				<?php } ?>
				<dl class="quick-facts">
					<?php foreach ( $facts as [ $lbl, $val ] ) { ?>
					<div><dt><?php echo esc_html( $lbl ); ?></dt><dd><?php echo esc_html( $val ); ?></dd></div>
					<?php } ?>
				</dl>
				<div class="story-actions">
					<a class="dm-btn-hero" href="<?php echo esc_attr( $primary_target ); ?>"><?php echo esc_html( $primary_cta ); ?> <span aria-hidden="true">↓</span></a>
					<?php if ( ! empty( $studio['print_url'] ) ) { ?>
					<button type="button" class="dm-btn-outline" data-print-url="<?php echo esc_url( $studio['print_url'] ); ?>">Print blank page</button>
					<?php } ?>
					<button type="button" class="dm-btn-outline" data-dm-bookmark data-story="<?php echo absint( $post_id ); ?>" data-story-url="<?php echo esc_url( get_permalink( $post_id ) ); ?>" data-story-title="<?php echo esc_attr( get_the_title( $post_id ) ); ?>" aria-pressed="false">Bookmark</button>
					<button type="button" class="dm-btn-outline" data-dm-copy-url="<?php echo esc_url( get_permalink( $post_id ) ); ?>">Copy link</button>
				</div>
				<?php if ( on( 'badge' ) ) { ?>
				<details class="proof-strip">
					<summary><b><?php echo esc_html( $review ? 'Reviewed guide' : 'Editorial standard' ); ?></b><span><?php echo esc_html( $review ? 'Reviewed by ' . $review : 'Updated ' . get_the_modified_date() . ' · ' . $mins . ' min read' ); ?></span></summary>
					<dl class="proof-strip-grid">
						<div><dt>Author</dt><dd><?php the_author(); ?></dd></div>
						<div><dt>Last updated</dt><dd><?php echo esc_html( get_the_modified_date() ); ?></dd></div>
						<div><dt>Ads &amp; clutter</dt><dd>Reserved spacing · Zero-CLS</dd></div>
					</dl>
				</details>
				<?php } ?>
			</div>
		</header>

		<div class="story-grid article-layout">
			<aside class="story-aside sidebar-main" aria-label="Guide navigation and sponsors">
				<div class="guide-rail">
					<?php if ( ! empty( $GLOBALS['daymark_toc'] ) ) { echo str_replace( '<details ', '<details open ', $GLOBALS['daymark_toc'] ); } ?>
				</div>
				<div class="aside-sticky">
					<?php ad( 'top' ); ?>
					<?php ad( 'middle' ); ?>
					<?php
					if ( $next_post ) {
						echo '<div class="aside-pick">';
						echo '<span class="aside-pick-label">Next up</span>';
						card( $next_post );
						echo '</div>';
					}
					?>
					<?php ad( 'bottom' ); ?>
				</div>
			</aside>

			<div class="story-main reader" id="entry-body">
				<?php if ( on( 'disclosure' ) && '' !== trim( (string) opt( 'notice' ) ) ) { ?>
				<p class="ftc-note"><?php echo esc_html( opt( 'notice' ) ); ?></p>
				<?php } ?>
				<div class="mobile-guide"><?php echo $GLOBALS['daymark_toc'] ?? ''; ?></div>
				<div class="entry-content"><?php echo $body; wp_link_pages(); ?></div>
				<?php if ( function_exists( __NAMESPACE__ . '\\pinterest_creatives_markup' ) ) { echo pinterest_creatives_markup( $post_id ); } ?>
				<?php
				if ( $next_post ) {
					$np_cat = category( $next_post->ID );
					$np_kicker = $np_cat ? 'Next logical step · ' . get_cat_name( $np_cat ) : 'Next logical step';
					$np_excerpt = wp_trim_words( wp_strip_all_tags( get_the_excerpt( $next_post ) ), 20 );
					?>
					<aside class="completion-bridge" aria-label="<?php echo esc_attr( get_the_title( $next_post ) ); ?>">
						<div>
							<span class="dmh-kicker"><?php echo esc_html( $np_kicker ); ?></span>
							<h3><?php echo esc_html( get_the_title( $next_post ) ); ?></h3>
							<?php if ( $np_excerpt ) { ?><p><?php echo esc_html( $np_excerpt ); ?></p><?php } ?>
						</div>
						<a class="dm-btn-hero" href="<?php echo esc_url( get_permalink( $next_post ) ); ?>">Open guide <span aria-hidden="true">→</span></a>
					</aside>
					<?php
				}
				?>
				<?php do_action( 'daymark_entry_content_after' ); ?>
			</div>
		</div>
	</article>
	<?php
}
get_footer();
