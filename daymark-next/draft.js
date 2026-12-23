/* Paste-HTML-to-Niche-Blocks Compiler for Daymark Next v2.0.
   Strict inert <template> sanitizer, diagnostics, format detection, Daymark .story-grid preview,
   and safe WP 6.x Gutenberg block export. Zero remote fetches or unsafe HTML literals. */

let draft = '';
let draftFormat = 'auto';
const DRAFT_MAX_SOURCE = 50000;

const DRAFT_ALLOWED = new Set(
  'h2 h3 h4 h5 h6 p ul ol li blockquote pre code strong em b i hr br table thead tbody tr th td figure figcaption a'.split(' ')
);
const DRAFT_SKIP = new Set(
  'script style svg math iframe object embed applet base meta link form input button template noscript title head textarea select option optgroup datalist audio video canvas portal frame frameset xmp plaintext'.split(' ')
);
const DRAFT_DROP_ATTRS = new Set(['style', 'class', 'id', 'name', 'ping', 'srcdoc', 'formaction', 'download']);
const DRAFT_FORMATS = [
  ['auto', 'Auto-detect'],
  ['article', 'Standard Article'],
  ['recipe', 'Recipe'],
  ['room', 'Room Plan'],
  ['prompt', 'Prompt']
];

function getDraftState() {
  const saved = data && typeof data.draft === 'object' && data.draft && !Array.isArray(data.draft) ? data.draft : null;
  return {
    title: typeof saved?.title === 'string' ? saved.title : '',
    source: typeof saved?.source === 'string' ? saved.source.slice(0, DRAFT_MAX_SOURCE) : '',
    format: DRAFT_FORMATS.some(([k]) => k === saved?.format) ? saved.format : 'auto'
  };
}

function saveDraftState(titleVal, sourceVal, formatVal) {
  data.draft = {
    title: String(titleVal || '').slice(0, 300),
    source: String(sourceVal || '').slice(0, DRAFT_MAX_SOURCE),
    format: DRAFT_FORMATS.some(([k]) => k === formatVal) ? formatVal : 'auto'
  };
  persist();
}

function sanitizeDraftHref(rawHref) {
  if (typeof rawHref !== 'string') return null;
  const cleaned = rawHref.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!cleaned || cleaned.startsWith('//')) return null;
  if (/^#[\w-]+$/.test(cleaned)) return { href: cleaned, external: false };
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return { href: parsed.href, external: true };
    }
    if (parsed.protocol === 'mailto:') {
      return { href: parsed.href, external: false };
    }
  } catch {
    return null;
  }
  return null;
}

function detectDraftFormat(heading, plainText) {
  const hay = (heading + ' ' + plainText).toLowerCase();
  if (/\b(ingredients|servings|tablespoon|teaspoon|tbsp|tsp|skillet|preheat|bake|al dente|simmer|prep time)\b/.test(hay)) {
    return 'recipe';
  }
  if (/\b(bedroom|nightstand|dresser|bedside|duvet|quilt|linen|lamp shade|budget|throw pillow|rattan|oak)\b/.test(hay)) {
    return 'room';
  }
  if (/\b(prompt|aspect ratio|cinematic|depth of field|35mm|composition|macro|lighting|diorama|photorealistic|2:3|9:16|16:9)\b/.test(hay)) {
    return 'prompt';
  }
  return 'article';
}

function compileDraftHtml(source, titleInput, forcedFormat = 'auto') {
  const capped = String(source || '').slice(0, DRAFT_MAX_SOURCE);
  const stats = { strippedTags: 0, strippedAttrs: 0, safeLinks: 0, stubbedImages: 0 };
  const toc = [];
  const tmp = document.createElement('template');
  tmp.innerHTML = capped;

  // Detect first <h1> even when nested inside <article>, <header>, <section> or <main>.
  let heading = String(titleInput || '').trim();
  const firstH1 = tmp.content.querySelector('h1');
  if (firstH1) {
    const extracted = (firstH1.textContent || '').trim();
    if (!heading || heading === extracted) {
      heading = extracted;
      firstH1.remove();
    }
  }

  function cleanNode(node, depth) {
    if (depth > 32) {
      stats.strippedTags++;
      return '';
    }
    if (node.nodeType === 3) return escapeText(node.data);
    if (node.nodeType !== 1) return '';

    const local = node.localName;
    if (local === 'img') {
      stats.stubbedImages++;
      const alt = (node.getAttribute('alt') || '').trim();
      for (const attr of Array.from(node.attributes)) {
        if (attr.name !== 'alt') stats.strippedAttrs++;
      }
      return '<div class="draft-img-stub" role="note"><span>Image removed for offline preview</span><b>' +
        escapeText(alt || 'Untitled image') + '</b></div>';
    }
    if (DRAFT_SKIP.has(local)) {
      stats.strippedTags++;
      return '';
    }

    const tag = local === 'h1' ? 'h2' : local;
    const isAllowed = DRAFT_ALLOWED.has(tag);

    // Count & strip unsafe attributes on allowed elements.
    let attrOut = '';
    let hasSafeHref = false;
    if (isAllowed) {
      for (const attr of Array.from(node.attributes)) {
        const name = attr.name.toLowerCase();
        if (name.startsWith('on') || DRAFT_DROP_ATTRS.has(name)) {
          stats.strippedAttrs++;
          continue;
        }
        if (tag === 'a' && name === 'href') {
          const safe = sanitizeDraftHref(attr.value);
          if (safe) {
            attrOut += ' href="' + escapeText(safe.href) + '"' +
              (safe.external ? ' target="_blank" rel="noopener noreferrer nofollow"' : '');
            hasSafeHref = true;
            stats.safeLinks++;
          } else {
            stats.strippedAttrs++;
          }
          continue;
        }
        if ((tag === 'th' || tag === 'td') && (name === 'colspan' || name === 'rowspan')) {
          const num = parseInt(attr.value, 10);
          if (Number.isFinite(num) && num >= 1) {
            attrOut += ' ' + name + '="' + Math.min(12, Math.max(1, num)) + '"';
          } else {
            stats.strippedAttrs++;
          }
          continue;
        }
        stats.strippedAttrs++;
      }
    } else if (node.attributes.length) {
      stats.strippedAttrs += node.attributes.length;
    }

    if (tag === 'br' || tag === 'hr') return '<' + tag + '>';

    const inner = Array.from(node.childNodes, child => cleanNode(child, depth + 1)).join('');
    if (!isAllowed || (tag === 'a' && !hasSafeHref)) {
      stats.strippedTags++;
      return inner;
    }
    if (tag === 'h2' || tag === 'h3') {
      const labelTmp = document.createElement('template');
      labelTmp.innerHTML = inner;
      const label = (labelTmp.content.textContent || '').trim();
      if (label) {
        const secId = 'draft-sec-' + (toc.length + 1);
        toc.push([secId, pad(toc.length + 1), label, tag]);
        return '<' + tag + ' id="' + secId + '"' + attrOut + '>' + inner + '</' + tag + '>';
      }
    }
    return '<' + tag + attrOut + '>' + inner + '</' + tag + '>';
  }

  const body = Array.from(tmp.content.childNodes, child => cleanNode(child, 0)).join('').trim();
  const plainTmp = document.createElement('template');
  plainTmp.innerHTML = body;
  const plainText = (plainTmp.content.textContent || '').replace(/\s+/g, ' ').trim();
  const detected = detectDraftFormat(heading, plainText);
  const format = forcedFormat && forcedFormat !== 'auto' ? forcedFormat : detected;

  return { heading: heading || 'Untitled draft', body, plainText, toc, stats, detected, format };
}

function escapeWpCommentJson(obj) {
  return JSON.stringify(obj)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('--', '\\u002d\\u002d');
}

function toGutenbergBlocks(heading, cleanBody) {
  const blocks = [];
  const tmp = document.createElement('template');
  tmp.innerHTML = cleanBody;

  const headingJson = escapeWpCommentJson({ level: 1 });
  blocks.push(`<!-- wp:heading ${headingJson} -->\n<h1>${escapeText(heading)}</h1>\n<!-- /wp:heading -->`);

  for (const node of Array.from(tmp.content.childNodes)) {
    if (node.nodeType === 3) {
      const text = node.data.trim();
      if (text) blocks.push(`<!-- wp:paragraph -->\n<p>${escapeText(text)}</p>\n<!-- /wp:paragraph -->`);
      continue;
    }
    if (node.nodeType !== 1) continue;
    const tag = node.localName;
    const clone = node.cloneNode(true);
    if (tag === 'h2' || tag === 'h3' || tag === 'h4' || tag === 'h5' || tag === 'h6') {
      const level = Number(tag.slice(1));
      clone.removeAttribute('id');
      const attr = level === 2 ? '' : ' ' + escapeWpCommentJson({ level });
      blocks.push(`<!-- wp:heading${attr} -->\n${clone.outerHTML}\n<!-- /wp:heading -->`);
    } else if (tag === 'p') {
      blocks.push(`<!-- wp:paragraph -->\n${clone.outerHTML}\n<!-- /wp:paragraph -->`);
    } else if (tag === 'ul' || tag === 'ol') {
      const attr = tag === 'ol' ? ' ' + escapeWpCommentJson({ ordered: true }) : '';
      blocks.push(`<!-- wp:list${attr} -->\n${clone.outerHTML}\n<!-- /wp:list -->`);
    } else if (tag === 'blockquote') {
      blocks.push(`<!-- wp:quote -->\n${clone.outerHTML}\n<!-- /wp:quote -->`);
    } else if (tag === 'pre') {
      blocks.push(`<!-- wp:code -->\n${clone.outerHTML}\n<!-- /wp:code -->`);
    } else if (tag === 'hr') {
      blocks.push('<!-- wp:separator -->\n<hr class="wp-block-separator"/>\n<!-- /wp:separator -->');
    } else if (tag === 'table') {
      blocks.push(`<!-- wp:table -->\n<figure class="wp-block-table">${clone.outerHTML}</figure>\n<!-- /wp:table -->`);
    } else if (tag === 'div' && clone.classList.contains('draft-img-stub')) {
      blocks.push(`<!-- wp:paragraph -->\n<p>${escapeText(clone.textContent || 'Image placeholder')}</p>\n<!-- /wp:paragraph -->`);
    } else {
      blocks.push(`<!-- wp:html -->\n${clone.outerHTML}\n<!-- /wp:html -->`);
    }
  }
  return blocks.join('\n\n');
}

function draftInteractiveModuleHtml(compiled) {
  if (compiled.format === 'recipe') {
    const tmp = document.createElement('template');
    tmp.innerHTML = compiled.body;
    const listItems = Array.from(tmp.content.querySelectorAll('ul li, ol li'))
      .slice(0, 8)
      .map(li => (li.textContent || '').trim())
      .filter(Boolean);
    return `<section class="draft-module draft-module-recipe" aria-label="Detected recipe block preview">
      <div class="draft-mod-head"><span class="kicker">Compiled block preview · Recipe</span><b>Interactive Recipe Card Ready</b></div>
      <p>Detected <b>${listItems.length || 'editable'}</b> list items suitable for scaling, metric conversion and cook mode in the live theme.</p>
      ${listItems.length ? `<ul class="draft-check-preview">${listItems.slice(0, 5).map(t => `<li><label><input type="checkbox"><span>${escapeText(t)}</span></label></li>`).join('')}</ul>` : ''}
    </section>`;
  }
  if (compiled.format === 'room') {
    return `<section class="draft-module draft-module-room" aria-label="Detected room plan block preview">
      <div class="draft-mod-head"><span class="kicker">Compiled block preview · Room Plan</span><b>Budget &amp; Swatch Module Ready</b></div>
      <p>Your draft maps cleanly to the Daymark Room Plan block: attach color swatches, editable budget lines and a printable styling checklist.</p>
    </section>`;
  }
  if (compiled.format === 'prompt') {
    const snippet = compiled.plainText.slice(0, 260);
    return `<section class="draft-module draft-module-prompt" aria-label="Detected prompt block preview">
      <div class="draft-mod-head"><span class="kicker">Compiled block preview · Prompt Studio</span><b>Copy-Ready Prompt Frame</b></div>
      <p class="draft-prompt-snippet">${escapeText(snippet)}</p>
      <button type="button" class="outline" data-draft-copy-snippet="${escapeText(snippet)}">Copy detected snippet</button>
    </section>`;
  }
  return '';
}

function renderDraftPreview(compiled, formatPref) {
  if (typeof runUnmount === 'function') runUnmount();
  inDraft = true;
  draft = compiled.body;
  draftFormat = formatPref;
  if (typeof hideSlideUp === 'function') hideSlideUp();
  if (typeof syncAdhesion === 'function') syncAdhesion();

  const tocHtml = compiled.toc.length
    ? '<details class="toc" open><summary><span>In this draft</span><i aria-hidden="true"></i></summary><ol>' +
      compiled.toc.map(([target, num, label]) =>
        '<li><a href="#' + target + '" data-scroll="' + target + '"><span>' + num + '</span>' + escapeText(label) + '</a></li>'
      ).join('') + '</ol></details>'
    : '';

  const formatOptions = DRAFT_FORMATS.map(([val, label]) =>
    `<option value="${val}"${val === formatPref ? ' selected' : ''}>${escapeText(label)}${val === 'auto' ? ' (' + compiled.detected + ')' : ''}</option>`
  ).join('');

  const diag = compiled.stats;
  const h1 = '<h1>' + escapeText(compiled.heading) + '</h1>';

  by('page').innerHTML = `<article class="wrap story-wrap dm-draft" data-draft-format="${escapeText(compiled.format)}">
    <div class="dm-draft-bar" role="region" aria-label="Draft preview controls">
      <div class="dm-draft-actions">
        <button type="button" class="outline" data-act="edit">← Edit draft</button>
        <button type="button" class="outline" id="draft-exit">Exit draft</button>
        <label class="dm-draft-format-label">Format
          <select id="draft-format-live" aria-label="Draft block format">${formatOptions}</select>
        </label>
      </div>
      <div class="dm-draft-actions">
        <button type="button" class="outline" id="draft-copy">Copy clean HTML</button>
        <button type="button" class="btn" id="draft-copy-wp">Copy WP Gutenberg blocks</button>
      </div>
    </div>
    <p class="draft-diagnostics" role="status" id="draft-status">
      Local draft · Format: <b>${escapeText(compiled.format)}</b> · Stripped <b>${diag.strippedTags}</b> tag(s), <b>${diag.strippedAttrs}</b> attr(s) · <b>${diag.safeLinks}</b> safe link(s) · <b>${diag.stubbedImages}</b> image stub(s).
    </p>
    <div class="story-grid">
      <aside class="story-aside" aria-label="Draft navigation">
        ${tocHtml}
        <div class="aside-sticky">${ad('sidebar')}</div>
      </aside>
      <div class="story-main">
        <header class="dm-draft-head">
          <span class="kicker">Daymark draft compiler · ${escapeText(compiled.format)}</span>
          ${h1}
        </header>
        ${draftInteractiveModuleHtml(compiled)}
        <div class="article-prose dm-draft-body">${compiled.body}</div>
        ${ad('inline', 'draft-mid')}
      </div>
    </div>
  </article>`;

  const status = by('draft-status');
  by('draft-exit').onclick = () => {
    inDraft = false;
    render();
  };
  by('draft-format-live').onchange = e => {
    const saved = getDraftState();
    const nextFormat = e.target.value;
    saveDraftState(saved.title, saved.source, nextFormat);
    const recompiled = compileDraftHtml(saved.source, saved.title, nextFormat);
    renderDraftPreview(recompiled, nextFormat);
  };
  by('draft-copy').onclick = async () => {
    const html = h1 + '\n' + compiled.body;
    const ok = await copy(html);
    if (ok && status) status.textContent = 'Clean HTML copied to clipboard.';
  };
  by('draft-copy-wp').onclick = async () => {
    const wp = toGutenbergBlocks(compiled.heading, compiled.body);
    const ok = await copy(wp);
    if (ok && status) status.textContent = 'WordPress Gutenberg blocks copied to clipboard.';
  };
  const snippetBtn = document.querySelector('[data-draft-copy-snippet]');
  if (snippetBtn) snippetBtn.onclick = () => copy(snippetBtn.dataset.draftCopySnippet);

  const tocEl = document.querySelector('.dm-draft .toc');
  if (tocEl) tocEl.open = window.matchMedia('(min-width: 1025px)').matches;
  if (typeof updateJsonLd === 'function') updateJsonLd();
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
}

by('paste').onclick = () => {
  const saved = getDraftState();
  const formatOptions = DRAFT_FORMATS.map(([val, label]) =>
    `<option value="${val}"${val === saved.format ? ' selected' : ''}>${escapeText(label)}</option>`
  ).join('');

  modal('Preview an article', `<div class="dm-editor">
    <p class="mini">Semantic headings, lists, tables, blockquotes and safe links stay. Scripts, styles, handlers and media are stripped inside an inert template. Drafts persist locally (max 50,000 chars).</p>
    <div class="dm-editor-row">
      <div>
        <label for="drafttitle">Article title</label>
        <input type="text" id="drafttitle" placeholder="Optional if your HTML includes an H1">
      </div>
      <div>
        <label for="draftformat">Target block format</label>
        <select id="draftformat">${formatOptions}</select>
      </div>
    </div>
    <label for="draft">Article HTML</label>
    <textarea id="draft" spellcheck="false" maxlength="${DRAFT_MAX_SOURCE}" placeholder="Paste article HTML"></textarea>
    <p class="mini" id="draft-error" role="alert"></p>
    <div id="draft-confirm" class="draft-confirm" hidden>
      <span>Replace current editor contents with sample HTML?</span>
      <button type="button" class="outline" id="draft-confirm-yes">Replace</button>
      <button type="button" class="outline" id="draft-confirm-no">Cancel</button>
    </div>
    <div class="dm-draft-actions">
      <button type="button" class="outline" id="draft-sample">Use sample HTML</button>
      <button type="button" class="btn" data-act="preview">Preview draft →</button>
    </div>
  </div>`);

  const source = by('draft');
  const titleEl = by('drafttitle');
  const formatEl = by('draftformat');
  const confirmBox = by('draft-confirm');
  titleEl.value = saved.title;
  source.value = saved.source;
  formatEl.value = saved.format;

  const loadSample = () => {
    titleEl.value = 'A quieter bedside table';
    formatEl.value = 'auto';
    source.value = `<article>
<header><h1>A quieter bedside table</h1></header>
<p>Make room for the things you reach for before sleep using warm linen light and one calm nightstand tray.</p>
<h2>Start with a clear surface</h2>
<ol>
  <li>Move spare books back to the shelf.</li>
  <li>Keep <strong>one small ceramic dish</strong> for glasses and keys.</li>
  <li>Read more in our <a href="https://example.org/nightstand-guide">nightstand lighting notes</a>.</li>
</ol>
<table>
  <thead><tr><th>Item</th><th>Estimate</th></tr></thead>
  <tbody><tr><td>Catchall dish</td><td>$14</td></tr><tr><td>Pleated shade</td><td>$26</td></tr></tbody>
</table>
<blockquote>Leave enough space for a glass of water.</blockquote>
</article>`;
    by('draft-error').textContent = '';
    confirmBox.hidden = true;
    saveDraftState(titleEl.value, source.value, formatEl.value);
    source.focus();
  };

  by('draft-sample').onclick = () => {
    if (source.value || titleEl.value) {
      confirmBox.hidden = false;
      by('draft-confirm-yes').focus();
      return;
    }
    loadSample();
  };
  by('draft-confirm-yes').onclick = loadSample;
  by('draft-confirm-no').onclick = () => {
    confirmBox.hidden = true;
    by('draft-sample').focus();
  };
};

function previewDraft() {
  const source = by('draft').value.slice(0, DRAFT_MAX_SOURCE);
  const titleVal = by('drafttitle').value;
  const formatPref = by('draftformat') ? by('draftformat').value : 'auto';
  const compiled = compileDraftHtml(source, titleVal, formatPref);
  if (!compiled.body.replace(/<[^>]*>|&nbsp;/g, '').trim()) {
    by('draft-error').textContent = 'Add some article text to preview.';
    by('draft').focus();
    return;
  }
  saveDraftState(titleVal, source, formatPref);
  by('panel').close();
  renderDraftPreview(compiled, formatPref);
}

window.getDraftSafeHtml = () => draft;
