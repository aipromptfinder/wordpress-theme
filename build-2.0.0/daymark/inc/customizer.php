<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;
function looks() {
	return [
		'linen'=>[ 'Linen · Warm Editorial','#96482A','#667255','#F7F1E7','#EEE3D3','"Palatino Linotype","Book Antiqua",Palatino,Georgia,serif',18 ],
		'berry'=>[ 'Berry · Cookbook','#A3263B','#C98532','#FFF8EF','#F7E6D8','"Palatino Linotype","Book Antiqua",Palatino,Georgia,serif',22 ],
		'indigo'=>[ 'Indigo · Modern Studio','#4A3FD0','#FF8A66','#F4F3FB','#E9E7F8','"Avenir Next","Bahnschrift","Segoe UI",sans-serif',20 ],
		'playful'=>[ 'Playful · Craft & Print','#B83065','#2FA894','#FFFDF4','#FFF1D4','"Trebuchet MS","Segoe UI",sans-serif',22 ],
		'neutral'=>[ 'Clean Neutral','#046BD2','#15803D','#FFFFFF','#F3F4F6','var(--theme-font)',8 ],
		'decor'=>[ 'Home Decor','#C45B38','#4E6B58','#FAF7F2','#F4ECE3','Georgia,serif',14 ],
		'travel'=>[ 'Travel','#0F6C8D','#C97B36','#F6F9FB','#EAF2F7','var(--theme-font)',12 ],
		'food'=>[ 'Food','#B84A27','#5E7A43','#FFFDF8','#F7F0E2','Georgia,serif',12 ],
		'fashion'=>[ 'Fashion & Beauty','#18181B','#C06C84','#FFFFFF','#FAF0F2','Didot,"Bodoni MT",Georgia,serif',4 ],
		'wellness'=>[ 'Wellness','#4A705A','#8B735B','#F5F7F5','#E9EFE9','Georgia,serif',16 ],
		'crafts'=>[ 'Crafts','#D97706','#0D9488','#FCF9F2','#F7EED9','ui-rounded,"Trebuchet MS",sans-serif',18 ],
		'news'=>[ 'Editorial News / Discover','#B91C1C','#1E3A8A','#F8FAFC','#EEF2F6','Cambria,Georgia,serif',6 ],
	];
}
function font_pairs() {
	return [
		'preset'    => [ 'Match selected Look', '' ],
		'editorial' => [ 'Editorial Serif', '"Palatino Linotype","Book Antiqua",Palatino,Georgia,serif' ],
		'modern'    => [ 'Modern Sans', '"Avenir Next","Bahnschrift","Segoe UI",sans-serif' ],
		'classic'   => [ 'Classic Serif', 'Cambria,Georgia,serif' ],
		'rounded'   => [ 'Friendly Rounded', 'ui-rounded,"Trebuchet MS","Segoe UI",sans-serif' ],
	];
}
function design_topics() {
	return [
		'general'  => 'Editorial',
		'bedroom'  => 'Bedroom decor',
		'recipe'   => 'Recipes',
		'prompts'  => 'AI image prompts',
		'coloring' => 'Coloring pages',
	];
}
function sliders() {
	return [
		'weight'=>[ 'Heading weight',400,900,100,700,'' ],
		'scale'=>[ 'Article heading size (%)',85,125,5,100,'' ],
		'size'=>[ 'Body size (px)',15,20,1,17,'px' ],
		'leading'=>[ 'Line height',1.5,1.9,.01,1.72,'' ],
		'width'=>[ 'Reading width (ch)',60,75,1,66,'ch' ],
		'radius'=>[ 'Card radius (px)',0,22,1,8,'px' ],
		'progress'=>[ 'Progress thickness (px)',2,6,1,3,'px' ],
		'padding'=>[ 'Facebook header padding (px)',0,20,1,5,'px' ],
	];
}
function validate_design( $key, $v ) {
	if ( 'look' === $key ) { return is_string( $v ) && isset( looks()[ $v ] ) ? $v : null; }
	if ( 'link' === $key && '' === $v ) { return ''; }
	if ( 'font_pair' === $key ) { return is_string( $v ) && isset( font_pairs()[ $v ] ) ? $v : null; }
	if ( in_array( $key, [ 'accent','secondary','paper','ink','link' ], true ) ) { return is_string( $v ) && $v ? sanitize_hex_color( $v ) : null; }
	if ( ! isset( sliders()[ $key ] ) || ! is_numeric( $v ) ) { return null; }
	[ ,$min,$max,$step ] = sliders()[ $key ];
	return max( $min, min( $max, round( (float) $v / $step ) * $step ) );
}
function look_defaults( $look ) {
	$p = looks()[ $look ];
	$tokens = look_tokens( $look );
	return [
		'accent'=>$p[1], 'secondary'=>$p[2], 'paper'=>$p[3], 'ink'=>$tokens['ink'], 'link'=>'',
		'font_pair'=>'preset', 'radius'=>$p[6], 'weight'=>(int) $tokens['display-weight'], 'scale'=>sliders()['scale'][4],
	];
}
function settings() {
	$look = validate_design( 'look', get_theme_mod( 'dm_look', 'neutral' ) ) ?: 'neutral';
	$values = [ 'look'=>$look ] + look_defaults( $look );
	foreach ( sliders() as $key=>$config ) { $values[ $key ] ??= $config[4]; }
	foreach ( $values as $key=>$default ) { $values[ $key ] = validate_design( $key, get_theme_mod( 'dm_' . $key, $default ) ) ?? $default; }
	return $values;
}
// Shared by the published stylesheet and the Customizer preview.
function look_tokens( $look ) {
	$inks = [ 'linen'=>'#2c241d', 'berry'=>'#2c1b18', 'indigo'=>'#15152c', 'playful'=>'#27213f', 'news'=>'#132343' ];
	$muted = [ 'linen'=>'#6c6055', 'berry'=>'#745d55', 'indigo'=>'#5a5975', 'playful'=>'#625b76' ];
	$accent_ink = [ 'linen'=>'#fff9f0', 'berry'=>'#fffaf4' ];
	$third = [ 'berry'=>'#3e6a51', 'indigo'=>'#1fa594', 'playful'=>'#ffc43d' ];
	$ink = $inks[ $look ] ?? '#181d26';
	return [
		'ink'            => $ink,
		'muted'          => $muted[ $look ] ?? 'color-mix(in srgb,var(--ink) 68%,var(--paper))',
		'display-weight' => in_array( $look, [ 'linen', 'berry' ], true ) ? '400' : '700',
		'accent-ink'     => $accent_ink[ $look ] ?? '#ffffff',
		'accent-3'       => $third[ $look ] ?? '#c2874a',
		'line'           => 'color-mix(in srgb,var(--ink) 14%,transparent)',
		'rule'           => 'color-mix(in srgb,var(--ink) 22%,transparent)',
	];
}
function design_css() {
	if ( ! on( 'design' ) ) { return ''; }
	$v = settings();
	$p = looks()[ $v['look'] ];
	$display = font_pairs()[ $v['font_pair'] ][1] ?: $p[5];
	$fixed = look_tokens( $v['look'] );
	$fixed['ink'] = $v['ink'];
	$fixed['display-weight'] = $v['weight'];
	$tokens = [
		'accent'=>$v['accent'],'paper'=>$v['paper'],'secondary'=>$v['secondary'],'surface'=>$p[4],'display'=>$display,'ink'=>$fixed['ink'],'link'=>$v['link'] ?: 'var(--action)',
	];
	foreach ( sliders() as $key=>$config ) { $tokens[ $key ] = $v[ $key ] . $config[5]; }
	$css = ':root{';
	foreach ( $tokens as $k=>$val ) { $css .= '--theme-' . $k . ':' . $val . ';'; }
	// Pin Studio reads literal hex values for paper, soft, ink and accent.
	$fixed += [
		'paper'       => $v['paper'],
		'soft'        => $p[4],
		'accent'      => $v['accent'],
		'accent-2'    => $v['secondary'],
		'display'     => $display,
		'hero-radius' => max( 8, (int) $v['radius'] + 4 ) . 'px',
		'card-radius' => max( 4, (int) $v['radius'] ) . 'px',
		'radius-lg'   => max( 12, (int) $v['radius'] + 8 ) . 'px',
		'focus'       => $v['accent'],
	];
	foreach ( $fixed as $k=>$val ) { $css .= '--' . $k . ':' . $val . ';'; }
	// Match the reading stylesheet's fluid sizes without scaling recipe UI or navigation.
	return $css . '}a{color:var(--theme-link)}'
		. '.single-post .story-head h1{font-size:calc(clamp(2rem,4.4vw,3.45rem)*var(--theme-scale)/100)}'
		. '.single-post .entry-content>h2{font-size:calc(clamp(1.54rem,3vw,2.12rem)*var(--theme-scale)/100)}'
		. '.single-post .entry-content>h3{font-size:calc(1.28em*var(--theme-scale)/100)}';
}
add_filter( 'body_class', function ( $classes ) {
	if ( on( 'design' ) ) {
		$classes[] = 'dm-preset-' . sanitize_html_class( settings()['look'] );
	}
	return $classes;
} );
add_action( 'customize_register', function ( $wp ) {
	if ( ! on( 'design' ) ) { return; }
	$wp->add_panel( 'dm_design', [ 'title'=>'Theme Design & Presets','priority'=>25 ] );
	$wp->add_section( 'dm_style', [ 'panel'=>'dm_design','title'=>'Looks and colors','description'=>'Pick your Look first — changing the Look resets colors, heading styles, font, and radius. Click Publish to apply across all tabs.' ] );
	$wp->add_section( 'dm_read', [ 'panel'=>'dm_design','title'=>'Reading and layout' ] );
	foreach ( settings() as $key=>$v ) {
		$id = 'dm_' . $key;
		$wp->add_setting( $id, [ 'default'=>$v,'transport'=>'postMessage','sanitize_callback'=>function ( $value ) use ( $key ) { return validate_design( $key, $value ); } ] );
		if ( 'look' === $key ) {
			$wp->add_control( $id, [ 'type'=>'select','section'=>'dm_style','label'=>'One-click look','choices'=>array_map( fn( $p )=>$p[0], looks() ) ] );
		} elseif ( 'font_pair' === $key ) {
			$wp->add_control( $id, [ 'type'=>'select','section'=>'dm_style','label'=>'Font pairing','choices'=>array_map( fn( $p )=>$p[0], font_pairs() ) ] );
		} elseif ( in_array( $key, [ 'accent','secondary','paper','ink','link' ], true ) ) {
			$labels = [ 'accent'=>'Primary accent','secondary'=>'Secondary accent','paper'=>'Page background','ink'=>'Text color','link'=>'Link color (clear to match accent)' ];
			$wp->add_control( new \WP_Customize_Color_Control( $wp, $id, [ 'section'=>'dm_style','label'=>$labels[ $key ] ] ) );
		} else {
			[ $label,$min,$max,$step ] = sliders()[ $key ];
			$wp->add_control( $id, [ 'type'=>'range','section'=>'dm_read','label'=>$label,'input_attrs'=>compact( 'min','max','step' ) ] );
		}
	}
} );
function custom_script( $dependency ) {
	if ( ! on( 'design' ) ) { return; }
	$ver = (string) ( @filemtime( ROOT . 'assets/js/customizer-preview.js' ) ?: '2.0.0' );
	wp_enqueue_script( 'daymark-design', get_theme_file_uri( 'assets/js/customizer-preview.js' ), [ $dependency ], $ver, true );
	$data = [ 'controls'=>'customize-controls' === $dependency, 'looks'=>looks() ];
	foreach ( array_keys( $data['looks'] ) as $look ) { $data['defaults'][ $look ] = look_defaults( $look ); }
	if ( ! $data['controls'] ) {
		$data['sliders'] = sliders();
		$data['fontPairs'] = font_pairs();
		foreach ( array_keys( $data['looks'] ) as $look ) { $data['tokens'][ $look ] = look_tokens( $look ); }
	}
	wp_add_inline_script( 'daymark-design', 'window.daymarkDesign=' . wp_json_encode( $data ) . ';', 'before' );
}
add_action( 'customize_preview_init', function () { custom_script( 'customize-preview' ); } );
add_action( 'customize_controls_enqueue_scripts', function () { custom_script( 'customize-controls' ); } );
function design_tools() {
	$current = settings();
	$active_look = $current['look'];
	$topics = design_topics();
	$active_topic = (string) get_theme_mod( 'dm_home_topic', 'general' );
	if ( ! isset( $topics[ $active_topic ] ) ) { $active_topic = 'general'; }
	echo '<section class="dm-card">';
	echo '<div class="dm-card-head"><div><h2>Design Looks (12 Presets)</h2><p class="dm-muted">Click any Look to update accent color, page background, display font pairing, and corner radius instantly.</p></div>';
	echo '<a class="button button-primary" href="' . esc_url( admin_url( 'customize.php?autofocus[panel]=dm_design' ) ) . '">Open Live Customizer</a></div>';
	if ( ! on( 'design' ) ) {
		echo '<p class="dm-callout dm-callout--warn">The <strong>Custom design and presets</strong> module is currently off. Enable it in Modules to output your chosen Look on the front end.</p>';
	}
	echo '<div class="dm-looks-grid">';
	foreach ( looks() as $slug => $p ) {
		[ $label, $accent, $secondary, $paper, $surface, $font, $radius ] = $p;
		$is_active = $slug === $active_look;
		echo '<article class="dm-look-card' . ( $is_active ? ' is-active' : '' ) . '" style="--lk-paper:' . esc_attr( $paper ) . ';--lk-surface:' . esc_attr( $surface ) . ';--lk-accent:' . esc_attr( $accent ) . ';--lk-secondary:' . esc_attr( $secondary ) . ';--lk-radius:' . absint( $radius ) . 'px">';
		echo '<div class="dm-look-sample" aria-hidden="true">';
		echo '<span class="dm-look-kicker">Featured Guide</span>';
		echo '<strong style="font-family:' . esc_attr( $font ) . '">Aa · Editorial Title</strong>';
		echo '<div class="dm-look-swatches">';
		foreach ( [ $paper => 'Paper', $surface => 'Surface', $accent => 'Accent', $secondary => 'Secondary' ] as $hex => $role ) {
			echo '<span title="' . esc_attr( $role . ' ' . $hex ) . '" style="background:' . esc_attr( $hex ) . '"></span>';
		}
		echo '</div></div>';
		echo '<div class="dm-look-meta"><div><h3>' . esc_html( $label ) . '</h3><span class="dm-muted">' . absint( $radius ) . 'px radius</span></div>';
		if ( $is_active ) {
			echo '<span class="dm-pill dm-pill--ok">Active</span>';
		} else {
			echo '<form class="dm-inline-form" method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
			echo '<input type="hidden" name="action" value="daymark_apply_look">';
			echo '<input type="hidden" name="look" value="' . esc_attr( $slug ) . '">';
			wp_nonce_field( 'daymark_apply_look' );
			echo '<button type="submit" class="button button-small">Activate Look</button></form>';
		}
		echo '</div></article>';
	}
	echo '</div></section>';

	echo '<div class="dm-grid-2">';
	echo '<section class="dm-card"><h2>Homepage Topic</h2><p class="dm-muted">Controls homepage section labels and suggested story framing without changing your existing posts or Look.</p>';
	echo '<form class="dm-plain-form" method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
	echo '<input type="hidden" name="action" value="daymark_apply_topic">';
	wp_nonce_field( 'daymark_apply_topic' );
	echo '<p><label class="dm-field-label" for="dm-home-topic">Default homepage topic</label>';
	echo '<select id="dm-home-topic" name="dm_home_topic">';
	foreach ( $topics as $t_key => $t_label ) {
		echo '<option value="' . esc_attr( $t_key ) . '" ' . selected( $active_topic, $t_key, false ) . '>' . esc_html( $t_label ) . '</option>';
	}
	echo '</select></p>';
	echo '<button type="submit" class="button button-primary">Save topic</button></form></section>';

	echo '<section class="dm-card"><h2>Export, Import &amp; Reset</h2><p class="dm-muted">Design tokens only. Subscriber records, ad code, and API credentials are never included.</p>';
	echo '<div class="dm-design-utils">';
	echo '<div class="dm-card-actions">';
	action_button( 'daymark_export', 'Export design JSON', 'secondary' );
	action_button( 'daymark_reset', 'Reset to Clean Neutral', 'secondary' );
	echo '</div>';
	echo '<form class="dm-plain-form dm-import-row" method="post" enctype="multipart/form-data" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
	echo '<input type="hidden" name="action" value="daymark_import">';
	wp_nonce_field( 'daymark_import' );
	echo '<label class="dm-field-label" for="dm-design-file">Import design JSON (max 16 KB)</label>';
	echo '<div class="dm-inline-row"><input id="dm-design-file" type="file" name="design" required accept=".json,application/json">';
	echo '<button type="submit" class="button">Import JSON</button></div></form>';
	echo '</div></section>';
	echo '</div>';
}
add_action( 'admin_post_daymark_apply_look', function () {
	guard( 'daymark_apply_look' );
	if ( ! current_user_can( 'edit_theme_options' ) ) { wp_die( 'Access denied.' ); }
	$look = validate_design( 'look', wp_unslash( $_POST['look'] ?? '' ) );
	if ( null === $look ) { wp_die( 'Invalid design look.' ); }
	$p = looks()[ $look ];
	set_theme_mod( 'dm_look', $look );
	foreach ( look_defaults( $look ) as $key=>$value ) { set_theme_mod( 'dm_' . $key, $value ); }
	audit( 'Design look activated · ' . $p[0] );
	wp_safe_redirect( admin_url( 'admin.php?page=daymark&tab=design&dm_notice=look_applied' ) );
	exit;
} );
add_action( 'admin_post_daymark_apply_topic', function () {
	guard( 'daymark_apply_topic' );
	if ( ! current_user_can( 'edit_theme_options' ) ) { wp_die( 'Access denied.' ); }
	$topic = sanitize_key( wp_unslash( $_POST['dm_home_topic'] ?? '' ) );
	$topics = design_topics();
	if ( ! isset( $topics[ $topic ] ) ) { wp_die( 'Invalid homepage topic.' ); }
	set_theme_mod( 'dm_home_topic', $topic );
	audit( 'Homepage topic changed · ' . $topics[ $topic ] );
	wp_safe_redirect( admin_url( 'admin.php?page=daymark&tab=design&dm_notice=topic_saved' ) );
	exit;
} );
add_action( 'admin_post_daymark_export', function () {
	guard( 'daymark_export' );
	nocache_headers();
	header( 'Content-Type: application/json' );
	header( 'Content-Disposition: attachment; filename="daymark-design.json"' );
	echo wp_json_encode( settings(), JSON_PRETTY_PRINT );
	exit;
} );
function imported_design_values( array $input ) {
	$values = [];
	$imp_look = validate_design( 'look', $input['look'] ?? null );
	if ( null === $imp_look ) { return null; }
	$legacy = look_defaults( $imp_look );
	unset( $legacy['accent'], $legacy['paper'], $legacy['radius'] );
	foreach ( settings() as $k=>$v ) {
		$raw = array_key_exists( $k, $input ) ? $input[ $k ] : ( $legacy[ $k ] ?? null );
		$values[ $k ] = validate_design( $k, $raw );
		if ( null === $values[ $k ] ) { return null; }
	}
	return $values;
}
function change_design( $reset ) {
	guard( $reset ? 'daymark_reset' : 'daymark_import' );
	if ( ! current_user_can( 'edit_theme_options' ) ) { wp_die( 'Access denied.' ); }
	$values = [];
	if ( ! $reset ) {
		$f = $_FILES['design'] ?? [];
		if ( ! isset( $f['tmp_name'] ) || $f['error'] || ! is_uploaded_file( $f['tmp_name'] ) || filesize( $f['tmp_name'] ) > 16384 ) { wp_die( 'Select a valid design file under 16 KB.' ); }
		$input = json_decode( file_get_contents( $f['tmp_name'] ), true );
		if ( ! is_array( $input ) ) { wp_die( 'Invalid JSON.' ); }
		$values = imported_design_values( $input );
		if ( null === $values ) { wp_die( 'Invalid or incomplete Daymark design.' ); }
	}
	foreach ( settings() as $key=>$default ) {
		if ( $reset ) { remove_theme_mod( 'dm_' . $key ); } else { set_theme_mod( 'dm_' . $key, $values[ $key ] ); }
	}
	audit( $reset ? 'Design reset to Clean Neutral' : 'Design JSON imported' );
	wp_safe_redirect( admin_url( 'admin.php?page=daymark&tab=design&dm_notice=' . ( $reset ? 'design_reset' : 'design_imported' ) ) );
	exit;
}
add_action( 'admin_post_daymark_import', function () { change_design( false ); } );
add_action( 'admin_post_daymark_reset', function () { change_design( true ); } );

// Core updates the theme_mods option cache on write. Notify page-cache adapters
// once per site per request, after multi-setting changes.
function design_option_changed( $option, $old, $new ) {
	static $scheduled = [];
	if ( ! str_starts_with( $option, 'theme_mods_' ) || $option !== 'theme_mods_' . get_stylesheet() ) { return; }
	$site = get_current_blog_id();
	if ( isset( $scheduled[ $site ] ) ) { return; }
	foreach ( (array) $old + (array) $new as $key => $_ ) {
		if ( ! str_starts_with( (string) $key, 'dm_' ) || ( $old[ $key ] ?? null ) === ( $new[ $key ] ?? null ) ) { continue; }
		$scheduled[ $site ] = true;
		add_action( 'shutdown', static function () use ( $site ) { do_action( 'daymark_design_changed', $site ); } );
		break;
	}
}
add_action( 'updated_option', __NAMESPACE__ . '\design_option_changed', 10, 3 );
add_action( 'added_option', static function ( $option, $value ) { design_option_changed( $option, [], $value ); }, 10, 2 );
add_action( 'delete_option', static function ( $option ) {
	if ( str_starts_with( $option, 'theme_mods_' ) ) { design_option_changed( $option, get_option( $option ), [] ); }
} );
