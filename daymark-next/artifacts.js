/* Take-it-with-you artifacts: modal preview, copyable plain text, multi-page packs & endowment opt-in. */
let currentArtifact = null;
let artifactTab = 'single';

function artifactSwatches(colors) {
  return '<div class="artifact-swatches">' + colors.map(c => {
    const hex = typeof c === 'string' ? c : c.hex;
    const label = typeof c === 'object' && c.name ? c.name + ' · ' + hex : hex;
    return '<span><i style="background:' + hex + '"></i><code>' + escapeText(label) + '</code></span>';
  }).join('') + '</div>';
}

function getClippedList(docKey) {
  const raw = typeof getClippedNotes === 'function'
    ? getClippedNotes(docKey)
    : (data && data.clips && Array.isArray(data.clips[docKey]) ? data.clips[docKey] : []);
  return raw.map(item => {
    if (item && typeof item === 'object') {
      return {
        headline: String(item.label || item.headline || item.title || 'Clipped note'),
        body: String(item.text || item.body || '')
      };
    }
    const str = String(item || '');
    const m = str.match(/^(bedroom|recipe|prompts|coloring)-([0-5])$/);
    if (m && typeof NOTES !== 'undefined' && NOTES[m[1]]?.[Number(m[2])]) {
      const note = NOTES[m[1]][Number(m[2])];
      return { headline: note.headline, body: note.tip || note.body };
    }
    if ((str === 'field' || str === 'tip') && typeof NOTES !== 'undefined' && NOTES[site]?.[id]) {
      const note = NOTES[site][id];
      return { headline: note.headline, body: str === 'tip' ? note.tip : note.body };
    }
    return { headline: 'Saved note', body: str };
  }).filter(n => n.headline || n.body);
}

function clippedHtmlAndText(docKey) {
  const list = getClippedList(docKey);
  if (!list.length) return { html: '', text: [] };
  return {
    html: `<section class="artifact-block artifact-clips">
      <h4>My clipped field notes <small>${list.length}</small></h4>
      <ul class="artifact-checklist">${list.map(n => `<li><span class="artifact-box is-on">✦</span><span><b>${escapeText(n.headline)}</b>${n.body ? ' — ' + escapeText(n.body) : ''}</span></li>`).join('')}</ul>
    </section>`,
    text: ['', 'MY CLIPPED FIELD NOTES', ...list.map(n => '• ' + n.headline + (n.body ? ' — ' + n.body : ''))]
  };
}

function buildCombinedGroceries(ids) {
  const buckets = new Map();
  ids.forEach(idx => {
    const r = window.foodArtifact(idx);
    r.ingredients.forEach(ing => {
      const unitKey = r.metric && ing.g ? ing.m : (ing.u || 'unit');
      const k = ing.name.toLowerCase().trim() + '|' + unitKey;
      const numeric = r.metric && ing.g ? (ing.g * ing.qty) : (ing.q ? ing.q * ing.qty : 0);
      const entry = buckets.get(k);
      if (entry && numeric > 0 && entry.numeric > 0) {
        entry.numeric += numeric;
        entry.sources.add(r.title);
      } else if (!entry) {
        buckets.set(k, {
          name: ing.name,
          unit: unitKey,
          numeric,
          fallback: ing.value,
          done: !!ing.done,
          sources: new Set([r.title])
        });
      }
    });
  });
  return [...buckets.values()].map(b => {
    let amountLabel = b.fallback;
    if (b.numeric > 0) {
      const rounded = Math.round(b.numeric * 100) / 100;
      const u = b.unit === 'cup' && rounded > 1 ? 'cups' : (b.unit === 'unit' ? '' : b.unit);
      amountLabel = (rounded + ' ' + u).trim();
    }
    return { name: b.name, value: amountLabel, done: b.done, count: b.sources.size };
  });
}

function endowmentHtml(siteKey, pitch) {
  const already = typeof isSignedUp === 'function' ? isSignedUp(siteKey) : !!(data && data.funnel?.[siteKey]?.stage === 'UNLOCKED');
  const trip = (typeof TRIPWIRES !== 'undefined' && TRIPWIRES?.[siteKey]) || {
    cta: 'Peek inside the bonus guide →',
    title: 'Bonus starter kit'
  };
  return `<div class="artifact-optin" data-artifact-site="${siteKey}">
    <div class="artifact-optin-copy">
      <span class="artifact-kicker">Send a copy to your inbox</span>
      <p>${escapeText(pitch)}</p>
    </div>
    <form class="artifact-optin-form" data-artifact-signup ${already ? 'hidden' : ''}>
      <label class="sr-only" for="artifact-email">Email address</label>
      <input id="artifact-email" type="email" inputmode="email" autocomplete="email" placeholder="you@example.com" required>
      <button type="submit" class="btn">Email my copy</button>
    </form>
    <div class="artifact-optin-done" role="status" ${already ? '' : 'hidden'}>
      <span>✓ Ready — nothing left this browser.</span>
      <button type="button" class="text-link" data-artifact-tripwire>${escapeText(trip.cta || 'Look inside →')}</button>
    </div>
  </div>`;
}

const ARTIFACT_BUILDERS = {
  bedroom() {
    const r = roomSheet(id);
    const items = r.allItems || r.items.map(([name], i) => ({
      name, price: r.prices[i], own: !!r.state['own' + i]
    }));
    const done = r.tasks.map((task, i) => ({ task, checked: !!r.state['task' + i] }));
    const zones = (r.activeZones && r.activeZones.length > 1) ? r.activeZones : [];
    const rollupTotal = zones.reduce((sum, z) => sum + roomSheet(z).total, 0);
    const clips = clippedHtmlAndText('bedroom-' + id);

    const text = [
      'MY BEDROOM REFRESH PLAN',
      r.name,
      'Budget ' + r.usd(r.budget) + ' · ' + r.summary,
      '',
      'PALETTE',
      (r.colorMeta ? r.colorMeta.map(c => `${c.name} ${c.hex} (LRV ${c.lrv}%)`) : r.colors).join(' · '),
      '',
      'SHOPPING LIST',
      ...items.map(item => (item.own ? '[x] ' : '[ ] ') + item.name + ' — ' + (item.own ? 'already own' : r.usd(item.price))),
      ...(zones.length > 1 ? [
        '', 'MULTI-ZONE ROLLUP (' + zones.length + ' zones · ' + r.usd(rollupTotal) + ' combined)',
        ...zones.map(z => { const zr = roomSheet(z); return '• ' + zr.name + ' — ' + zr.usd(zr.total) + ' of ' + zr.usd(zr.budget); })
      ] : []),
      '',
      'STYLING CHECKLIST',
      ...done.map(item => (item.checked ? '[x] ' : '[ ] ') + item.task),
      ...clips.text
    ].join('\n');

    const sheet = `<article class="artifact-sheet">
      <header class="artifact-sheet-head">
        <span class="artifact-kicker">Home Bedroom Refresh · Takeaway plan</span>
        <h3>${escapeText(r.name)}</h3>
        <p>${escapeText(r.summary)} · Budget ${escapeText(r.usd(r.budget))}</p>
      </header>
      <section class="artifact-block">
        <h4>Palette</h4>
        ${artifactSwatches(r.colorMeta || r.colors)}
      </section>
      <section class="artifact-block">
        <h4>Shopping list</h4>
        <table class="artifact-table">
          <tbody>${items.map(item => `<tr><td><span class="artifact-box${item.own ? ' is-on' : ''}">${item.own ? '✓' : ''}</span>${escapeText(item.name)}</td><td>${item.own ? 'Already own' : escapeText(r.usd(item.price))}</td></tr>`).join('')}</tbody>
        </table>
      </section>
      ${zones.length > 1 ? `<section class="artifact-block">
        <h4>Multi-zone rollup <small>${r.usd(rollupTotal)} combined</small></h4>
        <table class="artifact-table">
          <tbody>${zones.map(z => { const zr = roomSheet(z); return `<tr><td>${escapeText(zr.name)}</td><td>${escapeText(zr.usd(zr.total))}</td></tr>`; }).join('')}</tbody>
        </table>
      </section>` : ''}
      <section class="artifact-block">
        <h4>Styling checklist <small>${done.filter(item => item.checked).length} / ${done.length} done</small></h4>
        <ul class="artifact-checklist">${done.map(item => `<li><span class="artifact-box${item.checked ? ' is-on' : ''}">${item.checked ? '✓' : ''}</span>${escapeText(item.task)}</li>`).join('')}</ul>
      </section>
      ${clips.html}
    </article>`;

    return {
      kind: 'bedroom',
      title: 'Your refresh plan',
      file: r.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-refresh-plan',
      summary: 'A one-page refresh plan with your palette, shopping list and styling checklist.',
      optinPitch: `Email my ${r.usd(r.total)} ${r.name} plan + reset checklist`,
      text,
      sheet
    };
  },

  recipe() {
    const r = window.foodArtifact(id);
    const trayIds = (r.pairedIds && r.pairedIds.length > 1) ? r.pairedIds : [];
    const combined = trayIds.length > 1 ? buildCombinedGroceries(trayIds) : [];
    const showCombined = trayIds.length > 1 && artifactTab === 'combined';
    const clips = clippedHtmlAndText('recipe-' + id);

    const text = [
      'RECIPE SHEET',
      r.title,
      r.yieldLabel + ' · ' + r.total + ' min total (' + r.prep + ' min prep / ' + r.cook + ' min cook) · ' + r.system + ' measures',
      '',
      'INGREDIENTS',
      ...r.ingredients.map(item => (item.done ? '[x] ' : '[ ] ') + item.value + ' — ' + item.name),
      ...(combined.length ? [
        '', 'COMBINED GROCERY LIST (' + trayIds.length + ' dishes)',
        ...combined.map(item => '[ ] ' + item.value + ' — ' + item.name)
      ] : []),
      '',
      'METHOD',
      ...r.steps.map((step, i) => (i + 1) + '. ' + step.title + ' — ' + step.body),
      ...clips.text
    ].join('\n');

    const tabsHtml = trayIds.length > 1
      ? `<div class="artifact-tabs" role="tablist" aria-label="Recipe sheet view">
          <button type="button" role="tab" data-artifact-tab="single" aria-selected="${!showCombined}">This recipe</button>
          <button type="button" role="tab" data-artifact-tab="combined" aria-selected="${showCombined}">Combined list (${trayIds.length} dishes)</button>
        </div>`
      : '';

    const sheet = showCombined
      ? `<article class="artifact-sheet">
          <header class="artifact-sheet-head">
            <span class="artifact-kicker">Spoon &amp; Skillet · Combined grocery list</span>
            <h3>${trayIds.length} paired dishes</h3>
            <p>${escapeText(trayIds.map(i => stories.recipe[i]?.[1] || '').filter(Boolean).join(' + '))}</p>
          </header>
          <section class="artifact-block">
            <h4>Combined ingredients <small>${escapeText(r.system)} measures</small></h4>
            <ul class="artifact-checklist">${combined.map(item => `<li><span class="artifact-box${item.done ? ' is-on' : ''}">${item.done ? '✓' : ''}</span><span>${escapeText(item.name)} <b>${escapeText(item.value)}</b></span></li>`).join('')}</ul>
          </section>
          ${clips.html}
        </article>`
      : `<article class="artifact-sheet">
          <header class="artifact-sheet-head">
            <span class="artifact-kicker">Spoon &amp; Skillet · Takeaway recipe sheet</span>
            <h3>${escapeText(r.title)}</h3>
            <p>${escapeText(r.yieldLabel)} · ${r.total} min total · ${escapeText(r.system)} measures</p>
          </header>
          <div class="artifact-facts">
            <span><b>${r.prep} min</b> Prep</span>
            <span><b>${r.cook ? r.cook + ' min' : 'No heat'}</b> Cook</span>
            <span><b>${r.total} min</b> Total</span>
          </div>
          <div class="artifact-cols">
            <section class="artifact-block">
              <h4>Ingredients <small>${r.ingredients.filter(item => item.done).length} / ${r.ingredients.length} ready</small></h4>
              <ul class="artifact-checklist">${r.ingredients.map(item => `<li><span class="artifact-box${item.done ? ' is-on' : ''}">${item.done ? '✓' : ''}</span><span>${escapeText(item.name)} <b>${escapeText(item.value)}</b></span></li>`).join('')}</ul>
            </section>
            <section class="artifact-block">
              <h4>Method</h4>
              <ol class="artifact-steps">${r.steps.map((step, i) => `<li${i === r.activeStep ? ' class="is-current"' : ''}><b>${escapeText(step.title)}</b><p>${escapeText(step.body)}</p></li>`).join('')}</ol>
            </section>
          </div>
          ${clips.html}
        </article>`;

    return {
      kind: 'recipe',
      title: 'Your recipe sheet',
      file: r.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-recipe-sheet',
      summary: 'The scaled ingredient list, checklist and full method on one clean sheet.',
      tabsHtml,
      optinPitch: `Email my ${r.yieldLabel} ${r.title} sheet + dinner plan`,
      text,
      sheet
    };
  },

  prompts() {
    const pData = typeof window.getPromptData === 'function' ? window.getPromptData()[id] : null;
    const root = document.querySelector('#tool.ps');
    const field = root ? root.querySelector('#prompt') : null;
    const value = field ? field.value : (pData?.currentState?.composed || story[3]);
    const st = pData?.currentState || {};
    const lookName = st.look > 0 ? pData.looks[st.look - 1]?.name : (root?.querySelector('[data-look][aria-pressed="true"]')?.textContent.trim() || 'Original');
    const frameName = st.frame > 0 ? pData.frames[st.frame]?.name : (root?.querySelector('[data-frame][aria-pressed="true"]')?.textContent.trim() || 'Original');
    const modelName = st.model || 'universal';
    const direction = st.direction || (root?.querySelector('.ps-direction')?.textContent || '').trim();
    const variants = Array.isArray(st.variants) ? st.variants : [];
    const heading = title(site, id);
    const clips = clippedHtmlAndText('prompts-' + id);

    const text = [
      'PROMPT CARD',
      heading,
      'Look: ' + lookName + ' · Format: ' + frameName + ' · Model: ' + modelName + ' · ' + value.length + ' characters',
      '',
      'PROMPT',
      value,
      ...(direction ? ['', 'STUDIO DIRECTION', direction] : []),
      ...(variants.length ? ['', 'SAVED PROMPT PACK', ...variants.map((v, i) => (i + 1) + '. ' + v.label + '\n   ' + v.text)] : []),
      ...clips.text
    ].join('\n');

    const sheet = `<article class="artifact-sheet artifact-prompt">
      <header class="artifact-sheet-head">
        <span class="artifact-kicker">Prompt Atelier · Takeaway prompt card</span>
        <h3>${escapeText(heading)}</h3>
        <p>Look: ${escapeText(lookName)} · Format: ${escapeText(frameName)} · ${escapeText(modelName)} · ${value.length} characters</p>
      </header>
      <section class="artifact-block">
        <h4>Copy-ready prompt</h4>
        <p class="artifact-prompt-text">${escapeText(value)}</p>
      </section>
      ${direction ? `<section class="artifact-block">
        <h4>Studio direction</h4>
        <p class="artifact-note">${escapeText(direction)}</p>
      </section>` : ''}
      ${variants.length ? `<section class="artifact-block">
        <h4>Saved prompt pack <small>${variants.length} saved</small></h4>
        <ul class="artifact-checklist">${variants.map(v => `<li><span class="artifact-box is-on">✦</span><span><b>${escapeText(v.label)}</b><p class="artifact-note">${escapeText(v.text)}</p></span></li>`).join('')}</ul>
      </section>` : ''}
      ${clips.html}
    </article>`;

    return {
      kind: 'prompts',
      title: 'Your prompt card',
      file: 'prompt-' + (id + 1) + '-card',
      summary: 'Your edited prompt, chosen look, format and saved variants on a clean reference card.',
      optinPitch: `Email my ${value.length}-char prompt card + 50 starters`,
      text,
      sheet
    };
  },

  coloring() {
    const cCopy = COLORING_COPY[id];
    const cData = typeof window.getColoringCanvasData === 'function' ? window.getColoringCanvasData() : null;
    const blank = (cData && cData.blankUrl) || img(site + '-' + id);
    const colored = (cData && cData.coloredUrl) || blank;
    const stack = (cData && Array.isArray(cData.stack)) ? cData.stack : [];
    const extraPages = stack.filter(idx => idx !== id);
    const heading = title(site, id);
    const clips = clippedHtmlAndText('coloring-' + id);
    const totalPages = 2 + extraPages.length;

    const text = [
      'COLORING PRINT PACK (' + totalPages + ' pages)',
      heading,
      'Style: ' + cCopy.style,
      'Sheet: ' + site + '-' + id,
      '',
      'INCLUDED PAGES',
      '• Page 1 — Colored version (your current studio canvas)',
      '• Page 2 — Blank outline (clean line art to color by hand)',
      ...extraPages.map((idx, i) => '• Page ' + (i + 3) + ' — ' + (stories.coloring[idx]?.[1] || ('Page ' + (idx + 1)))),
      '',
      'PRINT SETTINGS',
      'US Letter · portrait · Fit to page',
      'Nothing you colored here leaves this browser.',
      ...clips.text
    ].join('\n');

    const sheet = `<article class="artifact-sheet artifact-pack">
      <div class="artifact-pack-page">
        <header class="artifact-sheet-head">
          <span class="artifact-kicker">Coloring Club · Page 1 of ${totalPages}</span>
          <h3>${escapeText(heading)}</h3>
          <p>${escapeText(cCopy.style)} · Colored studio preview</p>
        </header>
        <figure class="artifact-pack-figure">
          <img src="${colored}" alt="Colored version of ${escapeText(heading)}" width="500" height="500">
          <figcaption><b>Colored version</b><span>Your current studio work</span></figcaption>
        </figure>
      </div>
      <div class="artifact-pack-page">
        <header class="artifact-sheet-head">
          <span class="artifact-kicker">Coloring Club · Page 2 of ${totalPages}</span>
          <h3>${escapeText(heading)} — Blank outline</h3>
          <p>US Letter · portrait · Fit to page</p>
        </header>
        <figure class="artifact-pack-figure">
          <img src="${blank}" alt="Blank outline of ${escapeText(heading)}" width="500" height="500">
          <figcaption><b>Blank outline</b><span>Print fresh for crayons, pencils or markers</span></figcaption>
        </figure>
      </div>
      ${extraPages.map((idx, i) => `<div class="artifact-pack-page">
        <header class="artifact-sheet-head">
          <span class="artifact-kicker">Coloring Club · Page ${i + 3} of ${totalPages}</span>
          <h3>${escapeText(stories.coloring[idx]?.[1] || ('Page ' + (idx + 1)))}</h3>
          <p>Quiet-time stack bonus page · US Letter · portrait</p>
        </header>
        <figure class="artifact-pack-figure">
          <img src="${img('coloring-' + idx)}" alt="Blank outline of ${escapeText(stories.coloring[idx]?.[1] || 'Coloring page')}" width="500" height="500">
        </figure>
      </div>`).join('')}
      ${clips.html}
    </article>`;

    return {
      kind: 'coloring',
      title: 'Your coloring print pack',
      file: 'coloring-' + (id + 1) + '-print-pack',
      summary: `A ${totalPages}-page print pack: your colored version, blank outline${extraPages.length ? ' and quiet-time stack' : ''}.`,
      optinPitch: `Email my ${totalPages}-page coloring pack + Friday printables`,
      text,
      sheet
    };
  }
};

function printArtifact() {
  if (!currentArtifact) return;
  document.querySelectorAll('body > .artifact-print').forEach(node => node.remove());
  document.body.classList.remove('printing-artifact');
  const overlay = document.createElement('section');
  overlay.className = 'artifact-print';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML = currentArtifact.sheet;
  document.body.append(overlay);
  document.body.classList.add('printing-artifact');

  let cleaned = false;
  const mq = window.matchMedia ? window.matchMedia('print') : null;
  const panel = by('panel');
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    overlay.remove();
    document.body.classList.remove('printing-artifact');
    window.removeEventListener('afterprint', cleanup);
    if (mq && mq.removeEventListener) mq.removeEventListener('change', onMq);
    if (panel) panel.removeEventListener('close', cleanup);
  };
  const onMq = e => { if (!e.matches) cleanup(); };
  window.addEventListener('afterprint', cleanup, { once: true });
  if (mq && mq.addEventListener) mq.addEventListener('change', onMq);
  if (panel) panel.addEventListener('close', cleanup, { once: true });
  if (typeof onRouteUnmount === 'function') onRouteUnmount(cleanup);
  window.print();
}

function renderArtifactModal() {
  const builder = ARTIFACT_BUILDERS[site];
  if (!builder) return;
  currentArtifact = builder();
  modal(currentArtifact.title, `<div class="artifact-dialog" data-artifact-kind="${currentArtifact.kind}">
    <div class="artifact-toolbar">
      <p class="mini">${escapeText(currentArtifact.summary)} Copy it, or print / save as PDF. Nothing leaves this browser.</p>
      <div class="artifact-actions">
        <button type="button" class="btn" data-artifact-copy>Copy text</button>
        <button type="button" class="outline" data-artifact-print>Print / Save PDF</button>
      </div>
    </div>
    ${currentArtifact.tabsHtml || ''}
    <div class="artifact-preview">${currentArtifact.sheet}</div>
    ${endowmentHtml(site, currentArtifact.optinPitch || 'Get this guide plus weekly ideas in your inbox.')}
  </div>`);
}

function openArtifact() {
  artifactTab = 'single';
  renderArtifactModal();
}

document.addEventListener('submit', e => {
  const form = e.target.closest('form[data-artifact-signup]');
  if (!form) return;
  e.preventDefault();
  const input = form.querySelector('input[type="email"]');
  if (input && !input.checkValidity()) {
    input.reportValidity();
    return;
  }
  const wrap = form.closest('[data-artifact-site]');
  const sKey = wrap ? wrap.dataset.artifactSite : site;
  if (typeof recordSignup === 'function') {
    recordSignup(sKey, 'artifact');
  } else {
    data['signup-' + sKey] = true;
    data.signups = data.signups || {};
    data.signups[sKey] = 'artifact';
    if (typeof persist === 'function') persist();
  }
  form.hidden = true;
  const done = wrap && wrap.querySelector('.artifact-optin-done');
  if (done) done.hidden = false;
  if (typeof notify === 'function') notify('Demo signup complete — no email was stored');
});

document.addEventListener('click', e => {
  if (e.target.closest('[data-artifact]')) {
    openArtifact();
    return;
  }
  const tab = e.target.closest('[data-artifact-tab]');
  if (tab) {
    artifactTab = tab.dataset.artifactTab;
    renderArtifactModal();
    return;
  }
  if (e.target.closest('[data-artifact-copy]')) {
    if (currentArtifact) copy(currentArtifact.text);
    return;
  }
  if (e.target.closest('[data-artifact-print]')) {
    printArtifact();
    return;
  }
  if (e.target.closest('[data-artifact-tripwire]')) {
    if (typeof openThankYouTripwire === 'function') {
      openThankYouTripwire(site);
    } else if (typeof TRIPWIRES !== 'undefined' && TRIPWIRES?.[site]) {
      const tw = TRIPWIRES[site];
      modal(tw.title || 'Look inside', `<div class="info-page"><span class="kicker">Reader preview</span><h3>${escapeText(tw.title || 'Bonus pack')}</h3><p>${escapeText(tw.pitch || tw.body || '')}</p></div>`);
    } else {
      notify('Look-inside preview opens in the live theme');
    }
  }
});
