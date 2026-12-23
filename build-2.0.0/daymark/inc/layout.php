<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

function layout_options() {
	return [
		'header' => [ 'Header and mobile navigation', [
			'header_layout' => [ 'Desktop header', 'inline', [ 'inline'=>'Brand, menu and tools', 'centered'=>'Centered brand with menu below', 'menu_first'=>'Menu before brand' ] ],
			'mobile_menu' => [ 'Mobile menu position', 'below', [ 'below'=>'Below brand', 'above'=>'Above brand' ] ],
			'tool_order' => [ 'Header tools', 'search_first', [ 'search_first'=>'Search then saved stories', 'saved_first'=>'Saved stories then search' ] ],
			'announcement' => [ 'Announcement', '' ],
			'announcement_url' => [ 'Announcement link (optional)', '' ],
			'sticky' => [ 'Keep header visible', 'always', [ 'always'=>'All screens', 'desktop'=>'Desktop only', 'never'=>'Never' ] ],
			'search' => [ 'Show search', true ],
			'logo_height' => [ 'Logo height', '48', [ '36'=>'Compact (36px)', '48'=>'Standard (48px)', '64'=>'Large (64px)' ] ],
		] ],
		'front' => [ 'Homepage sections', [
			'lead_style' => [ 'Featured area', 'mosaic', [ 'mosaic'=>'Lead story and two picks', 'grid'=>'Start with the latest grid' ] ],
			'featured_label' => [ 'Featured eyebrow label (blank uses Editor’s pick)', '' ],
			'latest_title' => [ 'Latest grid heading (blank uses default)', '' ],
			'latest_count' => [ 'Posts shown in homepage grid', 'all', [ 'all'=>'All loaded', '4'=>'4 posts', '6'=>'6 posts', '9'=>'9 posts', '12'=>'12 posts' ] ],
			'show_nav_box' => [ 'Show Outcome Navigator on homepage', true ],
			'filters' => [ 'Show category filters', true ],
			'proof' => [ 'Show editorial promises and Start Here', true ],
			'home_signup' => [ 'Show signup when email is enabled', true ],
		] ],
		'article' => [ 'Single posts', [
			'crumbs' => [ 'Show breadcrumbs', true ],
			'next_story' => [ 'Show Next up and end-of-article recommendation', true ],
		] ],
		'footer' => [ 'Footer', [
			'footer_layout' => [ 'Footer arrangement', 'columns', [ 'columns'=>'Brand, Explore and Information', 'links_first'=>'Links before brand', 'stacked'=>'Centered brand above links' ] ],
			'footer_intro' => [ 'Footer introduction (blank uses site tagline)', '' ],
			'footer_note' => [ 'Text beside copyright', '' ],
			'feed_link' => [ 'Show RSS link', true ],
		] ],
	];
}

function layout_value( $key, $value, $spec ) {
	if ( is_bool( $spec[1] ) ) { return in_array( $value, [ true, 1, '1' ], true ); }
	if ( ! is_string( $value ) ) { return $spec[1]; }
	if ( isset( $spec[2] ) ) { return isset( $spec[2][ $value ] ) ? $value : $spec[1]; }
	return 'announcement_url' === $key ? esc_url_raw( $value, [ 'https', 'http' ] ) : sanitize_text_field( $value );
}

function layout( $key ) {
	static $specs;
	$specs ??= array_merge( ...array_column( layout_options(), 1 ) );
	$spec = $specs[ $key ];
	return on( 'design' ) ? layout_value( $key, get_theme_mod( 'dm_' . $key, $spec[1] ), $spec ) : $spec[1];
}

// Use the same reading order in the diagram, the page and keyboard navigation.
function layout_parts( $choice ) {
	return match ( $choice ) {
		'inline'      => [ 'Brand', 'Menu', 'Tools' ],
		'centered'    => [ 'Brand', 'Tools', 'Menu' ],
		'menu_first'  => [ 'Menu', 'Brand', 'Tools' ],
		'columns', 'stacked' => [ 'Brand', 'Explore', 'Info' ],
		'links_first' => [ 'Explore', 'Info', 'Brand' ],
		default       => [],
	};
}

add_action( 'customize_controls_enqueue_scripts', function () {
	if ( ! on( 'design' ) ) { return; }
	wp_add_inline_style( 'customize-controls', '
		.dm-arrangement label{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:9px;margin:0 0 8px}
		.dm-arrangement input[type=radio]{margin:0}
		.dm-arrangement input:checked+span{border-color:var(--wp-admin-theme-color,#2271b1);box-shadow:0 0 0 1px var(--wp-admin-theme-color,#2271b1)}
		.dm-arrangement input:focus-visible+span{outline:2px solid currentColor;outline-offset:2px}
		.dm-arrangement label>span{padding:8px;border-radius:4px;border:1px solid #c3c4c7;background:#fff;color:#1d2327;font-size:12px}
		.dm-diagram{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-bottom:5px}
		.dm-diagram b{padding:4px 0;text-align:center;font-size:11px;background:#edf1f4;border-radius:2px}
		.dm-diagram-centered b:first-child{grid-column:2}
		.dm-diagram-centered b:last-child,.dm-diagram-stacked b:first-child{grid-column:1/-1}
		.dm-diagram-stacked{grid-template-columns:repeat(2,1fr)}
	' );
} );

add_action( 'customize_register', function ( $wp ) {
	if ( ! on( 'design' ) ) { return; }
	foreach ( layout_options() as $section=>[ $title, $options ] ) {
		$wp->add_section( 'dm_layout_' . $section, [ 'panel'=>'dm_design', 'title'=>$title ] );
		foreach ( $options as $key=>$spec ) {
			$id = 'dm_' . $key;
			$wp->add_setting( $id, [
				'default'=>$spec[1],
				'sanitize_callback'=>static fn( $value ) => layout_value( $key, $value, $spec ),
			] );
			$type = is_bool( $spec[1] ) ? 'checkbox' : ( isset( $spec[2] ) ? 'select' : ( 'announcement_url' === $key ? 'url' : 'text' ) );
			$args = [ 'section'=>'dm_layout_' . $section, 'label'=>$spec[0], 'type'=>$type, 'choices'=>$spec[2] ?? [] ];
			if ( in_array( $key, [ 'header_layout', 'footer_layout' ], true ) ) {
				$args['type'] = 'dm-arrangement';
				$wp->add_control( new class( $wp, $id, $args ) extends \WP_Customize_Control {
					public function render_content() {
						echo '<fieldset class="dm-arrangement"><legend class="customize-control-title">' . esc_html( $this->label ) . '</legend>';
						foreach ( $this->choices as $choice=>$label ) {
							?>
							<label><input type="radio" name="<?php echo esc_attr( $this->id ); ?>" value="<?php echo esc_attr( $choice ); ?>" <?php $this->link(); checked( $this->value(), $choice ); ?>>
							<span><span class="dm-diagram dm-diagram-<?php echo esc_attr( $choice ); ?>" aria-hidden="true"><?php
							foreach ( layout_parts( $choice ) as $part ) { echo '<b>' . esc_html( $part ) . '</b>'; }
							?></span><?php echo esc_html( $label ); ?></span></label>
							<?php
						}
						echo '</fieldset>';
					}
				} );
			} else {
				$wp->add_control( $id, $args );
			}
		}
	}
}, 20 );

add_action( 'wp_enqueue_scripts', function () {
	if ( ! on( 'design' ) ) { return; }
	$css = '';
	if ( 'centered' === layout( 'header_layout' ) ) {
		$css .= '@media(min-width:761px){.mast-row{grid-template-columns:1fr minmax(0,2fr) 1fr;gap:8px;padding-block:10px}.mast-row>:is(.wordmark,.custom-logo-link){grid-column:2;justify-self:center}.mast-tools{justify-self:end}.mast-row .wide-menu{grid-column:1/-1}}';
	} elseif ( 'menu_first' === layout( 'header_layout' ) ) {
		$css .= '@media(min-width:761px){.mast-row{grid-template-columns:minmax(0,1fr) minmax(0,auto) auto}.mast-row .wide-menu,.mast-row .wide-menu ul{justify-content:flex-start}.mast-row>:is(.wordmark,.custom-logo-link){max-width:min(36vw,440px)}}';
	}
	if ( 'above' === layout( 'mobile_menu' ) ) {
		$css .= '.mast .mob-nav{border-top:0;border-bottom:1px solid var(--line);padding-block:6px 4px}';
	}
	if ( 'links_first' === layout( 'footer_layout' ) ) {
		$css .= '@media(min-width:761px){.foot-grid{grid-template-columns:minmax(0,.7fr) minmax(0,.7fr) minmax(0,1.5fr)}}';
	} elseif ( 'stacked' === layout( 'footer_layout' ) ) {
		$css .= '.foot-grid{justify-items:center;text-align:center}.foot-brand{grid-column:1/-1}.foot-col{align-items:center}.foot-brand p{margin-inline:auto}@media(min-width:361px){.foot-grid{grid-template-columns:repeat(2,minmax(0,1fr));max-width:760px}}';
	}
	if ( layout( 'announcement' ) ) {
		$css .= '.dm-announcement{text-align:center;padding:9px 16px;background:var(--ink);color:var(--paper);font:600 .875rem/1.5 var(--ui);overflow-wrap:anywhere}.dm-announcement a{color:inherit}';
	}
	if ( '48' !== layout( 'logo_height' ) ) {
		$css .= '.mast .custom-logo{max-height:' . absint( layout( 'logo_height' ) ) . 'px}';
	}
	if ( 'never' === layout( 'sticky' ) ) { $css .= '.mast{position:relative;top:auto!important}'; }
	if ( 'desktop' === layout( 'sticky' ) ) { $css .= '@media(max-width:1059px){.mast{position:relative;top:auto!important}}'; }
	if ( $css ) { wp_add_inline_style( 'daymark', $css ); }
}, 1100 );
