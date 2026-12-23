<?php namespace Daymark;
get_header();
while ( have_posts() ) {
	the_post(); ?>
	<article class="reader"><h1><?php the_title(); ?></h1>
	<?php hero(); the_content(); wp_link_pages(); ?></article>
<?php }
get_footer(); ?>