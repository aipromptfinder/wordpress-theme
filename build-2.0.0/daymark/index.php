<?php namespace Daymark;
get_header();
if ( is_archive() ) { the_archive_title( '<h1>', '</h1>' ); the_archive_description(); }
elseif ( is_search() ) { echo '<h1>Search results for ' . esc_html( get_search_query() ) . '</h1>'; }
global $wp_query;
feed_cards( $wp_query );
get_footer();