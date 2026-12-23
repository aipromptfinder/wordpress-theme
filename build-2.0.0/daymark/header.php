<?php namespace Daymark; ?>
<!doctype html><html <?php language_attributes(); ?>><head>
<meta charset="<?php bloginfo( 'charset' ); ?>"><meta name="viewport" content="width=device-width,initial-scale=1">
<?php if ( ! function_exists( 'has_site_icon' ) || ! has_site_icon() ) { ?>
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%232c241d'/%3E%3Ccircle cx='16' cy='16' r='7' fill='none' stroke='%23f7f1e7' stroke-width='2.5'/%3E%3Ccircle cx='16' cy='16' r='2.5' fill='%23c2874a'/%3E%3C/svg%3E">
<?php } ?>
<?php wp_head(); ?></head><body <?php body_class(); ?>>
<?php wp_body_open(); do_action( 'daymark_body_top' ); ?>
<a class="skip" href="#main">Skip to content</a>
<?php if ( layout( 'announcement' ) ) { ?>
<div class="dm-announcement">
<?php if ( layout( 'announcement_url' ) ) { ?>
<a href="<?php echo esc_url( layout( 'announcement_url' ) ); ?>"><?php echo esc_html( layout( 'announcement' ) ); ?></a>
<?php } else { echo esc_html( layout( 'announcement' ) ); } ?>
</div>
<?php } ?>
<?php
$dm_mobile = static function () {
	?>
<nav class="mob-nav" aria-label="Mobile navigation"><a href="<?php echo esc_url( home_url( '/' ) ); ?>"<?php echo ( is_home() || is_front_page() ) ? ' class="active" aria-current="page"' : ''; ?>>Home</a><?php navigation(); ?></nav>
<?php };
$dm_above = 'above' === layout( 'mobile_menu' );
?>
<header class="mast">
<?php if ( $dm_above ) { $dm_mobile(); } ?>
<div class="shell mast-row">
<?php foreach ( layout_parts( layout( 'header_layout' ) ) as $dm_part ) {
	if ( 'Brand' === $dm_part ) { ?>
<?php if ( has_custom_logo() ) { the_custom_logo(); } else { ?>
<a class="wordmark" href="<?php echo esc_url( home_url( '/' ) ); ?>"><svg class="brand-mark" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3"/></svg><span><?php bloginfo( 'name' ); ?></span></a>
<?php } ?>
<?php } elseif ( 'Menu' === $dm_part ) { ?>
<nav class="wide-menu" aria-label="Main"><?php navigation(); ?></nav>
<?php } else {
	$dm_saved = on( 'homepage' ) || on( 'reading' );
	$dm_saved_first = 'saved_first' === layout( 'tool_order' );
	?>
<div class="mast-tools">
<?php if ( $dm_saved && $dm_saved_first ) { home_collection(); } ?>
<?php if ( layout( 'search' ) ) { ?>
<details class="finder"><summary aria-label="Search"><svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 7 7"/></svg></summary>
<div class="popover"><?php get_search_form(); ?></div></details>
<?php } ?>
<?php if ( $dm_saved && ! $dm_saved_first ) { home_collection(); } ?>
</div>
<?php }
} ?>
</div>
<?php if ( ! $dm_above ) { $dm_mobile(); } ?>
</header>
<main id="main" class="shell">
