<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;
$steps = guide_steps();
$author = get_the_author_meta( 'ID' );
$hero = get_post_thumbnail_id();
?>
<article <?php post_class( 'field' ); ?> data-story="<?php the_ID(); ?>">
<?php do_action( 'daymark_entry_top' ); ?>
<div class="field-bar"><a href="#chapters">☰ Guide</a><a href="#board" hidden data-saved>♡ <span>0</span> saved</a></div>
<header class="spread">
<?php if ( $hero ) { ?>
<div class="visual cover"><div class="photo" data-id="<?php echo absint( $hero ); ?>">
<?php echo guide_photo( $hero, true );
$pins = 0;
foreach ( $steps as $step ) {
	if ( ! isset( $step['x'], $step['y'], $step['n'] ) ) { continue; }
	++$pins;
	printf( '<a class="pin" href="#step-%1$d" aria-label="%2$s" style="left:%3$d%%;top:%4$d%%">%1$d</a>', absint( $step['n'] ), esc_attr( $step['label'] ?? $step['n'] ), min( 93, max( 7, (int) $step['x'] ) ), min( 93, max( 7, (int) $step['y'] ) ) );
} ?>
</div><?php if ( $pins ) { ?><div class="caption">Tap a number to explore the photo</div><?php } ?></div>
<?php } ?>
<div class="copy"><small>The field guide &nbsp; / &nbsp; <?php kicker(); ?></small>
<h1><?php the_title(); ?></h1>
<?php if ( on( 'metadata' ) ) { ?>
<div class="byline"><?php echo avatar( $author ); the_author_posts_link(); ?><span>Updated <?php echo esc_html( get_the_modified_date() ); ?></span><span><?php echo minutes(); ?> min read</span></div>
<?php } do_action( 'daymark_entry_content_before' ); ?>
<?php if ( has_excerpt() ) { ?><p class="intro"><?php echo esc_html( get_the_excerpt() ); ?></p><?php } ?>
<div id="chapters">
<?php if ( on( 'toc' ) ) { ?><small>In this guide</small><div class="links">
<?php foreach ( $steps as $s ) { ?>
<a href="#step-<?php echo absint( $s['n'] ?? 1 ); ?>"><?php echo esc_html( ( $s['n'] ?? 1 ) . ' ' . ( $s['label'] ?? '' ) ); ?></a>
<?php } ?></div><?php } ?>
<?php foreach ( $steps as $s ) {
	if ( ! empty( $s['before'] ) ) { echo '<a class="cta" href="#step-' . absint( $s['n'] ?? 1 ) . '">See the before &amp; after ↓</a>'; break; }
} ?>
</div></div></header>
<div class="article-layout"><div class="reader">
<div class="entry-content"><?php the_content(); wp_link_pages(); ?></div>
<?php if ( cut_enabled() ) { ?>
<section class="spread" id="board" hidden data-site="<?php echo esc_attr( get_bloginfo( 'name' ) ); ?>">
<div class="copy"><small>The Cut · Your collection</small><h2>Your moodboard</h2>
<p>Choose up to three photos. Your first pick gets the big frame.</p>
<div class="tray"></div><button type="button" class="cta" disabled>Download your Pin ↓</button>
<p class="note" aria-live="polite"></p><p>Upload the saved image to Pinterest to keep your ideas together.</p></div>
<div class="sheet"><canvas width="1000" height="1500" role="img" aria-label="Personalized moodboard"></canvas></div></section>
<div class="notice" role="status"></div>
<?php } do_action( 'daymark_entry_content_after' ); ?>
</div><aside class="sidebar-main" aria-label="Guide and sponsors"><?php do_action( 'daymark_sidebars_before' ); do_action( 'daymark_sidebars_after' ); ?></aside></div></article>