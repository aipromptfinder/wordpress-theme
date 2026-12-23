<?php
namespace Daymark;
defined( 'ABSPATH' ) || exit;

function importer_formats() {
	return [
		'auto'     => 'Auto-detect',
		'article'  => 'Standard Article',
		'recipe'   => 'Recipe Studio',
		'room'     => 'Room Plan Studio',
		'prompt'   => 'Prompt Studio',
		'coloring' => 'Coloring Studio',
	];
}

function importer_detect_format( $title, $plain ) {
	$hay = strtolower( $title . ' ' . $plain );
	if ( preg_match( '/\b(ingredients|servings|tablespoon|teaspoon|tbsp|tsp|skillet|preheat|bake|al dente|simmer|prep time)\b/', $hay ) ) {
		return 'recipe';
	}
	if ( preg_match( '/\b(bedroom|nightstand|dresser|bedside|duvet|quilt|linen|lamp shade|budget|throw pillow|rattan|oak)\b/', $hay ) ) {
		return 'room';
	}
	if ( preg_match( '/\b(prompt|aspect ratio|cinematic|depth of field|35mm|composition|macro|diorama|photorealistic|2:3|9:16|16:9)\b/', $hay ) ) {
		return 'prompt';
	}
	if ( preg_match( '/\b(coloring page|printable|crayons|colored pencils|outline|us letter|line art)\b/', $hay ) ) {
		return 'coloring';
	}
	return 'article';
}

function importer_allowed_html() {
	return [
		'h2'         => [],
		'h3'         => [],
		'h4'         => [],
		'p'          => [],
		'ul'         => [],
		'ol'         => [],
		'li'         => [],
		'blockquote' => [],
		'pre'        => [],
		'code'       => [],
		'strong'     => [],
		'em'         => [],
		'b'          => [],
		'i'          => [],
		'hr'         => [],
		'br'         => [],
		'table'      => [],
		'thead'      => [],
		'tbody'      => [],
		'tr'         => [],
		'th'         => [ 'colspan' => true, 'rowspan' => true ],
		'td'         => [ 'colspan' => true, 'rowspan' => true ],
		'a'          => [ 'href' => true, 'title' => true ],
	];
}

function importer_block_json( $data ) {
	return str_replace( '--', '\u002d\u002d', (string) wp_json_encode( $data, JSON_HEX_TAG | JSON_HEX_AMP ) );
}

function importer_compile_blocks( $clean_html, $title, $format ) {
	$blocks = [];
	$doc = new \DOMDocument( '1.0', 'UTF-8' );
	$prev = libxml_use_internal_errors( true );
	$doc->loadHTML( '<?xml encoding="utf-8" ?><div id="dm-root">' . $clean_html . '</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD );
	libxml_clear_errors();
	libxml_use_internal_errors( $prev );

	$root = $doc->getElementById( 'dm-root' );
	$list_items = [];
	$paragraphs = [];
	if ( $root ) {
		foreach ( $root->childNodes as $node ) {
			if ( XML_TEXT_NODE === $node->nodeType ) {
				$text = trim( $node->nodeValue );
				if ( '' !== $text ) {
					$paragraphs[] = $text;
					$blocks[] = "<!-- wp:paragraph -->\n<p>" . esc_html( $text ) . "</p>\n<!-- /wp:paragraph -->";
				}
				continue;
			}
			if ( XML_ELEMENT_NODE !== $node->nodeType ) { continue; }
			$tag = strtolower( $node->nodeName );
			$outer = $doc->saveHTML( $node );
			if ( in_array( $tag, [ 'h2', 'h3', 'h4' ], true ) ) {
				$lvl = (int) substr( $tag, 1 );
				$attr = 2 === $lvl ? '' : ' ' . importer_block_json( [ 'level' => $lvl ] );
				$blocks[] = "<!-- wp:heading{$attr} -->\n{$outer}\n<!-- /wp:heading -->";
			} elseif ( 'p' === $tag ) {
				$txt = trim( $node->textContent );
				if ( '' !== $txt ) { $paragraphs[] = $txt; }
				$blocks[] = "<!-- wp:paragraph -->\n{$outer}\n<!-- /wp:paragraph -->";
			} elseif ( 'ul' === $tag || 'ol' === $tag ) {
				foreach ( $node->getElementsByTagName( 'li' ) as $li ) {
					$t = sanitize_text_field( trim( $li->textContent ) );
					if ( '' !== $t ) { $list_items[] = $t; }
				}
				$attr = 'ol' === $tag ? ' ' . importer_block_json( [ 'ordered' => true ] ) : '';
				$blocks[] = "<!-- wp:list{$attr} -->\n{$outer}\n<!-- /wp:list -->";
			} elseif ( 'blockquote' === $tag ) {
				$blocks[] = "<!-- wp:quote -->\n{$outer}\n<!-- /wp:quote -->";
			} elseif ( 'pre' === $tag ) {
				$blocks[] = "<!-- wp:code -->\n{$outer}\n<!-- /wp:code -->";
			} elseif ( 'hr' === $tag ) {
				$blocks[] = "<!-- wp:separator -->\n<hr class=\"wp-block-separator\"/>\n<!-- /wp:separator -->";
			} elseif ( 'table' === $tag ) {
				$blocks[] = "<!-- wp:table -->\n<figure class=\"wp-block-table\">{$outer}</figure>\n<!-- /wp:table -->";
			} else {
				$blocks[] = "<!-- wp:html -->\n{$outer}\n<!-- /wp:html -->";
			}
		}
	}

	// Prepend native interactive studio block tailored to the detected/chosen niche format.
	$studio_block = '';
	if ( 'recipe' === $format ) {
		$ing_lines = implode( "\n", array_slice( $list_items, 0, 12 ) ?: [ '1 cup main ingredient', 'Salt and pepper to taste' ] );
		$steps_json = '';
		$step_source = array_slice( $paragraphs, 0, 3 ) ?: [ 'Prepare the ingredients and follow the directions below.' ];
		foreach ( $step_source as $i => $text ) {
			$steps_json .= "\n\n<!-- wp:daymark/step " . importer_block_json( [ 'label' => 'Step ' . ( $i + 1 ), 'image' => 0, 'instruction' => wp_trim_words( $text, 40 ) ] ) . ' /-->';
		}
		$meta = importer_block_json( [
			'summary'  => wp_trim_words( $paragraphs[0] ?? $title, 22 ),
			'prep'     => '10',
			'cook'     => '20',
			'servings' => '4',
			'course'   => 'Main',
			'cuisine'  => 'Everyday',
		] );
		$studio_block = "<!-- wp:daymark/recipe {$meta} --><!-- wp:daymark/ingredients " . importer_block_json( [ 'lines' => $ing_lines ] ) . " /-->{$steps_json}<!-- /wp:daymark/recipe -->";
	} elseif ( 'room' === $format ) {
		$tasks = implode( "\n", array_slice( $list_items, 0, 6 ) ?: [ 'Clear one main surface.', 'Check natural daylight.', 'Layer one warm textile.' ] );
		$room_meta = importer_block_json( [
			'title'    => $title ?: 'Room Refresh Planner',
			'budget'   => 150,
			'swatches' => "#F7F1E7 | Warm Linen | Walls\n#BFA179 | Raw Oak | Bedding\n#96482A | Terracotta | Accent\n#667255 | Olive Moss | Trim",
			'items'    => "Woven throw | 45\nTable lamp shade | 32\nCeramic tray | 18",
			'tasks'    => $tasks,
		] );
		$studio_block = "<!-- wp:daymark/room-plan {$room_meta} /-->";
	} elseif ( 'prompt' === $format ) {
		$prompt_meta = importer_block_json( [
			'title'        => $title ?: 'Prompt Studio',
			'basePrompt'   => wp_trim_words( $paragraphs[0] ?? $title, 65 ),
			'imageId'      => 0,
			'looks'        => "Golden hour | Warm late afternoon light with soft rim glow. | F2B880 D97B4F 3D2E3C\nCool studio | Crisp editorial overcast light with neutral backdrop. | DCE6EE 7D95AA 24313D",
			'defaultModel' => 'universal',
		] );
		$studio_block = "<!-- wp:daymark/prompt-studio {$prompt_meta} /-->";
	} elseif ( 'coloring' === $format ) {
		$paint_meta = importer_block_json( [
			'title'     => $title ?: 'Color This Page',
			'imageId'   => 0,
			'paperSize' => 'US Letter · Portrait',
		] );
		$studio_block = "<!-- wp:daymark/coloring-studio {$paint_meta} /-->";
	}

	if ( $studio_block ) {
		array_unshift( $blocks, $studio_block );
	}
	return implode( "\n\n", $blocks );
}

function render_importer_tab() {
	if ( ! current_user_can( 'edit_posts' ) ) {
		echo '<section class="dm-card"><p class="dm-callout dm-callout--warn">You need permission to edit posts to use the HTML Importer.</p></section>';
		return;
	}
	$created_id = absint( $_GET['created_post'] ?? 0 );
	if ( $created_id && get_post( $created_id ) ) {
		$edit_url = get_edit_post_link( $created_id, 'raw' ) ?: admin_url( 'post.php?post=' . $created_id . '&action=edit' );
		$preview_url = get_preview_post_link( $created_id ) ?: get_permalink( $created_id );
		echo '<div class="dm-callout dm-callout--ok"><div><strong>Draft post created:</strong> ' . esc_html( get_the_title( $created_id ) ) . ' (#' . absint( $created_id ) . ')</div>';
		echo '<div class="dm-inline-row" style="margin:0"><a class="button button-primary" href="' . esc_url( $edit_url ) . '">Edit in Block Editor →</a><a class="button" href="' . esc_url( $preview_url ) . '" target="_blank" rel="noopener">Preview Draft →</a></div></div>';
	}

	echo '<div class="dm-importer-grid">';
	echo '<form class="dm-card" id="dm-importer-form" method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
	echo '<input type="hidden" name="action" value="daymark_import_html">';
	wp_nonce_field( 'daymark_import_html' );
	echo '<div class="dm-card-head"><div><h2>Paste HTML → WordPress Draft</h2><p class="dm-muted">Paste HTML from ChatGPT, Claude or any editor. Unsafe scripts and tags are stripped automatically, and the matching Daymark studio block is added for you.</p></div></div>';
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-imp-title">Post title</label><input id="dm-imp-title" type="text" name="post_title" placeholder="Auto-detected from first <h1> if left blank"></p>';
	echo '<div class="dm-grid-2">';
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-imp-cat">Category</label>';
	wp_dropdown_categories( [ 'id' => 'dm-imp-cat', 'name' => 'post_category', 'show_option_none' => 'Uncategorized', 'option_none_value' => '0', 'hide_empty' => false ] );
	echo '</p>';
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-imp-format">Niche studio format</label><select id="dm-imp-format" name="dm_format">';
	foreach ( importer_formats() as $k => $lbl ) {
		echo '<option value="' . esc_attr( $k ) . '">' . esc_html( $lbl ) . '</option>';
	}
	echo '</select></p></div>';
	echo '<div class="dm-imp-samples" role="group" aria-label="Load sample HTML">';
	echo '<span class="dm-muted">Quick samples:</span> ';
	echo '<button type="button" class="button button-small" data-imp-sample="recipe">Recipe</button>';
	echo '<button type="button" class="button button-small" data-imp-sample="room">Room Plan</button>';
	echo '<button type="button" class="button button-small" data-imp-sample="prompt">Prompt</button>';
	echo '<button type="button" class="button button-small" data-imp-sample="coloring">Coloring</button>';
	echo '</div>';
	echo '<p class="dm-field"><label class="dm-field-label" for="dm-imp-source">Paste article HTML (max 64 KB)</label><textarea id="dm-imp-source" class="code" name="raw_html" rows="12" required placeholder="<h1>20-Minute Garlic Pasta</h1>&#10;<p>Creamy skillet pasta for busy nights.</p>&#10;<ul><li>8 oz spaghetti</li><li>2 tbsp butter</li></ul>"></textarea></p>';
	echo '<div class="dm-card-actions"><button type="submit" class="button button-primary">Create WordPress Draft Post</button></div>';
	echo '</form>';

	echo '<section class="dm-card dm-imp-preview-card">';
	echo '<div class="dm-card-head"><div><h2>Live Sanitized Preview</h2><p class="dm-muted">Runs locally inside an inert browser template before creating your draft.</p></div><span class="dm-pill dm-pill--info" id="dm-imp-detected">Waiting for HTML</span></div>';
	echo '<div class="dm-imp-stats" id="dm-imp-stats"><span><strong>0</strong> tags stripped</span><span><strong>0</strong> attrs removed</span><span><strong>0</strong> safe links</span><span><strong>0</strong> headings</span></div>';
	echo '<div class="dm-imp-tabs"><button type="button" class="button button-small button-primary" data-imp-view="render">Readable preview</button><button type="button" class="button button-small" data-imp-view="blocks">Gutenberg blocks</button></div>';
	echo '<div id="dm-imp-render" class="dm-imp-render"><p class="dm-muted">Paste HTML on the left (or click a quick sample button) to inspect the sanitized article preview and block output.</p></div>';
	echo '<pre id="dm-imp-blocks" class="dm-imp-blocks" hidden></pre>';
	echo '</section>';
	echo '</div>';
}

add_action( 'admin_post_daymark_import_html', function () {
	if ( 'POST' !== ( $_SERVER['REQUEST_METHOD'] ?? '' ) || ! current_user_can( 'edit_posts' ) ) {
		wp_die( 'Access denied.' );
	}
	check_admin_referer( 'daymark_import_html' );

	$raw_html = (string) wp_unslash( $_POST['raw_html'] ?? '' );
	if ( '' === trim( $raw_html ) || strlen( $raw_html ) > 65536 ) {
		wp_die( 'Provide HTML content between 1 byte and 64 KB.' );
	}

	// Extract first <h1> as title fallback before sanitizing body.
	$title = sanitize_text_field( (string) wp_unslash( $_POST['post_title'] ?? '' ) );
	if ( preg_match( '/<h1[^>]*>(.*?)<\/h1>/is', $raw_html, $m ) ) {
		if ( '' === $title ) {
			$title = sanitize_text_field( wp_strip_all_tags( $m[1] ) );
		}
		$raw_html = preg_replace( '/<h1[^>]*>.*?<\/h1>/is', '', $raw_html, 1 );
	}
	if ( '' === $title ) { $title = 'Imported Draft'; }

	// Strip script/style/iframe contents completely before wp_kses.
	$raw_html = preg_replace( '~<(script|style|iframe|object|embed|svg|math|form)[^>]*>.*?</\1>~is', '', $raw_html );
	$clean_html = wp_kses( $raw_html, importer_allowed_html() );
	$plain_text = wp_strip_all_tags( $clean_html );

	$requested = sanitize_key( (string) wp_unslash( $_POST['dm_format'] ?? 'auto' ) );
	if ( ! isset( importer_formats()[ $requested ] ) ) { $requested = 'auto'; }
	$format = 'auto' === $requested ? importer_detect_format( $title, $plain_text ) : $requested;

	$block_content = importer_compile_blocks( $clean_html, $title, $format );
	$cat_id = absint( $_POST['post_category'] ?? 0 );
	$cats = ( $cat_id && term_exists( $cat_id, 'category' ) ) ? [ $cat_id ] : [];

	$post_id = wp_insert_post( [
		'post_type'     => 'post',
		'post_status'   => 'draft',
		'post_title'    => $title,
		'post_excerpt'  => wp_trim_words( $plain_text, 24 ),
		'post_content'  => wp_slash( $block_content ),
		'post_category' => $cats,
	], true );

	if ( is_wp_error( $post_id ) ) {
		wp_die( esc_html( $post_id->get_error_message() ) );
	}
	audit( 'HTML draft imported (' . $format . ') · #' . $post_id );
	wp_safe_redirect( add_query_arg( [
		'page'         => 'daymark',
		'tab'          => 'importer',
		'dm_notice'    => 'draft_created',
		'created_post' => $post_id,
	], admin_url( 'admin.php' ) ) );
	exit;
} );
