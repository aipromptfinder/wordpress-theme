/* Prompt Atelier studio — conflict-free composer, model syntax, diff curtain, reticle & variants. */
window.promptTool = (() => {
  const looks = [
    [['Blue hour', 'Replace the sunset with indigo twilight and a single glowing window.', '182546 7474af ffcc86'],
     ['Paper layers', 'Build the meadow and scalloped clouds from cut paper with fine shadows between layers.', '648168 f2bb97 fff3d7']],
    [['Prism light', 'Cast tiny rainbow caustics through the glass onto a cream backdrop.', 'ff9987 ffeaa1 81cbd1'],
     ['Dark velvet', 'Frame the lit petals against black velvet with crisp gold rim light.', '241e31 c45e60 f7ca84']],
    [['Route 66', 'Add a faded roadside diner and a turquoise neon arrow far behind the car.', 'dc674f edc995 57a49e'],
     ['Dust trail', 'Follow the car from behind as a ribbon of ochre dust curls across the asphalt.', '814431 c78d58 f3dcb4']],
    [['Pearl glow', 'Line the arches with mother-of-pearl and let pink reflections ripple across the marble.', '84c6ca f3c3cf fff7ea'],
     ['Deep sea', 'Fade the surface light into midnight blue and trace the gates with glowing jellyfish.', '102748 166989 65e6de']],
    [['Neon rain', 'Layer magenta neon reflections across the puddles and frame a lone clear umbrella.', '262251 e05291 70dbeb'],
     ['Last train', 'Frame a distant elevated train between the roofs, its windows a streak of warm light.', '283554 b05a36 f7c267']],
    [['First snow', 'Dust the pines with torn white paper and press tiny fox tracks into the snow.', '375865 aacbd5 fffaf1'],
     ['Fireflies', 'Pierce the dark paper with pinholes of golden light around the fox.', '253830 849452 ffcb62']]
  ];

  const frames = [
    ['Original', '', '', ''],
    ['Pin · 2:3', 'Use a vertical 2:3 frame with the subject centered and room above it.', '--ar 2:3 --style raw', 'Framed as a vertical 2:3 portrait with balanced headroom above the subject.'],
    ['Square · 1:1', 'Crop to a balanced 1:1 square with clear edges.', '--ar 1:1 --style raw', 'Framed as a balanced 1:1 square composition with clean margins.'],
    ['Story · 9:16', 'Compose vertically at 9:16, keeping key details away from the top and bottom.', '--ar 9:16 --style raw', 'Framed vertically at 9:16, keeping key details inside the central safe zone.']
  ];

  const MODELS = [
    ['universal', 'Universal'],
    ['midjourney', 'Midjourney'],
    ['flux', 'Flux / ChatGPT']
  ];

  // Conflicting lighting/backdrop clauses to strip when applying a new look.
  const LOOK_CONFLICTS = {
    '0-1': [/sunset peach light/gi, /pastel blue sky/gi],
    '0-2': [],
    '1-1': [],
    '1-2': [/sunrise refracting through its petals/gi],
    '2-1': [],
    '2-2': [/low angle/gi],
    '3-1': [],
    '3-2': [/blue sunbeams cutting through turquoise water/gi],
    '4-1': [],
    '4-2': [],
    '5-1': [/peach sun/gi],
    '5-2': [/peach sun/gi]
  };

  const FRAME_CONFLICTS = [/wide composition/gi, /expansive cinematic view/gi];
  const MAX_VARIANTS = 6;
  const LOOK_IMAGES = { '0-1': 'story-detail-0', '0-2': 'story-detail-1' };
  let intentChip = {};
  let splitValues = {};

  function safeIdx(raw) {
    const n = Number(raw);
    return Number.isFinite(n) ? Math.max(0, Math.min(looks.length - 1, Math.floor(n))) : 0;
  }

  function defaultState(n) {
    return {
      base: stories.prompts[n]?.[3] || '',
      look: 0,
      frame: 0,
      model: 'universal',
      touched: false,
      variants: []
    };
  }

  function readPromptState(n) {
    const toolKey = 'prompts-' + n;
    const def = defaultState(n);
    let raw = null;
    if (typeof getToolState === 'function') raw = getToolState(toolKey, def);
    else if (data && data.tools && data.tools[toolKey] && typeof data.tools[toolKey] === 'object') raw = data.tools[toolKey];
    const s = raw ? { ...def, ...raw } : { ...def };
    if (typeof s.base !== 'string') s.base = def.base;
    s.look = Math.max(0, Math.min(2, Number(s.look) || 0));
    s.frame = Math.max(0, Math.min(frames.length - 1, Number(s.frame) || 0));
    s.model = MODELS.some(([m]) => m === s.model) ? s.model : 'universal';
    s.touched = !!s.touched;
    s.variants = Array.isArray(s.variants)
      ? s.variants.slice(0, MAX_VARIANTS).filter(v => v && typeof v.text === 'string')
      : [];
    return s;
  }

  function writePromptState(n, next) {
    const toolKey = 'prompts-' + n;
    const clean = {
      base: next.base,
      look: next.look,
      frame: next.frame,
      model: next.model,
      touched: !!next.touched,
      variants: Array.isArray(next.variants) ? next.variants.slice(0, MAX_VARIANTS) : []
    };
    if (typeof setToolState === 'function') setToolState(toolKey, clean);
    else {
      data.tools = data.tools || {};
      data.tools[toolKey] = clean;
      if (typeof persist === 'function') persist();
    }
  }

  function cleanCommas(text) {
    return text
      .replace(/\s*,\s*,+/g, ',')
      .replace(/^\s*,\s*/g, '')
      .replace(/\s*,\s*\./g, '.')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  function stripPatterns(base, patterns) {
    let out = base;
    for (const rx of patterns) {
      out = out.replace(new RegExp(',?\\s*' + rx.source, rx.flags), '');
    }
    return cleanCommas(out);
  }

  function stripKnownSuffixes(text, n) {
    let out = text.trim();
    const candidates = [
      ...looks[n].map(([, d]) => d),
      ...frames.slice(1).map(f => f[1]),
      ...frames.slice(1).map(f => f[2]),
      ...frames.slice(1).map(f => f[3]),
      '--style raw'
    ].filter(Boolean).sort((a, b) => b.length - a.length);
    let changed = true;
    while (changed) {
      changed = false;
      for (const frag of candidates) {
        if (out.endsWith(frag)) {
          out = out.slice(0, -frag.length).trimEnd();
          changed = true;
        }
      }
    }
    return out;
  }

  function composeDirection(n, lookIdx, frameIdx, model) {
    const lookText = lookIdx > 0 ? (looks[n][lookIdx - 1]?.[1] || '') : '';
    let framePart = '';
    if (model === 'midjourney') {
      framePart = frameIdx > 0 ? frames[frameIdx][2] : '--style raw';
    } else if (model === 'flux') {
      framePart = frameIdx > 0 ? frames[frameIdx][3] : '';
    } else {
      framePart = frameIdx > 0 ? frames[frameIdx][1] : '';
    }
    return { lookText, framePart, combined: [lookText, framePart].filter(Boolean).join(' ') };
  }

  function composePrompt(n, s) {
    let base = (s.base || '').trim();
    if (s.look > 0) base = stripPatterns(base, LOOK_CONFLICTS[`${n}-${s.look}`] || []);
    if (s.frame > 0) base = stripPatterns(base, FRAME_CONFLICTS);
    const dir = composeDirection(n, s.look, s.frame, s.model);
    const full = [base, dir.lookText, dir.framePart].filter(Boolean).join(' ');
    return { full, direction: dir.combined, baseClean: base };
  }

  function applyPendingIntent(n) {
    const toolKey = 'prompts-' + n;
    const intent = typeof consumeIntent === 'function' ? consumeIntent(toolKey) : null;
    if (!intent || typeof intent !== 'object') return;
    const s = readPromptState(n);
    const labels = [];
    let changed = false;
    if (typeof intent.look === 'number' && intent.look >= 0 && intent.look <= 2) {
      s.look = intent.look;
      changed = true;
      labels.push(intent.look === 0 ? 'Original' : looks[n][intent.look - 1][0]);
    }
    if (typeof intent.frame === 'number' && intent.frame >= 0 && intent.frame < frames.length) {
      s.frame = intent.frame;
      changed = true;
      labels.push(frames[intent.frame][0]);
    }
    if (typeof intent.model === 'string' && MODELS.some(([m]) => m === intent.model)) {
      s.model = intent.model;
      changed = true;
      labels.push(MODELS.find(([m]) => m === intent.model)[1]);
    }
    if (changed) {
      writePromptState(n, s);
      intentChip[n] = labels.join(' · ');
    }
  }

  function choicesHtml(name, items, activeIdx) {
    return items.map(([label, , colors], i) =>
      `<button type="button" data-${name}="${i}" aria-pressed="${i === activeIdx}">${name === 'look' && colors
        ? `<span aria-hidden="true">${colors.split(' ').map(c => `<i style="background:#${c}"></i>`).join('')}</span>`
        : ''}${escapeText(label)}</button>`
    ).join('');
  }

  function ringSvg(done, total) {
    if (typeof DM_PROGRESS_RING === 'function') return DM_PROGRESS_RING(done, total, done + ' of ' + total + ' steps crafted');
    const pct = total > 0 ? Math.min(1, done / total) : 0;
    const r = 14, circ = 2 * Math.PI * r;
    return `<svg class="dm-ring" viewBox="0 0 36 36" width="36" height="36" aria-hidden="true">
      <circle cx="18" cy="18" r="${r}" fill="none" stroke="currentColor" stroke-width="3" opacity=".18"/>
      <circle cx="18" cy="18" r="${r}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"
        stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${(circ * (1 - pct)).toFixed(2)}" transform="rotate(-90 18 18)"/>
    </svg>`;
  }

  function stageHtml(n, s) {
    const baseSrc = img('prompts-' + n);
    const lookDef = s.look > 0 ? looks[n][s.look - 1] : null;
    const lookKey = `${n}-${s.look}`;
    const afterImg = LOOK_IMAGES[lookKey] ? img(LOOK_IMAGES[lookKey]) : baseSrc;
    const wash = lookDef ? lookDef[2].split(' ').map(h => '#' + h) : null;
    const ratioTag = ['', '2-3', '1-1', '9-16'][s.frame] || '';
    const split = splitValues[n] ?? 60;
    const useWash = !!lookDef && !LOOK_IMAGES[lookKey];
    const washStyle = useWash ? `style="--wash-a:${wash[0]};--wash-b:${wash[1]};--wash-c:${wash[2]}"` : '';
    return `<div class="ps-stage" data-look="${s.look}" data-ratio="${ratioTag}" style="--split:${split}%">
      <div class="ps-stage-frame">
        <img class="ps-stage-before" src="${baseSrc}" alt="Original scene preview for ${escapeText(stories.prompts[n][1])}" width="502" height="502">
        ${lookDef ? `<div class="ps-stage-after${useWash ? ' has-wash' : ''}" ${washStyle}>
          <img src="${afterImg}" alt="${escapeText(lookDef[0])} direction preview" width="502" height="502">
        </div><span class="ps-wipe-line" aria-hidden="true"></span>` : ''}
        ${ratioTag ? `<div class="ps-reticle" data-ratio="${ratioTag}" aria-hidden="true"><div class="ps-reticle-box"><i class="ps-thirds"></i><span>${escapeText(frames[s.frame][0])}</span></div></div>` : ''}
      </div>
      ${lookDef ? `<div class="ps-stage-controls">
        <span>Original</span>
        <input type="range" class="ps-wipe" min="0" max="100" value="${split}" aria-label="Compare original and ${escapeText(lookDef[0])} look">
        <span>${escapeText(lookDef[0])}</span>
      </div>` : ''}
    </div>`;
  }

  function craftBridgeHtml(n, s) {
    if (n === 0 && s.look === 2) {
      return `<div class="ps-craft-bridge">
        <span>Love cut-paper depth?</span>
        <button type="button" class="text-link" data-ps-bridge-go="5">Open Paper Forest at Dusk (${escapeText(frames[s.frame][0])}) →</button>
      </div>`;
    }
    if (n === 5) {
      return `<div class="ps-craft-bridge">
        <span>Try another diorama mood</span>
        <button type="button" class="text-link" data-ps-bridge-go="0" data-ps-bridge-look="2">See Paper Layers Cottage →</button>
      </div>`;
    }
    return '';
  }

  function variantsHtml(s) {
    const canSave = s.variants.length < MAX_VARIANTS;
    return `<div class="ps-variants-wrap">
      <div class="ps-row">
        <span class="ps-var-label">Saved variants (${s.variants.length}/${MAX_VARIANTS})</span>
        <button type="button" class="ps-var-save" data-variant-save ${canSave ? '' : 'disabled'}>+ Save variant</button>
      </div>
      ${s.variants.length
        ? `<div class="ps-variants" role="group" aria-label="Saved prompt variants">
            ${s.variants.map((v, i) => `<span class="ps-var-chip">
              <button type="button" data-variant-load="${i}" title="Load ${escapeText(v.label)}">${escapeText(v.label)}</button>
              <button type="button" data-variant-del="${i}" aria-label="Remove variant ${escapeText(v.label)}">×</button>
            </span>`).join('')}
          </div>`
        : ''}
    </div>`;
  }

  function craftScore(s) {
    let score = 0;
    if (s.base.trim()) score++;
    if (s.look > 0) score++;
    if (s.frame > 0 || s.model !== 'universal' || s.variants.length > 0) score++;
    return score;
  }

  function buildHtml(n) {
    const s = readPromptState(n);
    const composed = composePrompt(n, s);
    const chip = intentChip[n] || '';
    const score = craftScore(s);
    return `<section id="tool" class="work ps" aria-labelledby="ps-title" data-prompt="${n}">
      ${chip ? `<div class="preset-chip" role="status"><span>Pre-set for your pick · ${escapeText(chip)}</span><button type="button" data-ps-preset-dismiss>Reset</button></div>` : ''}
      <div class="ps-head">
        <div>
          <div class="ps-row"><strong>✦ &nbsp; Prompt studio</strong></div>
          <h2 id="ps-title">Make it yours</h2>
        </div>
        <div class="ps-head-right">
          <div class="ps-ring-wrap" aria-hidden="true">${ringSvg(score, 3)}<span>${score}/3</span></div>
          <button type="button" data-ps-reset>Reset</button>
        </div>
      </div>

      ${stageHtml(n, s)}

      <fieldset><legend>Creative direction</legend><div>${choicesHtml('look', [['Original'], ...looks[n]], s.look)}</div></fieldset>
      <fieldset><legend>Image format</legend><div>${choicesHtml('frame', frames, s.frame)}</div></fieldset>
      <fieldset class="ps-models"><legend>Target model</legend><div role="radiogroup" aria-label="Target model syntax">
        ${MODELS.map(([val, lbl]) => `<button type="button" role="radio" data-model="${val}" aria-checked="${s.model === val}">${lbl}</button>`).join('')}
      </div></fieldset>

      <div class="ps-row"><label for="prompt">Edit your prompt</label><output>${composed.full.length} characters</output></div>
      <div class="ps-paper">
        <textarea id="prompt" rows="5" aria-describedby="ps-extra">${escapeText(composed.full)}</textarea>
        <div id="ps-extra" class="ps-direction" aria-live="polite">${escapeText(composed.direction)}</div>
      </div>

      <button type="button" class="btn" data-ps-copy ${composed.full.trim() ? '' : 'disabled'}>${icon('<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5V3H3v12h2"/>')} Copy prompt</button>
      ${variantsHtml(s)}
      ${craftBridgeHtml(n, s)}
      <div class="artifact-cta"><button type="button" class="outline" data-artifact="prompt">Take this prompt card with me</button><small>Preview, copy or print your prompt with the chosen look and format.</small></div>
      <small>Paste into your AI image generator. Match the image format there, too.</small>
    </section>`;
  }

  function refreshMeta(root, n, s, fullText, direction) {
    const dirEl = root.querySelector('.ps-direction');
    if (dirEl) dirEl.textContent = direction;
    const out = root.querySelector('output');
    if (out) out.textContent = fullText.length + ' characters';
    const copyBtn = root.querySelector('[data-ps-copy]');
    if (copyBtn) copyBtn.disabled = !fullText.trim();
    const ring = root.querySelector('.ps-ring-wrap');
    const score = craftScore(s);
    if (ring) ring.innerHTML = `${ringSvg(score, 3)}<span>${score}/3</span>`;
  }

  function rerenderKeepFocus(root, n, focusSelector) {
    root.outerHTML = buildHtml(n);
    if (focusSelector) {
      const next = document.querySelector('#tool.ps ' + focusSelector);
      if (next) next.focus({ preventScroll: true });
    }
  }

  document.addEventListener('input', e => {
    if (e.target.matches('#tool.ps .ps-wipe')) {
      const root = e.target.closest('.ps');
      const n = safeIdx(root.dataset.prompt);
      const val = Number(e.target.value);
      splitValues[n] = val;
      const stage = root.querySelector('.ps-stage');
      if (stage) stage.style.setProperty('--split', val + '%');
      return;
    }
    if (!e.target.matches('#tool.ps #prompt')) return;
    const root = e.target.closest('.ps');
    const n = safeIdx(root.dataset.prompt);
    const s = readPromptState(n);
    s.base = stripKnownSuffixes(e.target.value, n);
    s.touched = true;
    writePromptState(n, s);
    const dir = composeDirection(n, s.look, s.frame, s.model);
    refreshMeta(root, n, s, e.target.value, dir.combined);
  });

  document.addEventListener('click', e => {
    const root = e.target.closest('#tool.ps');
    if (!root) return;
    const n = safeIdx(root.dataset.prompt);

    const lookBtn = e.target.closest('[data-look]');
    if (lookBtn) {
      const s = readPromptState(n);
      s.look = Number(lookBtn.dataset.look);
      writePromptState(n, s);
      rerenderKeepFocus(root, n, '[data-look="' + s.look + '"]');
      return;
    }

    const frameBtn = e.target.closest('[data-frame]');
    if (frameBtn) {
      const s = readPromptState(n);
      s.frame = Number(frameBtn.dataset.frame);
      writePromptState(n, s);
      rerenderKeepFocus(root, n, '[data-frame="' + s.frame + '"]');
      return;
    }

    const modelBtn = e.target.closest('[data-model]');
    if (modelBtn) {
      const s = readPromptState(n);
      s.model = modelBtn.dataset.model;
      writePromptState(n, s);
      rerenderKeepFocus(root, n, '[data-model="' + s.model + '"]');
      return;
    }

    if (e.target.closest('[data-variant-save]')) {
      const s = readPromptState(n);
      if (s.variants.length >= MAX_VARIANTS) return;
      const composed = composePrompt(n, s);
      const lookLbl = s.look > 0 ? looks[n][s.look - 1][0] : 'Original';
      const frameLbl = s.frame > 0 ? frames[s.frame][0].split('·')[0].trim() : '';
      const label = [lookLbl, frameLbl, s.model !== 'universal' ? MODELS.find(([m]) => m === s.model)[1] : ''].filter(Boolean).join(' · ').slice(0, 36) || ('Variant ' + (s.variants.length + 1));
      s.variants.push({
        label,
        text: composed.full,
        look: s.look,
        frame: s.frame,
        model: s.model
      });
      writePromptState(n, s);
      if (typeof notify === 'function') notify('Variant saved: ' + label);
      rerenderKeepFocus(root, n, '[data-variant-save]');
      return;
    }

    const loadBtn = e.target.closest('[data-variant-load]');
    if (loadBtn) {
      const vi = Number(loadBtn.dataset.variantLoad);
      const s = readPromptState(n);
      const v = s.variants[vi];
      if (!v) return;
      s.look = Math.max(0, Math.min(2, Number(v.look) || 0));
      s.frame = Math.max(0, Math.min(frames.length - 1, Number(v.frame) || 0));
      s.model = MODELS.some(([m]) => m === v.model) ? v.model : 'universal';
      s.base = stripKnownSuffixes(v.text, n);
      writePromptState(n, s);
      if (typeof notify === 'function') notify('Loaded variant: ' + v.label);
      rerenderKeepFocus(root, n, '#prompt');
      return;
    }

    const delBtn = e.target.closest('[data-variant-del]');
    if (delBtn) {
      const vi = Number(delBtn.dataset.variantDel);
      const s = readPromptState(n);
      s.variants.splice(vi, 1);
      writePromptState(n, s);
      rerenderKeepFocus(root, n, null);
      return;
    }

    if (e.target.closest('[data-ps-copy]')) {
      const field = root.querySelector('#prompt');
      if (field) copy(field.value);
      return;
    }

    if (e.target.closest('[data-ps-reset]') || e.target.closest('[data-ps-preset-dismiss]')) {
      delete intentChip[n];
      const def = defaultState(n);
      const cur = readPromptState(n);
      def.variants = e.target.closest('[data-ps-reset]') ? [] : cur.variants;
      writePromptState(n, def);
      rerenderKeepFocus(root, n, '#prompt');
      return;
    }

    const bridgeBtn = e.target.closest('[data-ps-bridge-go]');
    if (bridgeBtn) {
      const target = safeIdx(bridgeBtn.dataset.psBridgeGo);
      const cur = readPromptState(n);
      const targetState = readPromptState(target);
      targetState.frame = cur.frame;
      targetState.model = cur.model;
      if (bridgeBtn.dataset.psBridgeLook) targetState.look = Number(bridgeBtn.dataset.psBridgeLook);
      writePromptState(target, targetState);
      if (typeof go === 'function') go('prompts', target);
      else location.hash = '#prompts/' + target;
    }
  });

  window.applyPromptPatch = function (snippet, label) {
    const root = document.querySelector('#tool.ps');
    const n = root ? safeIdx(root.dataset.prompt) : safeIdx(typeof id !== 'undefined' ? id : 0);
    const s = readPromptState(n);
    const clean = String(snippet || '').trim();
    if (!clean) return;
    if (!s.base.includes(clean)) {
      const baseTrim = s.base.trim().replace(/\.$/, '');
      s.base = baseTrim ? (baseTrim + ', ' + clean + '.') : clean;
      s.touched = true;
      writePromptState(n, s);
    }
    if (root) {
      rerenderKeepFocus(root, n, '#prompt');
      const paper = document.querySelector('#tool.ps .ps-paper');
      if (paper) {
        paper.classList.add('is-patched');
        setTimeout(() => paper.classList.remove('is-patched'), 1100);
      }
    }
    if (typeof notify === 'function') notify(label ? 'Patched: ' + label : 'Prompt updated with fix');
  };

  window.getPromptData = function () {
    return looks.map((lookSet, i) => {
      const s = readPromptState(i);
      const composed = composePrompt(i, s);
      return {
        index: i,
        title: stories.prompts[i]?.[1] || '',
        originalPrompt: stories.prompts[i]?.[3] || '',
        looks: lookSet.map(([name, direction, palette]) => ({ name, direction, palette })),
        frames: frames.map(([name, universal, midjourney, flux]) => ({ name, universal, midjourney, flux })),
        currentState: { ...s, composed: composed.full, direction: composed.direction }
      };
    });
  };

  return function promptTool() {
    const n = safeIdx(typeof id !== 'undefined' ? id : 0);
    applyPendingIntent(n);
    return buildHtml(n);
  };
})();
