<?php
namespace Daymark;
get_header();
global $wp_query;
$query = is_home() ? $wp_query : new \WP_Query( [ 'post_type'=>'post','paged'=>max( 1, get_query_var( 'page' ), get_query_var( 'paged' ) ) ] );
if ( editorial_home() ) {
	editorial_feed( $query );
} else {
	feed_cards( $query );
}
get_footer();
