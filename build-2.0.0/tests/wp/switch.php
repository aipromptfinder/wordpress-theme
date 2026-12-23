<?php
if ( PHP_SAPI !== 'cli' || ! is_file( 'wp-content/database/.ht.sqlite.php' ) || realpath( $argv[1] ) === getcwd() ) { exit( 1 ); }
define( 'ABSPATH', $argv[1] . '/' );
define( 'WP_CONTENT_DIR', getcwd() . '/wp-content' );
define( 'WP_HOME', 'http://127.0.0.1:8992' );
define( 'WP_SITEURL', WP_HOME );
define( 'WP_HTTP_BLOCK_EXTERNAL', true );
define( 'DISABLE_WP_CRON', true );
define( 'AUTOMATIC_UPDATER_DISABLED', true );
define( 'DAYMARK_MAILERLITE_TOKEN', '' );
define( 'DB_NAME', 'wordpress' );
define( 'DB_USER', '' );
define( 'DB_PASSWORD', '' );
define( 'DB_HOST', '' );
define( 'DB_CHARSET', 'utf8mb4' );
define( 'DB_COLLATE', '' );
$_SERVER['HTTP_HOST'] = '127.0.0.1:8992';
$_SERVER['SERVER_NAME'] = '127.0.0.1';
$_SERVER['REQUEST_URI'] = '/';
$table_prefix = 'wp_';
$phase = $argv[2];
require ABSPATH . 'wp-settings.php';
function check_daymark( $ok, $msg ) {
	if ( ! $ok ) { throw new RuntimeException( $msg ); }
}
check_daymark( ( 'portable' === $phase ? 'twentytwentyfive' : 'daymark' ) === get_template(), 'Wrong theme' );
check_daymark( defined( 'Daymark\\PORTABLE' ) === ( 'portable' === $phase ), 'Wrong block owner' );
check_daymark( isset( apply_filters( 'wp_privacy_personal_data_exporters', [] )['daymark'] ), 'Missing privacy tools' );
check_daymark( wp_next_scheduled( 'daymark_retry' ), 'Missing retry schedule' );
$recipe = do_blocks( '<!-- wp:daymark/recipe {"equipment":"Pan","swaps":"Lime","nutrition":"80 kcal","storage":"Chill"} /-->' );
foreach ( [ 'Pan', 'Lime', '80 kcal', 'Chill' ] as $note ) {
	check_daymark( str_contains( $recipe, $note ), 'Missing cooking notes' );
}
foreach ( [ 68=>'dm-room-studio', 80=>'dm-recipe', 92=>'dm-prompt-studio', 104=>'dm-paint-studio' ] as $id=>$marker ) {
	$post = get_post( $id );
	check_daymark( $post && str_contains( do_blocks( $post->post_content ), $marker ), "Block missing on $id" );
}
if ( 'theme' === $phase ) {
	$product = wp_insert_post( [ 'post_type'=>'dm_product', 'post_status'=>'publish', 'post_title'=>'Test whisk' ] );
	update_post_meta( $product, '_dm_product_url', 'https://example.org/whisk' );
	update_option( 'daymark_test_product', $product );
}
$product = get_option( 'daymark_test_product' );
check_daymark( str_contains( do_shortcode( '[daymark_product id="' . $product . '"]' ), 'sponsored nofollow' ), 'Product not portable' );
if ( 'theme' === $phase ) {
	$original = get_option( 'daymark_settings', [] );
	$settings = $original;
	$settings['enabled'] = [ 'email', 'homepage', 'design', 'studios', 'guardian', 'pin_clicks' ];
	$settings['gift_0_title'] = 'Test book';
	$settings['gift_0_url'] = home_url( '/book.pdf' );
	$settings['gift_0_thanks'] = home_url( '/thank-you/' );
	update_option( 'daymark_settings', $settings );
	wp_set_current_user( 1 );
	Daymark\install_pin_counts();
	wp_set_current_user( 0 );
	check_daymark( get_option( 'daymark_pin_counts_ready' ), 'Counter setup failed' );
	foreach ( [ '1', '0', '0' ] as $dnt ) {
		$_SERVER['HTTP_DNT'] = $dnt;
		$request = new WP_REST_Request( 'POST', '/daymark/v1/pin_clicks' );
		$request->set_header( 'Content-Type', 'application/json' );
		$request->set_body( wp_json_encode( [ 'post'=>80, 'token'=>wp_create_nonce( 'daymark_pin_clicks80' ) ] ) );
		check_daymark( ( $dnt ? 403 : 200 ) === rest_do_request( $request )->get_status(), 'Pin click response' );
	}
	$count = $wpdb->get_var( $wpdb->prepare( 'SELECT clicks FROM %i WHERE post_id=%d', Daymark\table( 'pin_counts' ), 80 ) );
	check_daymark( 2 === (int) $count, 'Pin counts' );
	set_theme_mod( 'dm_logo_height', 'oops' );
	set_theme_mod( 'dm_announcement', '<b>News</b>' );
	set_theme_mod( 'dm_announcement_url', 'javascript:alert(1)' );
	check_daymark( '48' === Daymark\layout( 'logo_height' ) && 'News' === Daymark\layout( 'announcement' )
		&& '' === Daymark\layout( 'announcement_url' ), 'Unsafe layout value' );
	$query = new WP_Query( [ 'post_type'=>'post', 'posts_per_page'=>6, 'has_password'=>false ] );
	foreach ( [ 'mosaic', 'grid' ] as $layout ) {
		set_theme_mod( 'dm_lead_style', $layout );
		ob_start();
		Daymark\editorial_feed( $query );
		$html = ob_get_clean();
		check_daymark( str_contains( $html, 'dmh-index' ) && str_contains( $html, 'daymark-signup' )
			&& ( 'mosaic' === $layout ) === str_contains( $html, 'dmh-mosaic' ), 'Editorial layout ' . $layout );
	}
	require_once ABSPATH . WPINC . '/class-wp-customize-manager.php';
	$manager = new WP_Customize_Manager();
	do_action( 'customize_register', $manager );
	foreach ( [ 'dm_look', 'dm_ink', 'dm_link', 'dm_scale', 'dm_header_layout', 'dm_footer_layout', 'dm_announcement', 'dm_lead_style', 'dm_crumbs', 'dm_footer_note' ] as $id ) {
		check_daymark( $manager->get_control( $id ), 'Missing Customizer control ' . $id );
	}
	foreach ( [ '0', '80' ] as $source ) {
		$request = new WP_REST_Request( 'POST', '/daymark/v1/email' );
		$request->set_header( 'Content-Type', 'application/json' );
		$data = [ 'post'=>$source, 'email'=>"daymark-$source@example.org", 'token'=>'invalid' ];
		$request->set_body( wp_json_encode( $data ) );
		check_daymark( 403 === rest_do_request( $request )->get_status(), 'Bad token allowed' );
		$data['token'] = wp_create_nonce( 'daymark_email' . $source );
		$request = new WP_REST_Request( 'POST', '/daymark/v1/email' );
		$request->set_header( 'Content-Type', 'application/json' );
		$request->set_body( wp_json_encode( $data ) );
		$response = rest_do_request( $request );
		check_daymark( 200 === $response->get_status(), 'Signup failed ' . $response->get_status() );
		parse_str( wp_parse_url( $response->get_data()['redirect'], PHP_URL_QUERY ), $args );
		check_daymark( ! empty( Daymark\authorized_gift( $args ) ), 'Missing gift' );
	}
	ob_start();
	Daymark\render_delivery_summary();
	$summary = ob_get_clean();
	check_daymark( str_contains( $summary, 'Homepage or unknown' ) && ! str_contains( $summary, '@example.org' ), 'Signup summary' );
	update_option( 'daymark_settings', $original );
	require_once ABSPATH . 'wp-admin/includes/plugin.php';
	$result = activate_plugin( 'daymark-core/daymark-core.php' );
	check_daymark( ! is_wp_error( $result ), 'Activation failed' );
} elseif ( 'both' === $phase ) {
	$settings = get_option( 'daymark_settings', [] );
	$settings['enabled'] = [ 'speed', 'design', 'homepage', 'reading', 'studios', 'guardian', 'toc', 'progress', 'cut' ];
	update_option( 'daymark_settings', $settings );
	set_theme_mod( 'dm_header_layout', 'centered' );
	set_theme_mod( 'dm_mobile_menu', 'above' );
	set_theme_mod( 'dm_footer_layout', 'stacked' );
	set_theme_mod( 'dm_look', 'berry' );
	wp_update_post( [ 'ID'=>80, 'post_excerpt'=>'Fresh lemon and Parmesan.' ] );
	delete_post_meta( 80, '_daymark_search_description' );
	wp( 'p=80' );
	ob_start();
	require WP_CONTENT_DIR . '/themes/daymark/single.php';
	$html = ob_get_clean();
	check_daymark( str_contains( $html, 'recipe-studio.js' ) && str_contains( $html, 'dm-recipe' ), 'Missing studio assets' );
	check_daymark( 1 === substr_count( $html, '<meta name="description"' ) && str_contains( $html, 'content="Fresh lemon and Parmesan."' ), 'Search description fallback' );
	file_put_contents( getcwd() . '/recipe.html', $html );
	switch_theme( 'twentytwentyfive' );
} elseif ( 'portable' === $phase ) {
	check_daymark( ! empty( Daymark\privacy_export( 'daymark-0@example.org' )['data'] ), 'Subscriber lost' );
	check_daymark( str_contains( Daymark\content_asset( 'assets/js/recipe-editor.js' ), '/plugins/daymark-core/' ), 'Wrong asset URL' );
	switch_theme( 'daymark' );
}
echo "$phase passed\n";
