<?php
/* Template Name: Thank You */
namespace Daymark;
defined( 'ABSPATH' ) || exit;
if ( ! on( 'offer' ) ) { get_template_part( 'page' ); return; }
the_post();
$gift = gift( absint( $_GET['daymark_gift'] ?? 0 ) );
?><!doctype html>
<html <?php language_attributes(); ?>><head><meta charset="<?php bloginfo( 'charset' ); ?>"><meta name="viewport" content="width=device-width,initial-scale=1"><?php wp_head(); ?></head>
<body <?php body_class(); ?>><?php wp_body_open(); ?>
<main class="daymark-thanks">
<a class="wordmark" href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php bloginfo( 'name' ); ?></a>
<?php if ( ! post_password_required() ) { ?>
<header class="confirmation"><div><small>Subscription confirmed</small><h1><?php the_title(); ?></h1></div>
<?php if ( $gift ) { ?><a class="daymark-button" href="<?php echo esc_url( $gift['url'] ); ?>" download>Download <?php echo esc_html( $gift['title'] ); ?> ↓</a><?php } ?></header>
<?php if ( opt( 'product' ) && safe_destination( opt( 'checkout' ) ) ) { ?>
<section class="daymark-box" id="daymark-offer" data-duration="<?php echo max( 1, absint( opt( 'minutes', 15 ) ) ); ?>" data-key="<?php echo esc_attr( md5( opt( 'product' ) . opt( 'checkout' ) ) ); ?>">
<small>Offer ends in <time></time></small>
<h2><?php echo esc_html( opt( 'product' ) ); ?></h2>
<div class="offer-detail"><?php echo picture( opt( 'image' ), 'medium_large' ); ?><div>
<ul><?php foreach ( array_slice( array_filter( explode( "\n", opt( 'benefits' ) ) ), 0, 3 ) as $line ) { echo '<li>' . esc_html( $line ) . '</li>'; } ?></ul>
<a class="daymark-button" href="<?php echo esc_url( opt( 'checkout' ) ); ?>">Get instant access · <?php echo esc_html( opt( 'price' ) ); ?></a>
</div></div></section>
<?php } }
the_content(); ?></main><?php wp_footer(); ?></body></html>
