<?php
namespace Daymark;
$dm_blurb = layout( 'footer_intro' ) ?: get_bloginfo( 'description' );
?>
</main><footer class="site-end"><div class="shell foot-grid">
<?php foreach ( layout_parts( layout( 'footer_layout' ) ) as $dm_part ) {
	if ( 'Brand' === $dm_part ) { ?>
<div class="foot-brand">
<a class="wordmark" href="<?php echo esc_url( home_url( '/' ) ); ?>"><svg class="brand-mark" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3"/></svg><span><?php bloginfo( 'name' ); ?></span></a>
<?php if ( $dm_blurb ) { ?><p><?php echo esc_html( $dm_blurb ); ?></p><?php } ?>
</div>
<?php } elseif ( 'Explore' === $dm_part ) { ?>
<nav class="foot-col" aria-label="Explore"><h3>Explore</h3>
<a href="<?php echo esc_url( home_url( '/' ) ); ?>">Latest guides</a>
<a href="<?php echo esc_url( home_url( '/?s=' ) ); ?>">Search guides</a>
<?php if ( layout( 'feed_link' ) ) { ?><a href="<?php echo esc_url( get_feed_link() ); ?>">RSS feed</a><?php } ?>
</nav>
<?php } else { ?>
<nav class="foot-col" aria-label="Information"><h3>The fine print</h3><?php
if ( has_nav_menu( 'footer' ) ) {
	wp_nav_menu( [ 'theme_location' => 'footer', 'depth' => 1, 'container' => false ] );
} else {
	foreach ( pages() as $slug => $text ) {
		$id = page_id( $slug );
		if ( $id && 'publish' === get_post_status( $id ) ) {
			echo '<a href="' . esc_url( get_permalink( $id ) ) . '">' . esc_html( get_the_title( $id ) ) . '</a>';
		}
	}
}
?></nav>
<?php }
} ?>
</div>
<div class="shell foot-bottom"><span>© <?php echo esc_html( wp_date( 'Y' ) ); ?> <?php bloginfo( 'name' ); ?></span><?php if ( layout( 'footer_note' ) ) { ?><span><?php echo esc_html( layout( 'footer_note' ) ); ?></span><?php } ?></div>
</footer><?php do_action( 'daymark_footer_after' ); wp_footer(); ?></body></html>
