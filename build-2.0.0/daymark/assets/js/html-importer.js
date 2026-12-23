(() => {
  'use strict';
  const titleEl = document.getElementById('dm-imp-title');
  const formatEl = document.getElementById('dm-imp-format');
  const sourceEl = document.getElementById('dm-imp-source');
  const renderEl = document.getElementById('dm-imp-render');
  const blocksEl = document.getElementById('dm-imp-blocks');
  const statsEl = document.getElementById('dm-imp-stats');
  const detectedEl = document.getElementById('dm-imp-detected');
  if (!sourceEl || !renderEl || !blocksEl) return;

  const ALLOWED = new Set('h2 h3 h4 p ul ol li blockquote pre code strong em b i hr br table thead tbody tr th td a'.split(' '));
  const SKIP = new Set('script style svg math iframe object embed form input button textarea select template noscript title head'.split(' '));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const SAMPLES = {
    recipe: {
      title: '15-Minute Garlic Butter Noodles',
      html: '<h1>15-Minute Garlic Butter Noodles</h1>\n<p>Silky savory weeknight noodles with toasted garlic, butter and Parmesan.</p>\n<h2>Ingredients</h2>\n<ul>\n<li>8 oz spaghetti</li>\n<li>3 tbsp unsalted butter</li>\n<li>3 cloves garlic, minced</li>\n<li>½ cup grated Parmesan</li>\n</ul>\n<h2>Steps</h2>\n<p>Boil spaghetti in salted water until al dente for 9 minutes. Reserve half a cup of pasta water.</p>\n<p>Melt butter with garlic for 2 minutes, then toss with noodles, cheese and splash of starchy water.</p>'
    },
    room: {
      title: 'Warm Linen Entryway Corner',
      html: '<h1>Warm Linen Entryway Corner</h1>\n<p>Turn a tight hallway drop zone into a calm oak and rattan nook under $150.</p>\n<h2>Quick Checklist</h2>\n<ul>\n<li>Clear the top shelf completely</li>\n<li>Add a ceramic catchall dish for keys</li>\n<li>Test warm 2700K bulb glow after dusk</li>\n</ul>\n<p>Stick to natural linen, raw oak and one dark bronze accent to keep visual clutter low.</p>'
    },
    prompt: {
      title: 'Sunlit Botanical Greenhouse',
      html: '<h1>Sunlit Botanical Greenhouse</h1>\n<p>A glass Victorian conservatory filled with terracotta pots, trailing ivy, morning mist and golden sunbeams streaming through damp glass panes, 35mm film grain, vertical composition, no text.</p>\n<h2>Variation Notes</h2>\n<p>Try blue hour twilight lighting or switch to a vertical 2:3 Pinterest framing ratio.</p>'
    },
    coloring: {
      title: 'Garden Teapot Coloring Page',
      html: '<h1>Garden Teapot Coloring Page</h1>\n<p>Free printable coloring page with bold clean outlines sized for US Letter paper.</p>\n<h2>Coloring Tips</h2>\n<ul>\n<li>Start with light colored pencils on the largest background shapes</li>\n<li>Layer mint, coral and lemon crayons for warm contrast</li>\n<li>Print at 100% scale on heavyweight paper</li>\n</ul>'
    }
  };

  function escapeWpJson(obj) {
    return JSON.stringify(obj)
      .replaceAll('<', '\\u003c')
      .replaceAll('>', '\\u003e')
      .replaceAll('&', '\\u0026')
      .replaceAll('--', '\\u002d\\u002d');
  }

  function safeHref(raw) {
    try {
      const u = new URL(String(raw || '').trim(), 'https://example.invalid');
      if (u.protocol === 'https:' || u.protocol === 'http:' || u.protocol === 'mailto:') return u.href;
    } catch {}
    return '';
  }

  function detectFormat(title, text) {
    const hay = (title + ' ' + text).toLowerCase();
    if (/\b(ingredients|servings|tbsp|tsp|skillet|preheat|bake|al dente|simmer)\b/.test(hay)) return 'recipe';
    if (/\b(bedroom|nightstand|dresser|duvet|quilt|linen|budget|rattan|oak)\b/.test(hay)) return 'room';
    if (/\b(prompt|aspect ratio|cinematic|depth of field|35mm|composition|macro|2:3|9:16)\b/.test(hay)) return 'prompt';
    if (/\b(coloring page|printable|crayons|colored pencils|outline|us letter|line art)\b/.test(hay)) return 'coloring';
    return 'article';
  }

  function compile() {
    const raw = sourceEl.value.slice(0, 65536);
    if (!raw.trim()) {
      detectedEl.textContent = 'Waiting for HTML';
      renderEl.innerHTML = '<p class="dm-muted">Paste HTML on the left (or click a quick sample button) to inspect the sanitized article preview and block output.</p>';
      blocksEl.textContent = '';
      statsEl.innerHTML = '<span><strong>0</strong> tags stripped</span><span><strong>0</strong> attrs removed</span><span><strong>0</strong> safe links</span><span><strong>0</strong> headings</span>';
      return;
    }
    const stats = { tags: 0, attrs: 0, links: 0, headings: 0 };
    const tmp = document.createElement('template');
    tmp.innerHTML = raw;
    let heading = (titleEl?.value || '').trim();
    const h1 = tmp.content.querySelector('h1');
    if (h1) {
      if (!heading) heading = h1.textContent.trim();
      h1.remove();
    }

    function walk(node) {
      if (node.nodeType === 3) return esc(node.data);
      if (node.nodeType !== 1) return '';
      const tag = node.localName;
      if (SKIP.has(tag)) { stats.tags++; return ''; }
      let attrs = '';
      let hasLink = false;
      if (ALLOWED.has(tag)) {
        for (const a of Array.from(node.attributes)) {
          const n = a.name.toLowerCase();
          if (tag === 'a' && n === 'href') {
            const href = safeHref(a.value);
            if (href) { attrs += ' href="' + esc(href) + '" rel="noopener noreferrer"'; hasLink = true; stats.links++; }
            else stats.attrs++;
          } else if ((tag === 'th' || tag === 'td') && (n === 'colspan' || n === 'rowspan')) {
            attrs += ' ' + n + '="' + Math.min(12, Math.max(1, parseInt(a.value, 10) || 1)) + '"';
          } else {
            stats.attrs++;
          }
        }
      } else if (node.attributes.length) {
        stats.attrs += node.attributes.length;
      }
      if (tag === 'br' || tag === 'hr') return '<' + tag + '>';
      const inner = Array.from(node.childNodes, walk).join('');
      if (!ALLOWED.has(tag) || (tag === 'a' && !hasLink)) { stats.tags++; return inner; }
      if (tag === 'h2' || tag === 'h3' || tag === 'h4') stats.headings++;
      return '<' + tag + attrs + '>' + inner + '</' + tag + '>';
    }

    const clean = Array.from(tmp.content.childNodes, walk).join('').trim();
    const textTmp = document.createElement('template');
    textTmp.innerHTML = clean;
    const plain = (textTmp.content.textContent || '').replace(/\s+/g, ' ').trim();
    const chosen = formatEl?.value || 'auto';
    const format = chosen === 'auto' ? detectFormat(heading, plain) : chosen;

    const labels = { article: 'Standard Article', recipe: 'Recipe Studio', room: 'Room Plan Studio', prompt: 'Prompt Studio', coloring: 'Coloring Studio' };
    detectedEl.textContent = (chosen === 'auto' ? 'Auto: ' : 'Manual: ') + (labels[format] || format);
    statsEl.innerHTML =
      '<span><strong>' + stats.tags + '</strong> tags stripped</span>' +
      '<span><strong>' + stats.attrs + '</strong> attrs removed</span>' +
      '<span><strong>' + stats.links + '</strong> safe links</span>' +
      '<span><strong>' + stats.headings + '</strong> headings</span>';

    renderEl.innerHTML = (heading ? '<h1>' + esc(heading) + '</h1>' : '') +
      (format !== 'article' ? '<div class="dm-imp-badge">+ Will attach native <strong>' + esc(labels[format]) + '</strong> block</div>' : '') +
      clean;

    // Build Gutenberg block preview
    const blocks = [];
    if (format !== 'article') {
      const slug = format === 'room' ? 'room-plan' : format === 'prompt' ? 'prompt-studio' : format === 'coloring' ? 'coloring-studio' : 'recipe';
      const meta = format === 'coloring' ? { title: heading || 'Color This Page', paperSize: 'US Letter · Portrait' } : { title: heading || labels[format] };
      blocks.push('<!-- wp:daymark/' + slug + ' ' + escapeWpJson(meta) + ' /-->');
    }
    for (const child of Array.from(textTmp.content.childNodes)) {
      if (child.nodeType !== 1) continue;
      const t = child.localName;
      if (t === 'h2' || t === 'h3' || t === 'h4') {
        const lvl = Number(t.slice(1));
        const attr = lvl === 2 ? '' : ' ' + escapeWpJson({ level: lvl });
        blocks.push('<!-- wp:heading' + attr + ' -->\n' + child.outerHTML + '\n<!-- /wp:heading -->');
      } else if (t === 'p') blocks.push('<!-- wp:paragraph -->\n' + child.outerHTML + '\n<!-- /wp:paragraph -->');
      else if (t === 'ul' || t === 'ol') {
        const attr = t === 'ol' ? ' ' + escapeWpJson({ ordered: true }) : '';
        blocks.push('<!-- wp:list' + attr + ' -->\n' + child.outerHTML + '\n<!-- /wp:list -->');
      } else if (t === 'blockquote') blocks.push('<!-- wp:quote -->\n' + child.outerHTML + '\n<!-- /wp:quote -->');
      else if (t === 'table') blocks.push('<!-- wp:table -->\n<figure class="wp-block-table">' + child.outerHTML + '</figure>\n<!-- /wp:table -->');
      else blocks.push('<!-- wp:html -->\n' + child.outerHTML + '\n<!-- /wp:html -->');
    }
    blocksEl.textContent = blocks.join('\n\n');
  }

  document.querySelectorAll('[data-imp-sample]').forEach(btn => {
    btn.onclick = () => {
      const s = SAMPLES[btn.dataset.impSample];
      if (!s) return;
      if (titleEl) titleEl.value = s.title;
      sourceEl.value = s.html;
      if (formatEl) formatEl.value = 'auto';
      compile();
    };
  });

  document.querySelectorAll('[data-imp-view]').forEach(btn => {
    btn.onclick = () => {
      const isBlocks = btn.dataset.impView === 'blocks';
      renderEl.hidden = isBlocks;
      blocksEl.hidden = !isBlocks;
      document.querySelectorAll('[data-imp-view]').forEach(b => b.classList.toggle('button-primary', b === btn));
    };
  });

  sourceEl.addEventListener('input', compile);
  titleEl?.addEventListener('input', compile);
  formatEl?.addEventListener('change', compile);
})();
