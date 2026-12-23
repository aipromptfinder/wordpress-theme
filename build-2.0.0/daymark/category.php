<?php namespace Daymark;
get_header();
the_archive_title( '<h1>', '</h1>' );
the_archive_description();
do_action( 'daymark_primary_content_top' );
global $wp_query;
feed_cards( $wp_query );
get_footer();