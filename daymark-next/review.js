/* Reviewer Mode — local walkthrough, presets, adhesion preview, dock bar & full WP handoff export. */
const REVIEW_STOPS = [
  {
    route: 'bedroom/home', short: 'Overview', kicker: 'Stop 1 of 5 · System',
    title: 'Four editions, one reader system',
    pitch: 'Start on a home page. Each edition has its own audience, visual identity and six-guide library, but shares one predictable reader shell. The Outcome Navigator turns a small library into a guided decision.',
    look: ['Outcome Navigator: two questions update one recommendation live', 'Category filters narrow the six-guide index without a reload', 'Trust band states the editorial promise and start-here path']
  },
  {
    route: 'bedroom/0', short: 'Bedroom', kicker: 'Stop 2 of 5 · Bedroom guide',
    title: 'Interactive room plan with a real takeaway',
    pitch: 'A calm, renter-friendly guide opens with a complete article: hero, TOC, budget planner, ads between sections, walkthrough photos, field note and signup. The planner edits prices, subtracts what readers own and exports a one-page plan.',
    look: ['Hero Pin button opens the 1000 × 1500 Pin studio with Cheat Sheet default', 'Named swatches copy hex codes and reveal LRV % & daylight simulation', '“Take my refresh plan with me” previews, copies or prints the plan', 'Ads sit between complete sections, never inside the tool']
  },
  {
    route: 'recipe/0', short: 'Recipe', kicker: 'Stop 3 of 5 · Recipe guide',
    title: 'A recipe card built for the stove',
    pitch: 'Recipes are the product. Scaling down to 1 serving, US/metric switching, step-scoped ingredient pills, inline timers and the sticky Stove HUD all live in the card, while the takeaway sheet carries scaled amounts into the kitchen.',
    look: ['Yield scales smoothly down to 1 serving (cookies stay at 6)', 'Cook mode shows step-scoped pills, countdown timers & sticky Stove HUD', 'Checklist progress persists locally across reloads', 'Print recipe hides site chrome; takeaway sheet prints cleanly too']
  },
  {
    route: 'prompts/0', short: 'Prompts', kicker: 'Stop 4 of 5 · Prompt guide',
    title: 'Directions, not rewrites',
    pitch: 'Prompt Atelier keeps the original prompt intact while letting readers switch creative directions, model syntax (Universal / Midjourney / Flux) and visual crop reticles with saved variants.',
    look: ['Live visual diff curtain compares Original vs chosen look', 'Model syntax & format toggle cleanly with zero duplicate prose', 'Save up to 6 variants per guide and export them in the prompt card', 'Reset restores the original scene in one tap']
  },
  {
    route: 'coloring/0', short: 'Coloring', kicker: 'Stop 5 of 5 · Coloring printable',
    title: 'A printable that works on screen and on paper',
    pitch: 'Coloring Club lets readers test colors online with tap or keyboard, apply harmony presets, build a 3-page quiet-time stack, download a crisp HiDPI PNG or print multi-page packs.',
    look: ['Canvas fills regions with cached BFS, eraser, harmony presets & keyboard preview', 'Sparse fills persist locally without bloating storage', 'Print blank page and HiDPI PNG downloads keep clean edges', 'Print pack pairs colored canvas, blank outline and stack pages']
  }
];

const REVIEW_PRESETS = [
  ['default', 'Default'],
  ['linen', 'Linen'],
  ['berry', 'Berry'],
  ['indigo', 'Indigo'],
  ['playful', 'Playful']
];

let reviewStop = 0;
let pendingReviewStop = null;
let resetArmed = false;

function reviewScreenKey() {
  return site + '/' + (home ? 'home' : id);
}

function reviewStopForCurrentScreen() {
  if (home) return 0;
  return { bedroom: 1, recipe: 2, prompts: 3, coloring: 4 }[site] ?? 0;
}

function checkSchemaValid() {
  const nodes = document.querySelectorAll('script[type="application/ld+json"]');
  if (!nodes.length) return { ok: false, detail: 'No JSON-LD block detected on current view' };
  let valid = 0;
  for (const node of nodes) {
    try {
      const parsed = JSON.parse(node.textContent || '');
      if (parsed && (parsed['@context'] || Array.isArray(parsed['@graph']))) valid++;
    } catch {
      return { ok: false, detail: 'JSON-LD syntax error detected' };
    }
  }
  return {
    ok: valid === nodes.length && valid > 0,
    detail: valid + ' valid schema.org JSON-LD block' + (valid === 1 ? '' : 's')
  };
}

function checkFtcDisclosure() {
  const node = document.querySelector('.ftc-note, .ftc-disclosure, [data-ftc], .disclosure, [aria-label*="disclosure" i]');
  if (node) return { ok: true, detail: 'Inline FTC disclosure note rendered on page' };
  const bodyText = (by('page')?.textContent || '').toLowerCase();
  const hasCopy = bodyText.includes('affiliate') || bodyText.includes('commission');
  const footerLink = !!document.querySelector('#foot [data-info="affiliate"]');
  return {
    ok: hasCopy || footerLink,
    detail: hasCopy
      ? 'Disclosure copy present in guide body'
      : footerLink
        ? 'Footer Affiliate disclosure link active (inline note shown on affiliate guides)'
        : 'Disclosure link missing'
  };
}

function checkZeroDuplicates() {
  const page = by('page');
  if (!page) return { ok: true, detail: 'No page container' };
  const ids = new Map();
  let dupIds = 0;
  page.querySelectorAll('[id]').forEach(el => {
    const val = el.id;
    if (ids.has(val)) dupIds++;
    else ids.set(val, true);
  });
  const relHrefs = new Set();
  let dupRels = 0;
  page.querySelectorAll('#more a.tile[href]').forEach(a => {
    const h = a.getAttribute('href');
    if (relHrefs.has(h)) dupRels++;
    else relHrefs.add(h);
  });
  const ok = dupIds === 0 && dupRels === 0;
  return {
    ok,
    detail: ok ? '0 duplicate IDs · 0 duplicate discovery cards' : dupIds + ' duplicate IDs · ' + dupRels + ' duplicate cards'
  };
}

function reviewReadiness() {
  const notes = Object.keys(data.reviewNotes || {}).length;
  const photos = by('photos')?.content.querySelectorAll('img[src^="data:image/webp"]').length || 0;
  const resources = (performance.getEntriesByType ? performance.getEntriesByType('resource') : [])
    .filter(entry => /^https?:/i.test(entry.name)).length;
  const csp = document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content || '';
  const selfContained = resources === 0 && photos === 31 &&
    !document.querySelector('script[src], link[rel="stylesheet"]') &&
    csp.includes("default-src 'none'") && csp.includes("connect-src 'none'");
  const toolsReady = ['bedroom', 'recipe', 'prompts', 'coloring'].every(key => typeof ARTIFACT_BUILDERS[key] === 'function') &&
    typeof roomTool === 'function' && typeof foodTool === 'function' &&
    typeof promptTool === 'function' && typeof paintTool === 'function' && typeof pinStudio === 'function';
  const adsReady = typeof ad === 'function' && by('ads') &&
    /Reserved/.test(ad('inline')) && /Reserved 300/.test(ad('sidebar'));
  const fits = document.documentElement.scrollWidth <= window.innerWidth + 1;
  const schema = checkSchemaValid();
  const ftc = checkFtcDisclosure();
  const unique = checkZeroDuplicates();

  return [
    { ok: selfContained, label: 'Self-contained single file', detail: '31 embedded photos · CSP network lock · 0 external requests' },
    { ok: SITE_KEYS.length === 4 && SITE_KEYS.every(key => stories[key]?.length === 6), label: 'Four editions × six guides', detail: '24 article views reachable from the shared shell' },
    { ok: toolsReady, label: 'Tools and takeaways ready', detail: 'Room plan, recipe, prompt studio, coloring canvas and Pin studio' },
    { ok: adsReady, label: 'Ads reserved and toggleable', detail: '728 × 90 / 320 × 250 inline · 300 × 250 sidebar · ads on/off' },
    { ok: fits, label: 'Responsive at this width', detail: window.innerWidth + 'px viewport · no horizontal overflow' },
    { ok: schema.ok, label: 'JSON-LD Schema valid', detail: schema.detail },
    { ok: ftc.ok, label: 'FTC Disclosure active', detail: ftc.detail },
    { ok: unique.ok, label: 'Zero-Duplicate Discovery', detail: unique.detail },
    { ok: true, label: 'Reviewer notes save locally', detail: notes ? notes + ' saved note' + (notes === 1 ? '' : 's') + ' in this browser' : 'Per-screen notes save in this browser only' }
  ];
}

function reviewSummaryText(index) {
  const stop = REVIEW_STOPS[index] || REVIEW_STOPS[0];
  const readiness = reviewReadiness();
  const notes = data.reviewNotes || {};
  const noteKeys = Object.keys(notes);
  return [
    'DAYMARK NEXT — REVIEW SUMMARY',
    'Prototype: self-contained single HTML file · no external requests or trackers',
    'Current screen: #' + reviewScreenKey(),
    'Tour stop: ' + (index + 1) + ' of ' + REVIEW_STOPS.length + ' — ' + stop.title + ' (#' + stop.route + ')',
    '',
    'READINESS (' + readiness.filter(item => item.ok).length + ' / ' + readiness.length + ' ready)',
    ...readiness.map(item => (item.ok ? '[x] ' : '[ ] ') + item.label + ' — ' + item.detail),
    '',
    'TOUR STOPS',
    ...REVIEW_STOPS.map((item, i) => (i === index ? '▶ ' : '  ') + (i + 1) + '. ' + item.title + ' (#' + item.route + ')'),
    '',
    'REVIEWER NOTES',
    ...(noteKeys.length ? noteKeys.map(key => '#' + key + ': ' + notes[key]) : ['No notes saved yet.'])
  ].join('\n');
}

function reviewHandoffHtml() {
  return `<details class="review-handoff">
    <summary>WordPress handoff map <span>Template anatomy, fields, blocks &amp; export</span></summary>
    <div class="review-handoff-body">
      <div class="review-handoff-grid">
        <section>
          <h4>Guide template order</h4>
          <ol class="review-order">
            <li>Header hero: category, guide number, title, deck, author, date, read time, quick facts, hero photo + Pin</li>
            <li>FTC affiliate disclosure block placed above the first commercial link</li>
            <li>Sidebar: sticky TOC, reserved 300 × 250 ad, Next up pick</li>
            <li>Tool stage: room plan / recipe card / prompt studio / coloring studio</li>
            <li>Inline ad → Short version prose<br>→ Walkthrough photos (guide 01 only)<br>→ Field note → Make it work</li>
            <li>Inline ad → Email signup → Author box → 3 related guides</li>
            <li>Footer: About &amp; contact, Affiliate disclosure, Privacy</li>
          </ol>
        </section>
        <section>
          <h4>Dynamic CMS fields</h4>
          <ul class="review-field-list">
            <li><b>Post:</b> title, excerpt/deck, category, featured image + alt, body, author, read time</li>
            <li><b>Guide meta:</b> quick facts, tool block selection + config, field note (headline/body/tip), three make-it-work items</li>
            <li><b>Bedroom:</b> room name, named palette hexes + LRV, budget, shopping items, custom items, styling tasks</li>
            <li><b>Recipe:</b> prep/cook times, yield, unit system, ingredients, steps, cook notes, dish pairings</li>
            <li><b>Prompt:</b> base prompt, looks, formats, model flags, saved variants</li>
            <li><b>Coloring:</b> printable image, style, intro copy, coloring tips, quiet-time stack</li>
            <li><b>Global:</b> brand/preset tokens, signup lead per edition, ads toggle, FTC disclosure &amp; privacy copy</li>
          </ul>
        </section>
        <section>
          <h4>WordPress block mapping</h4>
          <ul class="review-field-list">
            <li><b>Hero:</b> core Group + Columns; title/excerpt via Post Title/Excerpt blocks</li>
            <li><b>FTC Disclosure:</b> top-of-post Notice pattern injected above first commercial link</li>
            <li><b>TOC:</b> reusable pattern with anchor links; skip when no headings</li>
            <li><b>Tool stage:</b> per-edition custom block or shortcode mounting the vanilla JS module</li>
            <li><b>Ads:</b> reusable Ad Slot pattern with reserved min-height; toggle via body class</li>
            <li><b>Field note / Make it work / Signup:</b> styled Group patterns + form block</li>
            <li><b>Related:</b> Query Loop (3 posts, exclude current); footer info as template parts</li>
          </ul>
        </section>
        <section>
          <h4>Conversion notes</h4>
          <ul class="review-field-list">
            <li>Keep tool JS/CSS namespaced; persist under unified daymark-review-v3 schema.</li>
            <li>Production signup and Pin upload need real endpoints; this prototype sends nothing.</li>
            <li>Pasted HTML preview is demo-only; sanitize on the server in production.</li>
            <li>Preserve print styles for recipe card, article page, coloring sheet and multi-page artifact packs.</li>
          </ul>
        </section>
      </div>
      <div class="review-handoff-actions">
        <button type="button" class="outline" data-review-export>Download content JSON</button>
        <span>Exports stories, alt text, field notes, tool datasets, presets and WP block notes.</span>
      </div>
    </div>
  </details>`;
}

function activePresetValue() {
  return (data && data.prefs && data.prefs.preset) || document.body.dataset.preset || document.documentElement.dataset.preset || 'default';
}

function isAdhesionPreviewOn() {
  return document.body.classList.contains('adhesion-preview') || document.body.classList.contains('has-adhesion');
}

function reviewPanelHtml(index) {
  const stop = REVIEW_STOPS[index] || REVIEW_STOPS[0];
  const readiness = reviewReadiness();
  const readyCount = readiness.filter(item => item.ok).length;
  const screen = reviewScreenKey();
  const notes = data.reviewNotes || {};
  const noteKeys = Object.keys(notes);
  const others = noteKeys.filter(key => key !== screen);
  const preset = activePresetValue();
  const adhOn = isAdhesionPreviewOn();
  const stops = REVIEW_STOPS.map((item, i) => `<button type="button" data-review-stop="${i}" class="${i === index ? 'active' : ''}" ${i === index ? 'aria-current="step"' : ''}>
      <span>${i + 1}</span>${escapeText(item.short)}</button>`).join('');

  return `<div class="review-panel" data-review-active="${index}" data-review-screen="${escapeText(screen)}">
    <div class="review-topline">
      <div>
        <span class="review-eyebrow">Local review companion</span>
        <p class="mini">Screen <code>#${escapeText(screen)}</code> · selections stay on this device. Notes and state stay in this browser.</p>
      </div>
      <div class="review-top-actions">
        <button type="button" class="outline" data-review-dock>Dock tour bar</button>
        <button type="button" class="outline" data-review-summary>Copy summary</button>
        <button type="button" class="btn" data-review-present>Present mode</button>
      </div>
    </div>

    <section class="review-section review-controls-bar" aria-label="Preview controls">
      <div class="review-head"><span class="kicker">Visual preset</span><span class="review-count">Decoupled from edition</span></div>
      <div class="review-presets" role="group" aria-label="Switch visual preset">
        ${REVIEW_PRESETS.map(([val, lbl]) => `<button type="button" data-review-preset="${val}" aria-pressed="${preset === val}">${lbl}</button>`).join('')}
      </div>
      <div class="review-util-row">
        <button type="button" class="outline" data-review-adhesion aria-pressed="${adhOn}">${adhOn ? 'Adhesion preview: on' : 'Mobile adhesion preview'}</button>
        ${resetArmed
          ? `<span class="review-reset-confirm" role="alert">
              <button type="button" class="btn" data-review-reset-demo>Confirm reset?</button>
              <button type="button" class="outline" data-review-reset-cancel>Cancel</button>
            </span>`
          : `<button type="button" class="outline" data-review-reset-demo>Reset demo data</button>`
        }
      </div>
    </section>

    <section class="review-section" aria-labelledby="review-tour-title">
      <div class="review-head"><span class="kicker">Guided tour</span><span class="review-count">${index + 1} / ${REVIEW_STOPS.length}</span></div>
      <div class="review-stops" role="group" aria-label="Tour stops">${stops}</div>
      <article class="review-stop-card">
        <span class="review-kicker">${escapeText(stop.kicker)}</span>
        <h3 id="review-tour-title">${escapeText(stop.title)}</h3>
        <p>${escapeText(stop.pitch)}</p>
        <ul>${stop.look.map(item => '<li>' + escapeText(item) + '</li>').join('')}</ul>
        <div class="review-stop-nav">
          <button type="button" class="outline" data-review-step="-1" ${index === 0 ? 'disabled' : ''}>← Previous</button>
          <code>#${stop.route}</code>
          <button type="button" class="btn" data-review-step="1" ${index === REVIEW_STOPS.length - 1 ? 'disabled' : ''}>Next stop →</button>
        </div>
      </article>
    </section>

    <section class="review-section" aria-labelledby="review-checks-title">
      <div class="review-head"><span class="kicker">Readiness checklist</span><span class="review-count">${readyCount} / ${readiness.length} ready</span></div>
      <h3 id="review-checks-title" class="sr-only">Readiness checklist</h3>
      <ul class="review-checks">${readiness.map(item => `<li class="${item.ok ? 'is-ok' : 'is-warn'}">
        <span aria-hidden="true">${item.ok ? '✓' : '!'}</span>
        <div><b>${escapeText(item.label)}</b><small>${escapeText(item.detail)}</small></div>
      </li>`).join('')}</ul>
    </section>

    <section class="review-section" aria-labelledby="review-notes-title">
      <div class="review-head"><span class="kicker">Notes for this screen</span><span class="review-count" id="review-note-status">${noteKeys.length ? noteKeys.length + ' note' + (noteKeys.length === 1 ? '' : 's') + ' saved' : 'Saved locally as you type'}</span></div>
      <h3 id="review-notes-title" class="sr-only">Reviewer note for this screen</h3>
      <label class="sr-only" for="review-note">Note for #${escapeText(screen)}</label>
      <textarea id="review-note" rows="3" placeholder="What should change or be approved on this screen?">${escapeText(notes[screen] || '')}</textarea>
      <div class="review-note-actions">
        <button type="button" class="outline" data-review-save>Save note</button>
        <span class="mini">Stored under <code>reviewNotes.${escapeText(screen)}</code> in localStorage.</span>
      </div>
      ${others.length ? `<div class="review-other-notes"><b>Other saved notes</b>${others.map(key => `<p><code>#${escapeText(key)}</code> ${escapeText(notes[key])}</p>`).join('')}</div>` : ''}
    </section>

    <section class="review-section" aria-labelledby="review-handoff-title">
      <div class="review-head"><span class="kicker">Approval record</span><span class="review-count">WordPress blueprint</span></div>
      <h3 id="review-handoff-title" class="sr-only">WordPress handoff map</h3>
      ${reviewHandoffHtml()}
    </section>
  </div>`;
}

function updateDockBar(index) {
  let dock = by('review-dock');
  if (!dock) {
    dock = document.createElement('aside');
    dock.id = 'review-dock';
    dock.setAttribute('aria-label', 'Review tour bar');
    document.body.append(dock);
  }
  const stop = REVIEW_STOPS[index] || REVIEW_STOPS[0];
  dock.innerHTML = `<button type="button" data-review-step="-1" ${index === 0 ? 'disabled' : ''} aria-label="Previous stop">←</button>
    <span class="review-dock-label"><b>${index + 1}/${REVIEW_STOPS.length}</b> ${escapeText(stop.short)}</span>
    <button type="button" data-review-step="1" ${index === REVIEW_STOPS.length - 1 ? 'disabled' : ''} aria-label="Next stop">→</button>
    <button type="button" class="review-dock-expand" data-review-expand>Expand</button>
    <button type="button" class="review-dock-close" data-review-dock-close aria-label="Close tour bar">×</button>`;
}

function closeDockBar() {
  const dock = by('review-dock');
  if (dock) dock.remove();
}

function openReview(index = reviewStopForCurrentScreen()) {
  resetArmed = false;
  closeDockBar();
  reviewStop = Math.max(0, Math.min(REVIEW_STOPS.length - 1, index));
  modal('Reviewer mode', reviewPanelHtml(reviewStop));
}

function reviewerGo(index, reopenModal = true) {
  const next = Math.max(0, Math.min(REVIEW_STOPS.length - 1, index));
  reviewStop = next;
  const target = '#' + REVIEW_STOPS[next].route;
  if (location.hash === target) {
    render();
    if (reopenModal) openReview(next);
    else updateDockBar(next);
    return;
  }
  pendingReviewStop = { index: next, reopenModal };
  location.hash = target;
}

function enterPresent() {
  closeDockBar();
  if (by('panel').open) by('panel').close();
  document.documentElement.classList.add('present');
  by('present-exit').hidden = false;
  const isTouch = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || window.innerWidth <= 760;
  notify(isTouch ? 'Present mode on — tap Exit present' : 'Present mode on — press Esc to exit');
}

function exitPresent() {
  document.documentElement.classList.remove('present');
  by('present-exit').hidden = true;
  notify('Present mode off');
}

function saveReviewNote(field, announce = false) {
  if (!field) return;
  const noteKey = reviewScreenKey();
  const value = field.value.trim();
  if (value) {
    data.reviewNotes = data.reviewNotes || {};
    data.reviewNotes[noteKey] = value;
  } else if (data.reviewNotes) {
    delete data.reviewNotes[noteKey];
    if (!Object.keys(data.reviewNotes).length) delete data.reviewNotes;
  }
  persist();
  const count = Object.keys(data.reviewNotes || {}).length;
  const status = by('review-note-status');
  if (status) status.textContent = 'Saved for #' + noteKey + ' · ' + count + ' total';
  if (announce) notify(value ? 'Review note saved on this device' : 'Review note cleared');
}

function collectCssPresetTokens() {
  const keys = ['--paper', '--soft', '--ink', '--muted', '--accent', '--accent-2', '--line', '--display', '--ui'];
  const target = document.body;
  const prev = target.dataset.preset || '';
  const snapshot = {};
  REVIEW_PRESETS.forEach(([val]) => {
    if (val === 'default') delete target.dataset.preset;
    else target.dataset.preset = val;
    const cs = getComputedStyle(target);
    const tokens = {};
    keys.forEach(k => { tokens[k] = cs.getPropertyValue(k).trim(); });
    snapshot[val] = tokens;
  });
  if (prev) target.dataset.preset = prev;
  else delete target.dataset.preset;
  return snapshot;
}

function downloadHandoffJson() {
  const payload = {
    generated: new Date().toISOString(),
    prototype: 'Daymark Next v2.0',
    schema: 'daymark-review-v3',
    note: 'Complete local prototype export for WordPress theme conversion.',
    sites,
    content: stories,
    alt: ALT,
    notes: NOTES,
    copy: SITE_COPY,
    authors: typeof AUTHORS !== 'undefined' ? AUTHORS : null,
    walkthroughs: typeof WALKTHROUGHS !== 'undefined' ? WALKTHROUGHS : null,
    coloringCopy: typeof COLORING_COPY !== 'undefined' ? COLORING_COPY : null,
    recipeNotes: typeof RECIPE_NOTES !== 'undefined' ? RECIPE_NOTES : null,
    proofSpecs: typeof PROOF_SPECS !== 'undefined' ? PROOF_SPECS : null,
    pairings: typeof PAIRINGS !== 'undefined' ? PAIRINGS : null,
    tripwires: typeof TRIPWIRES !== 'undefined' ? TRIPWIRES : null,
    diagnostics: typeof DIAGNOSTICS !== 'undefined' ? DIAGNOSTICS : null,
    navigator: typeof NAVIGATOR !== 'undefined' ? NAVIGATOR : null,
    roomPlans: typeof getRoomData === 'function' ? getRoomData() : (typeof roomSheet === 'function' ? [0, 1, 2, 3, 4, 5].map(i => roomSheet(i)) : []),
    recipes: typeof getRecipeData === 'function' ? getRecipeData() : [],
    prompts: typeof getPromptData === 'function' ? getPromptData() : [],
    cssPresets: collectCssPresetTokens(),
    wpBlockMapping: {
      ftcDisclosure: 'Render FTC affiliate disclosure notice block ABOVE the first commercial/affiliate link inside every guide.',
      schemaJsonLd: 'Output Article / Recipe / HowTo JSON-LD via wp_head hook synced with custom fields.',
      storageMigration: 'Map daymark-review-v3 localStorage keys (prefs, tools, clips, tray, completed) into user-meta or REST endpoint.',
      toolMounts: {
        bedroom: 'Custom block daymark/room-plan mounting room.js module',
        recipe: 'Custom block daymark/recipe-card mounting food.js module + Wake Lock HUD',
        prompts: 'Custom block daymark/prompt-studio mounting prompt.js module',
        coloring: 'Custom block daymark/coloring-studio mounting paint.js module'
      },
      ads: 'Reserved min-height ad slot patterns (inline 728x90 / 320x250, sidebar 300x250, optional mobile adhesion).',
      print: 'Preserve @media print stylesheets for recipe cards, blank coloring sheets, and multi-page .artifact-pack-page packs.'
    },
    review: {
      readiness: reviewReadiness(),
      stops: REVIEW_STOPS,
      notes: data.reviewNotes || {}
    }
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'daymark-next-handoff.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  notify('Complete WordPress handoff JSON prepared');
}

document.addEventListener('click', e => {
  if (e.target.closest('#review-launcher')) {
    openReview(reviewStopForCurrentScreen());
    return;
  }
  if (e.target.closest('#present-exit')) {
    exitPresent();
    return;
  }
  if (e.target.closest('[data-review-dock]')) {
    if (by('panel').open) by('panel').close();
    updateDockBar(reviewStop);
    return;
  }
  if (e.target.closest('[data-review-expand]')) {
    openReview(reviewStop);
    return;
  }
  if (e.target.closest('[data-review-dock-close]')) {
    closeDockBar();
    return;
  }
  const presetBtn = e.target.closest('[data-review-preset]');
  if (presetBtn) {
    const p = presetBtn.dataset.reviewPreset;
    if (typeof setPreset === 'function') {
      setPreset(p === 'default' ? null : p);
    } else {
      if (p === 'default') delete document.body.dataset.preset;
      else document.body.dataset.preset = p;
      data.prefs = data.prefs || {};
      data.prefs.preset = p === 'default' ? null : p;
      persist();
    }
    const panel = document.querySelector('.review-panel');
    if (panel) {
      panel.querySelectorAll('[data-review-preset]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.reviewPreset === p)));
    }
    notify('Visual preset: ' + p);
    return;
  }
  if (e.target.closest('[data-review-adhesion]')) {
    const next = !isAdhesionPreviewOn();
    if (typeof setAdhesion === 'function') {
      setAdhesion(next);
    } else {
      document.body.classList.toggle('adhesion-preview', next);
      document.body.classList.toggle('has-adhesion', next);
      data.prefs = data.prefs || {};
      data.prefs.adhesionDismissed = !next;
      persist();
    }
    const btn = e.target.closest('[data-review-adhesion]');
    btn.setAttribute('aria-pressed', String(next));
    btn.textContent = next ? 'Adhesion preview: on' : 'Mobile adhesion preview';
    return;
  }
  if (e.target.closest('[data-review-reset-cancel]')) {
    resetArmed = false;
    modal('Reviewer mode', reviewPanelHtml(reviewStop));
    return;
  }
  if (e.target.closest('[data-review-reset-demo]')) {
    if (!resetArmed) {
      resetArmed = true;
      modal('Reviewer mode', reviewPanelHtml(reviewStop));
      return;
    }
    resetArmed = false;
    if (typeof resetDemoData === 'function') {
      resetDemoData();
    } else {
      try {
        localStorage.removeItem('daymark-review-v3');
        localStorage.removeItem('daymark-review-v2');
      } catch {}
      data = {};
      if (by('panel').open) by('panel').close();
      render();
      notify('Demo data cleared');
    }
    return;
  }
  const stop = e.target.closest('[data-review-stop]');
  if (stop) {
    reviewerGo(Number(stop.dataset.reviewStop), true);
    return;
  }
  const step = e.target.closest('[data-review-step]');
  if (step) {
    const fromDock = !!step.closest('#review-dock');
    reviewerGo(reviewStop + Number(step.dataset.reviewStep), !fromDock);
    return;
  }
  if (e.target.closest('[data-review-present]')) {
    enterPresent();
    return;
  }
  if (e.target.closest('[data-review-save]')) {
    saveReviewNote(by('review-note'), true);
    return;
  }
  if (e.target.closest('[data-review-summary]')) {
    copy(reviewSummaryText(reviewStop));
    return;
  }
  if (e.target.closest('[data-review-export]')) {
    downloadHandoffJson();
  }
});

document.addEventListener('input', e => {
  if (e.target.id === 'review-note') saveReviewNote(e.target, false);
});

window.addEventListener('hashchange', () => {
  if (pendingReviewStop === null) return;
  const req = pendingReviewStop;
  pendingReviewStop = null;
  // Wait cleanly for synchronous hashchange render() to settle before updating modal/dock.
  requestAnimationFrame(() => {
    if (req.reopenModal) {
      if (!by('panel').open) openReview(req.index);
    } else {
      updateDockBar(req.index);
    }
  });
});

window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.documentElement.classList.contains('present')) {
    e.preventDefault();
    exitPresent();
  }
});
