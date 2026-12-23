<?php namespace Daymark; ?>
<!doctype html><html <?php language_attributes(); ?>><head>
<meta charset="<?php bloginfo( 'charset' ); ?>"><meta name="viewport" content="width=device-width,initial-scale=1">
<?php if ( ! function_exists( 'has_site_icon' ) || ! has_site_icon() ) { ?>
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%232c241d'/%3E%3Ccircle cx='16' cy='16' r='7' fill='none' stroke='%23f7f1e7' stroke-width='2.5'/%3E%3Ccircle cx='16' cy='16' r='2.5' fill='%23c2874a'/%3E%3C/svg%3E">
<?php } ?>
<?php wp_head(); ?></head><body <?php body_class(); ?>>
<?php wp_body_open(); do_action( 'daymark_body_top' ); ?>
<a class="skip" href="#main">Skip to content</a>
<header class="mast"><div class="shell mast-row">
<?php if ( has_custom_logo() ) { the_custom_logo(); } else { ?>
<a class="wordmark" href="<?php echo esc_url( home_url( '/' ) ); ?>"><svg class="brand-mark" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3"/></svg><span><?php bloginfo( 'name' ); ?></span></a>
<?php } ?>
<nav class="wide-menu" aria-label="Main"><?php navigation(); ?></nav>
<div class="mast-tools">
<details class="finder"><summary aria-label="Search"><svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 7 7"/></svg></summary>
<div class="popover"><?php get_search_form(); ?></div></details>
<?php if ( on( 'homepage' ) || on( 'reading' ) ) { home_collection(); } ?>
</div></div>
<nav class="mob-nav" aria-label="Mobile navigation"><a href="<?php echo esc_url( home_url( '/' ) ); ?>"<?php echo ( is_home() || is_front_page() ) ? ' class="active" aria-current="page"' : ''; ?>>Home</a><?php navigation(); ?></nav>
</header>
<main id="main" class="shell">
