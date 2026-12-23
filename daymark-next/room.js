/* Room plan studio — read-pure state, WCAG LRV swatches, daylight sim, budget modes & zone rollup. */
(() => {
  const ROOM_DEFS = [
    {
      name: 'Sunlit linen',
      colors: [
        { hex: '#E9DDC7', name: 'Warm Linen', role: 'Walls' },
        { hex: '#BFA179', name: 'Raw Driftwood', role: 'Bedding' },
        { hex: '#B46240', name: 'Terracotta Clay', role: 'Accent' },
        { hex: '#646548', name: 'Olive Moss', role: 'Trim' }
      ],
      limit: 150,
      items: [['Striped throw', 49], ['Linen shade', 35], ['Stoneware dish', 18]],
      tasks: ['Fold back the duvet 12 inches.', 'Check the light while sitting in bed.', 'Leave a book’s width clear on the bench.']
    },
    {
      name: 'Coastal stripe',
      colors: [
        { hex: '#F4EDE1', name: 'Salt Cream', role: 'Walls' },
        { hex: '#B9CBCE', name: 'Sea Mist', role: 'Bedding' },
        { hex: '#6F889A', name: 'Chambray Blue', role: 'Accent' },
        { hex: '#394B5B', name: 'Storm Slate', role: 'Trim' }
      ],
      limit: 125,
      items: [['Striped sheet', 45], ['Ivory quilt', 68], ['Blue pillowcase', 16]],
      tasks: ['Start with the solid quilt.', 'Fold one handspan of stripe over it.', 'Repeat the blue on just one pillow.']
    },
    {
      name: 'Amber light',
      colors: [
        { hex: '#FFE2B8', name: 'Honey Glow', role: 'Walls' },
        { hex: '#D8AD84', name: 'Warm Oak', role: 'Bedding' },
        { hex: '#BB7E5B', name: 'Spiced Amber', role: 'Accent' },
        { hex: '#694836', name: 'Espresso Walnut', role: 'Trim' }
      ],
      limit: 90,
      items: [['Ceramic lamp', 42], ['Pleated shade', 26], ['Warm LED bulb', 8]],
      tasks: ['Measure the table before choosing a base.', 'Check that the shade hides the bulb.', 'Make sure the switch is within easy reach.']
    },
    {
      name: 'Quiet sage',
      colors: [
        { hex: '#EDE8D8', name: 'Chalk Plaster', role: 'Walls' },
        { hex: '#B9C0A1', name: 'Soft Lichen', role: 'Bedding' },
        { hex: '#788162', name: 'Quiet Sage', role: 'Accent' },
        { hex: '#4F5341', name: 'Deep Laurel', role: 'Trim' }
      ],
      limit: 120,
      items: [['Paint sample', 7], ['Sage coverlet', 55], ['Woven basket', 29]],
      tasks: ['Check headroom when sitting upright.', 'Try a swatch where the wall meets the slope.', 'Move a basket into the lowest corner.']
    },
    {
      name: 'Rose & cane',
      colors: [
        { hex: '#F4E3D7', name: 'Blush Plaster', role: 'Walls' },
        { hex: '#D5A49C', name: 'Dusty Rose', role: 'Bedding' },
        { hex: '#9D6359', name: 'Fired Rose', role: 'Accent' },
        { hex: '#A98D62', name: 'Woven Cane', role: 'Trim' }
      ],
      limit: 175,
      items: [['Floral quilt', 86], ['Plain shams', 30], ['Cane tray', 29]],
      tasks: ['Choose a quiet tone from the pattern.', 'Match the shams to that shade.', 'Leave a strip of cane visible above the pillows.']
    },
    {
      name: 'Walnut & clay',
      colors: [
        { hex: '#E8D4B9', name: 'Sandstone Cream', role: 'Walls' },
        { hex: '#BE9865', name: 'Antique Brass', role: 'Bedding' },
        { hex: '#815643', name: 'Saddle Clay', role: 'Accent' },
        { hex: '#554032', name: 'Dark Walnut', role: 'Trim' }
      ],
      limit: 60,
      items: [['Catchall dish', 14], ['Small vase', 22], ['Seasonal stems', 9]],
      tasks: ['Clear the entire dresser first.', 'Group daily essentials in one dish.', 'Place the stems outside the mirror’s sightline.']
    }
  ];

  const COMPANIONS = [1, 0, 5, 4, 3, 2];
  const DAYLIGHTS = [
    ['5500K', 'Morning 5500K'],
    ['4000K', 'Golden 4000K'],
    ['2700K', 'Lamp 2700K']
  ];
  const MAX_ITEMS = 12;

  let activeSwatch = null; // { room, idx }
  let swatchCopyStatus = null; // { room, idx, text }
  let addFormOpen = {};
  let intentChip = {};

  function safeRoomIdx(raw) {
    const num = Number(raw);
    if (!Number.isFinite(num)) return 0;
    return Math.max(0, Math.min(ROOM_DEFS.length - 1, Math.floor(num)));
  }

  function hexToRgb(hex) {
    const num = parseInt(String(hex).replace('#', ''), 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }

  function calcLrv(hex) {
    const [r, g, b] = hexToRgb(hex).map(v => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return Math.round((0.2126 * r + 0.7152 * g + 0.0722 * b) * 100);
  }

  function calcUndertone(hex) {
    const [r, , b] = hexToRgb(hex);
    const diff = r - b;
    if (diff >= 18) return 'Warm';
    if (diff <= -12) return 'Cool';
    return 'Neutral';
  }

  function tintHex(hex, kelvin) {
    const [r, g, b] = hexToRgb(hex);
    let tr = r, tg = g, tb = b;
    if (kelvin === '4000K') {
      tr = Math.min(255, Math.round(r * 1.03 + 4));
      tg = Math.min(255, Math.round(g * 0.99 + 1));
      tb = Math.max(0, Math.round(b * 0.90));
    } else if (kelvin === '2700K') {
      tr = Math.min(255, Math.round(r * 1.08 + 8));
      tg = Math.min(255, Math.round(g * 0.93));
      tb = Math.max(0, Math.round(b * 0.74));
    }
    return '#' + [tr, tg, tb].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
  }

  function safeMoney(v) {
    return Math.round(Math.min(99999, Math.max(0, Number(v) || 0)) * 100) / 100;
  }

  function formatUsd(v) {
    return v.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    });
  }

  function readRoomState(n) {
    const toolKey = 'bedroom-' + n;
    const def = { daylight: '5500K', customItems: [] };
    let raw = null;
    if (typeof getToolState === 'function') {
      raw = getToolState(toolKey, def);
    } else if (data && data.tools && data.tools[toolKey] && typeof data.tools[toolKey] === 'object') {
      raw = data.tools[toolKey];
    } else if (data && data['room' + n] && typeof data['room' + n] === 'object') {
      raw = data['room' + n];
    }
    const copy = raw ? { ...raw } : { ...def };
    copy.daylight = DAYLIGHTS.some(([k]) => k === copy.daylight) ? copy.daylight : '5500K';
    copy.customItems = Array.isArray(copy.customItems)
      ? copy.customItems
          .filter(it => it && typeof it === 'object' && String(it.name || '').trim())
          .slice(0, MAX_ITEMS - ROOM_DEFS[n].items.length)
          .map(it => ({ name: String(it.name).trim().slice(0, 60), price: safeMoney(it.price), own: !!it.own }))
      : [];
    return copy;
  }

  function writeRoomState(n, next, markZone = true) {
    const toolKey = 'bedroom-' + n;
    const clean = { ...next };
    if (typeof setToolState === 'function') {
      setToolState(toolKey, clean);
    } else {
      data.tools = data.tools || {};
      data.tools[toolKey] = clean;
      if (markZone) touchBedroomZone(n);
      if (typeof persist === 'function') persist();
      return;
    }
    if (markZone) {
      touchBedroomZone(n);
      if (typeof persist === 'function') persist();
    }
  }

  function touchBedroomZone(n) {
    data.tray = data.tray || {};
    data.tray.bedroom = data.tray.bedroom || { zones: [] };
    if (!Array.isArray(data.tray.bedroom.zones)) data.tray.bedroom.zones = [];
    if (!data.tray.bedroom.zones.includes(n)) data.tray.bedroom.zones.push(n);
  }

  function clearRoomState(n) {
    const toolKey = 'bedroom-' + n;
    if (data && data.tools) delete data.tools[toolKey];
    if (data && data['room' + n]) delete data['room' + n];
    if (data && data.completed) delete data.completed[toolKey];
    if (data && data.tray && data.tray.bedroom && Array.isArray(data.tray.bedroom.zones)) {
      data.tray.bedroom.zones = data.tray.bedroom.zones.filter(z => z !== n);
    }
    if (typeof persist === 'function') persist();
  }

  function getCompanionIndex(n) {
    if (typeof PAIRINGS !== 'undefined' && PAIRINGS && Array.isArray(PAIRINGS.bedroom) && PAIRINGS.bedroom[n] != null) {
      const p = PAIRINGS.bedroom[n];
      const idx = typeof p === 'number' ? p : (Number.isInteger(p.target) ? p.target : p.index);
      if (Number.isInteger(idx) && idx >= 0 && idx < ROOM_DEFS.length && idx !== n) return idx;
    }
    return COMPANIONS[n] ?? ((n + 1) % ROOM_DEFS.length);
  }

  function getActiveZones() {
    const list = [];
    if (data && data.tray && data.tray.bedroom && Array.isArray(data.tray.bedroom.zones)) {
      data.tray.bedroom.zones.forEach(z => {
        const idx = Number(z);
        if (Number.isInteger(idx) && idx >= 0 && idx < ROOM_DEFS.length && !list.includes(idx)) list.push(idx);
      });
    }
    if (data && data.tools) {
      ROOM_DEFS.forEach((_, idx) => {
        if (data.tools['bedroom-' + idx] && !list.includes(idx)) list.push(idx);
      });
    }
    return list;
  }

  function ringSvg(done, total) {
    if (typeof DM_PROGRESS_RING === 'function') return DM_PROGRESS_RING(done, total, done + ' of ' + total + ' tasks done');
    const pct = total > 0 ? Math.min(1, Math.max(0, done / total)) : 0;
    const r = 14;
    const circ = 2 * Math.PI * r;
    const offset = circ * (1 - pct);
    return `<svg class="dm-ring" viewBox="0 0 36 36" width="36" height="36" aria-hidden="true">
      <circle class="dm-ring-track" cx="18" cy="18" r="${r}" fill="none" stroke="currentColor" stroke-width="3" opacity=".3"/>
      <circle class="dm-ring-fill" cx="18" cy="18" r="${r}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"
        stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" transform="rotate(-90 18 18)"/>
    </svg>`;
  }

  function bridgeHtml(n, r) {
    const comp = getCompanionIndex(n);
    const compDef = ROOM_DEFS[comp];
    if (typeof buildCompletionBridgeHtml === 'function') {
      return buildCompletionBridgeHtml({
        kicker: 'Plan complete',
        title: r.name + ' checklist finished',
        body: 'Save your ' + r.usd(r.total) + ' plan for shopping, or roll straight into ' + compDef.name + ' next.',
        ctaLabel: 'Next zone: ' + compDef.name,
        href: '#bedroom/' + comp,
        secondaryLabel: 'Save refresh plan',
        secondaryAttr: 'data-artifact="room"'
      });
    }
    return `<div class="completion-bridge" role="status">
      <div class="cb-copy">
        <span class="kicker">Plan complete</span>
        <h4>${escapeText(r.name)} checklist finished</h4>
        <p>${escapeText(r.summary)}. Save your one-page plan or continue to the companion zone.</p>
      </div>
      <div class="cb-actions">
        <button type="button" class="btn" data-artifact="room">Save refresh plan</button>
        <a class="outline" href="#bedroom/${comp}">Next zone: ${escapeText(compDef.name)} →</a>
      </div>
    </div>`;
  }

  function roomSheet(rawIndex) {
    const n = safeRoomIdx(rawIndex);
    const def = ROOM_DEFS[n];
    const state = readRoomState(n);
    const value = (field, fallback) => Number.isFinite(state[field]) ? state[field] : fallback;
    const prices = def.items.map((item, i) => value('price' + i, item[1]));
    const customItems = state.customItems;
    const baseItems = def.items.map(([name], i) => ({
      name, price: prices[i], own: !!state['own' + i], custom: false, index: i
    }));
    const allItems = [
      ...baseItems,
      ...customItems.map((it, ci) => ({
        name: it.name, price: safeMoney(it.price), own: !!it.own, custom: true, index: ci
      }))
    ];
    const total = Math.round(allItems.reduce((sum, it) => sum + (it.own ? 0 : it.price), 0) * 100) / 100;
    const budget = value('budget', def.limit);
    const done = def.tasks.filter((_, i) => !!state['task' + i]).length;
    const overBudget = total > budget;
    const remaining = Math.round((budget - total) * 100) / 100;
    const summary = formatUsd(total) + ' planned · ' + formatUsd(Math.abs(remaining)) + (overBudget ? ' over budget' : ' left');
    const colorMeta = def.colors.map(c => ({
      ...c,
      lrv: calcLrv(c.hex),
      undertone: calcUndertone(c.hex)
    }));
    return {
      index: n,
      name: def.name,
      colors: def.colors.map(c => c.hex),
      colorMeta,
      items: def.items,
      customItems,
      allItems,
      tasks: def.tasks,
      prices,
      budget,
      total,
      remaining,
      overBudget,
      done,
      state,
      daylight: state.daylight,
      summary,
      usd: formatUsd,
      activeZones: getActiveZones(),
      companionIndex: getCompanionIndex(n)
    };
  }

  function applyPendingIntent(n) {
    const toolKey = 'bedroom-' + n;
    const intent = typeof consumeIntent === 'function' ? consumeIntent(toolKey) : null;
    if (!intent || typeof intent !== 'object') return;
    const state = readRoomState(n);
    const def = ROOM_DEFS[n];
    let changed = false;
    const labels = [];
    if (intent.mode === 'zero') {
      def.items.forEach((_, i) => { state['own' + i] = true; });
      state.customItems = state.customItems.map(it => ({ ...it, own: true }));
      changed = true;
      labels.push('$0 reset');
    } else if (intent.mode === 'under75') {
      applyUnder75(state, def);
      changed = true;
      labels.push('Under $75');
    }
    if (typeof intent.budget === 'number' && Number.isFinite(intent.budget)) {
      state.budget = safeMoney(intent.budget);
      changed = true;
      labels.push(formatUsd(state.budget) + ' budget');
    }
    if (intent.zone === 'light' || intent.daylight === '2700K') {
      state.daylight = '2700K';
      changed = true;
      labels.push('Lamp 2700K');
    } else if (intent.daylight && DAYLIGHTS.some(([k]) => k === intent.daylight)) {
      state.daylight = intent.daylight;
      changed = true;
      labels.push(intent.daylight);
    }
    if (changed) {
      writeRoomState(n, state, true);
      intentChip[n] = labels.join(' · ');
    }
  }

  function applyUnder75(state, def) {
    state.budget = 75;
    const all = [
      ...def.items.map((item, i) => ({
        kind: 'base', i, price: Number.isFinite(state['price' + i]) ? state['price' + i] : item[1]
      })),
      ...state.customItems.map((it, i) => ({ kind: 'custom', i, price: safeMoney(it.price) }))
    ].sort((a, b) => a.price - b.price);
    let running = 0;
    for (const entry of all) {
      const own = running + entry.price > 75;
      if (!own) running += entry.price;
      if (entry.kind === 'base') state['own' + entry.i] = own;
      else state.customItems[entry.i].own = own;
    }
  }

  function spendBarHtml(r) {
    const denom = Math.max(r.budget, r.total, 1);
    const unowned = r.allItems.filter(it => !it.own && it.price > 0);
    const segColors = r.colors;
    const segs = unowned.map((it, idx) => {
      const pct = Math.max(1.5, Math.min(100, (it.price / denom) * 100));
      const bg = segColors[idx % segColors.length];
      return `<span class="rm-seg" style="width:${pct.toFixed(2)}%;background:${bg}" title="${escapeText(it.name)}: ${escapeText(r.usd(it.price))}"></span>`;
    }).join('');
    const label = r.overBudget
      ? r.usd(r.total) + ' of ' + r.usd(r.budget) + ' budget — over by ' + r.usd(r.total - r.budget)
      : r.usd(r.total) + ' of ' + r.usd(r.budget) + ' budget used';
    return `<div class="rm-budget-bar${r.overBudget ? ' is-over' : ''}" role="img" aria-label="${escapeText(label)}">
      <div class="rm-bar-track">${segs || '<span class="rm-seg is-zero" style="width:100%"></span>'}</div>
    </div>`;
  }

  function lrvStripHtml(n, r) {
    if (!activeSwatch || activeSwatch.room !== n) return '';
    const meta = r.colorMeta[activeSwatch.idx];
    if (!meta) return '';
    const tinted = tintHex(meta.hex, r.daylight);
    const copyNote = swatchCopyStatus && swatchCopyStatus.room === n && swatchCopyStatus.idx === activeSwatch.idx
      ? swatchCopyStatus.text
      : '';
    return `<div class="rm-lrv" role="status" aria-live="polite">
      <span class="rm-lrv-chip" style="background:${tinted}"></span>
      <div class="rm-lrv-copy">
        <b>${escapeText(meta.name)}</b> <code>${meta.hex}</code>
        <span>LRV ${meta.lrv}% · ${meta.undertone} · Best for ${meta.role}</span>
        <span class="rm-lrv-copy-note">${escapeText(copyNote)}</span>
      </div>
      <button type="button" class="rm-lrv-close" data-room-lrv-close aria-label="Hide swatch details">×</button>
    </div>`;
  }

  function rollupHtml(n, r) {
    const comp = r.companionIndex;
    const compDef = ROOM_DEFS[comp];
    const zones = r.activeZones.includes(n) ? r.activeZones : [n, ...r.activeZones];
    const combinedTotal = Math.round(zones.reduce((sum, z) => sum + roomSheet(z).total, 0) * 100) / 100;
    const zoneNote = zones.length > 1
      ? `${zones.length} zones planned · ${r.usd(combinedTotal)} combined`
      : `Companion zone · ${compDef.name}`;
    return `<div class="rm-rollup">
      <span>${escapeText(zoneNote)}</span>
      <a href="#bedroom/${comp}">Open ${escapeText(compDef.name)} →</a>
    </div>`;
  }

  function buildHtml(n) {
    const r = roomSheet(n);
    const chip = intentChip[n] || '';
    const cost = (attr, v, l) => `<span class="rm-cost">$<input type="number" aria-label="${escapeText(l)} in dollars" min="0" max="99999" step="0.01" inputmode="decimal" ${attr} value="${v}"></span>`;
    const tick = (attr, checked, l) => `<input type="checkbox" aria-label="${escapeText(l)}" ${attr} ${checked ? 'checked' : ''}>`;
    const moodProps = [48, 28, 15, 9];
    const canAdd = r.allItems.length < MAX_ITEMS;
    const formOpen = !!addFormOpen[n] && canAdd;
    const allTasksDone = r.done === r.tasks.length && r.tasks.length > 0;
    const activeMode = r.allItems.every(it => it.own)
      ? 'zero'
      : (r.budget === 75 && r.total <= 75 ? 'under75' : '');

    return `<section id="tool" class="work rm" data-room="${n}" data-daylight="${r.daylight}">
      ${chip ? `<div class="preset-chip" role="status"><span>Pre-set for your pick · ${escapeText(chip)}</span><button type="button" data-room-preset-reset>Reset</button></div>` : ''}
      <div class="rm-head">
        <div>
          <div class="rm-kicker">Your room plan &nbsp; / &nbsp; 0${n + 1}</div>
          <h2>${escapeText(r.name)}</h2>
        </div>
        <div class="rm-ring-wrap" aria-hidden="true">${ringSvg(r.done, r.tasks.length)}<span>${r.done}/${r.tasks.length}</span></div>
      </div>

      <div class="rm-light-sim" role="group" aria-label="Daylight temperature simulator">
        ${DAYLIGHTS.map(([k, lbl]) => `<button type="button" data-room-light="${k}" aria-pressed="${r.daylight === k}">${lbl}</button>`).join('')}
      </div>

      <div class="rm-palette" data-daylight="${r.daylight}">
        ${r.colorMeta.map((c, idx) => {
          const shown = tintHex(c.hex, r.daylight);
          const isOpen = activeSwatch && activeSwatch.room === n && activeSwatch.idx === idx;
          return `<button type="button" aria-label="Copy color ${c.name} ${c.hex}" aria-expanded="${!!isOpen}" data-copy="${c.hex}" data-swatch-idx="${idx}">
            <i style="background:${shown}"></i>
            <span class="rm-sw-name">${escapeText(c.name)}</span>
            <span class="rm-sw-hex">${c.hex}</span>
          </button>`;
        }).join('')}
      </div>
      ${lrvStripHtml(n, r)}
      <div class="rm-mood-bar" aria-hidden="true" title="Proportional room palette in ${r.daylight} light">
        ${r.colorMeta.map((c, i) => `<span style="flex:${moodProps[i]};background:${tintHex(c.hex, r.daylight)}"></span>`).join('')}
      </div>
      <p class="rm-tip">Tap a swatch to copy its hex code and inspect LRV, undertone &amp; surface.</p>

      <div class="rm-row rm-list-head">
        <h3>Shopping list</h3>
        <span>Budget ${cost('data-rm="budget"', r.budget, 'Budget')}</span>
      </div>
      <div class="rm-modes" role="group" aria-label="Quick budget presets">
        <button type="button" data-room-mode="zero" aria-pressed="${activeMode === 'zero'}">$0 Reset</button>
        <button type="button" data-room-mode="under75" aria-pressed="${activeMode === 'under75'}">Under $75</button>
        <button type="button" data-room-mode="sample">Sample Plan</button>
      </div>
      ${spendBarHtml(r)}
      <p class="rm-tip">Edit the sample prices. Check what you already own to subtract it.</p>

      <div class="rm-items">
        ${r.allItems.map(it => it.custom
          ? `<div class="rm-row is-custom${it.own ? ' is-owned' : ''}">
              <label>${tick('data-rm-custom-own="' + it.index + '"', it.own, 'I own the ' + it.name)}<span>${escapeText(it.name)}</span></label>
              ${cost('data-rm-custom-price="' + it.index + '"', it.price, it.name)}
              <button type="button" class="rm-del" data-rm-del="${it.index}" aria-label="Remove ${escapeText(it.name)}">×</button>
            </div>`
          : `<div class="rm-row${it.own ? ' is-owned' : ''}">
              <label>${tick('data-rm="own' + it.index + '"', it.own, 'I own the ' + it.name)}<span>${escapeText(it.name)}</span></label>
              ${cost('data-rm="price' + it.index + '"', it.price, it.name)}
            </div>`
        ).join('')}
      </div>

      ${formOpen
        ? `<div class="rm-add-form">
            <input type="text" class="rm-add-name" maxlength="60" placeholder="Item name (e.g. Linen pillow)" aria-label="New item name">
            <span class="rm-cost">$<input type="number" class="rm-add-price" min="0" max="99999" step="0.01" inputmode="decimal" value="0" aria-label="New item price in dollars"></span>
            <button type="button" class="btn" data-room-add-save>Add</button>
            <button type="button" data-room-add-cancel>Cancel</button>
          </div>`
        : `<div class="rm-add-row"><button type="button" class="rm-add-btn" data-room-add-toggle ${canAdd ? '' : 'disabled'}>+ Add item</button>${canAdd ? `<small>${r.allItems.length} / ${MAX_ITEMS} items</small>` : '<small>Max 12 items reached</small>'}</div>`
      }

      <output class="${r.overBudget ? 'is-over' : ''}" aria-live="polite">${escapeText(r.summary)}</output>
      ${rollupHtml(n, r)}

      <div class="rm-row rm-notes-head"><h3>Styling notes</h3><b data-rm-done aria-live="polite">${r.done} / ${r.tasks.length}</b></div>
      <div class="rm-tasks">
        ${r.tasks.map((task, i) => `<label class="${r.state['task' + i] ? 'is-checked' : ''}">${tick('data-rm="task' + i + '"', !!r.state['task' + i], task)}<span>${escapeText(task)}</span></label>`).join('')}
      </div>

      ${allTasksDone ? bridgeHtml(n, r) : ''}

      <div class="rm-row rm-actions"><button type="button" class="btn" data-room-copy>Copy my plan</button><button type="button" data-room-reset>Reset plan</button></div>
      <div class="artifact-cta"><button type="button" class="outline" data-artifact="room">Take my refresh plan with me</button><small>Preview, copy or print a one-page plan with your palette, budget and checklist.</small></div>
    </section>`;
  }

  function rerender(root, n) {
    if (!root) return;
    root.outerHTML = buildHtml(n);
  }

  function updateSummaryDom(root, n) {
    const r = roomSheet(n);
    const out = root.querySelector('output');
    if (out) {
      out.textContent = r.summary;
      out.classList.toggle('is-over', r.overBudget);
    }
    const doneEl = root.querySelector('[data-rm-done]');
    if (doneEl) doneEl.textContent = r.done + ' / ' + r.tasks.length;
    const bar = root.querySelector('.rm-budget-bar');
    if (bar) bar.outerHTML = spendBarHtml(r);
    const rollup = root.querySelector('.rm-rollup');
    if (rollup) rollup.outerHTML = rollupHtml(n, r);
    const ring = root.querySelector('.rm-ring-wrap');
    if (ring) ring.innerHTML = `${ringSvg(r.done, r.tasks.length)}<span>${r.done}/${r.tasks.length}</span>`;
    const allDone = r.done === r.tasks.length && r.tasks.length > 0;
    if (allDone) {
      data.completed = data.completed || {};
      data.completed['bedroom-' + n] = true;
      if (typeof emitToolEvent === 'function') emitToolEvent('bedroom-' + n, { completed: true });
      if (!root.querySelector('.completion-bridge')) {
        const actions = root.querySelector('.rm-actions');
        if (actions) actions.insertAdjacentHTML('beforebegin', bridgeHtml(n, r));
      }
    } else {
      if (data.completed) delete data.completed['bedroom-' + n];
      if (typeof emitToolEvent === 'function') emitToolEvent('bedroom-' + n, { completed: false });
      const existing = root.querySelector('.completion-bridge');
      if (existing) existing.remove();
    }
  }

  function handleAddSave(root, n) {
    const nameEl = root.querySelector('.rm-add-name');
    const priceEl = root.querySelector('.rm-add-price');
    const itemName = (nameEl?.value || '').trim().slice(0, 60);
    if (!itemName) {
      if (nameEl) nameEl.focus();
      if (typeof notify === 'function') notify('Enter an item name first');
      return;
    }
    const state = readRoomState(n);
    if (ROOM_DEFS[n].items.length + state.customItems.length >= MAX_ITEMS) return;
    state.customItems.push({ name: itemName, price: safeMoney(priceEl?.value), own: false });
    addFormOpen[n] = false;
    writeRoomState(n, state, true);
    rerender(root, n);
  }

  document.addEventListener('input', e => {
    const field = e.target.closest('.rm [data-rm], .rm [data-rm-custom-price], .rm [data-rm-custom-own]');
    if (!field) return;
    const root = field.closest('.rm');
    if (!root) return;
    const n = safeRoomIdx(root.dataset.room);
    const state = readRoomState(n);
    if (field.hasAttribute('data-rm')) {
      const k = field.dataset.rm;
      state[k] = field.type === 'checkbox' ? field.checked : safeMoney(field.value);
      if (k.startsWith('own')) field.closest('.rm-row')?.classList.toggle('is-owned', field.checked);
      if (k.startsWith('task')) field.closest('label')?.classList.toggle('is-checked', field.checked);
    } else if (field.hasAttribute('data-rm-custom-price')) {
      const ci = Number(field.dataset.rmCustomPrice);
      if (state.customItems[ci]) state.customItems[ci].price = safeMoney(field.value);
    } else if (field.hasAttribute('data-rm-custom-own')) {
      const ci = Number(field.dataset.rmCustomOwn);
      if (state.customItems[ci]) {
        state.customItems[ci].own = field.checked;
        field.closest('.rm-row')?.classList.toggle('is-owned', field.checked);
      }
    }
    writeRoomState(n, state, true);
    updateSummaryDom(root, n);
  });

  document.addEventListener('change', e => {
    const num = e.target;
    if (!num.matches || !num.matches('.rm input[type="number"]')) return;
    const root = num.closest('.rm');
    if (!root) return;
    const n = safeRoomIdx(root.dataset.room);
    const state = readRoomState(n);
    if (num.hasAttribute('data-rm')) {
      const key = num.dataset.rm;
      const fallback = key === 'budget' ? ROOM_DEFS[n].limit : (ROOM_DEFS[n].items[Number(key.slice(5))]?.[1] ?? 0);
      num.value = Number.isFinite(state[key]) ? state[key] : fallback;
    } else if (num.hasAttribute('data-rm-custom-price')) {
      const ci = Number(num.dataset.rmCustomPrice);
      num.value = state.customItems[ci] ? state.customItems[ci].price : 0;
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches && (e.target.matches('.rm .rm-add-name') || e.target.matches('.rm .rm-add-price'))) {
      e.preventDefault();
      const root = e.target.closest('.rm');
      if (root) handleAddSave(root, safeRoomIdx(root.dataset.room));
    }
  });

  document.addEventListener('click', e => {
    const root = e.target.closest('.rm');
    if (!root) return;
    const n = safeRoomIdx(root.dataset.room);

    const swatch = e.target.closest('[data-copy]');
    if (swatch) {
      const hex = swatch.dataset.copy;
      const idx = Number(swatch.dataset.swatchIdx);
      const opening = !(activeSwatch && activeSwatch.room === n && activeSwatch.idx === idx);
      if (Number.isInteger(idx)) {
        activeSwatch = opening ? { room: n, idx } : null;
        swatchCopyStatus = opening ? { room: n, idx, text: '' } : null;
        rerender(root, n);
      }
      const reportCopy = text => {
        if (typeof notify === 'function') notify(text);
        if (opening && activeSwatch && activeSwatch.room === n && activeSwatch.idx === idx) {
          swatchCopyStatus = { room: n, idx, text };
          const curRoot = document.querySelector('.rm[data-room="' + n + '"]');
          const noteEl = curRoot?.querySelector('.rm-lrv-copy-note');
          if (noteEl) noteEl.textContent = text;
        }
      };
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(hex)
          .then(() => reportCopy('Copied to clipboard'))
          .catch(() => reportCopy('Hex ready to copy: ' + hex));
      } else {
        reportCopy('Hex ready to copy: ' + hex);
      }
      return;
    }

    if (e.target.closest('[data-room-lrv-close]')) {
      activeSwatch = null;
      swatchCopyStatus = null;
      rerender(root, n);
      return;
    }

    const lightBtn = e.target.closest('[data-room-light]');
    if (lightBtn) {
      window.applyRoomDaylight(lightBtn.dataset.roomLight);
      return;
    }

    const modeBtn = e.target.closest('[data-room-mode]');
    if (modeBtn) {
      const mode = modeBtn.dataset.roomMode;
      const state = readRoomState(n);
      const def = ROOM_DEFS[n];
      if (mode === 'zero') {
        def.items.forEach((_, i) => { state['own' + i] = true; });
        state.customItems = state.customItems.map(it => ({ ...it, own: true }));
      } else if (mode === 'under75') {
        applyUnder75(state, def);
      } else if (mode === 'sample') {
        state.budget = def.limit;
        def.items.forEach(([_, price], i) => {
          state['price' + i] = price;
          state['own' + i] = false;
        });
        state.customItems = [];
      }
      writeRoomState(n, state, true);
      rerender(root, n);
      if (typeof notify === 'function') notify(mode === 'zero' ? 'All items marked owned ($0)' : mode === 'under75' ? 'Adjusted to fit under $75' : 'Sample plan restored');
      return;
    }

    if (e.target.closest('[data-room-add-toggle]')) {
      addFormOpen[n] = true;
      rerender(root, n);
      const inp = document.querySelector('.rm[data-room="' + n + '"] .rm-add-name');
      if (inp) inp.focus();
      return;
    }
    if (e.target.closest('[data-room-add-cancel]')) {
      addFormOpen[n] = false;
      rerender(root, n);
      return;
    }
    if (e.target.closest('[data-room-add-save]')) {
      handleAddSave(root, n);
      return;
    }

    const delBtn = e.target.closest('[data-rm-del]');
    if (delBtn) {
      const ci = Number(delBtn.dataset.rmDel);
      const state = readRoomState(n);
      state.customItems.splice(ci, 1);
      writeRoomState(n, state, true);
      rerender(root, n);
      return;
    }

    if (e.target.closest('[data-room-copy]')) {
      const r = roomSheet(n);
      const lines = [
        r.name,
        r.colorMeta.map(c => `${c.name} ${c.hex} (${c.role}, LRV ${c.lrv}%)`).join(' · '),
        'Budget ' + r.usd(r.budget),
        r.summary,
        ...r.allItems.map(it => it.name + ' — ' + (it.own ? 'Already own' : r.usd(it.price))),
        ...r.tasks.map((t, i) => (r.state['task' + i] ? '✓ ' : '□ ') + t)
      ];
      copy(lines.join('\n'));
      return;
    }

    if (e.target.closest('[data-room-reset]') || e.target.closest('[data-room-preset-reset]')) {
      delete intentChip[n];
      addFormOpen[n] = false;
      if (activeSwatch && activeSwatch.room === n) { activeSwatch = null; swatchCopyStatus = null; }
      clearRoomState(n);
      rerender(root, n);
    }
  });

  window.applyRoomDaylight = function (kelvin) {
    if (!DAYLIGHTS.some(([k]) => k === kelvin)) return;
    const root = document.querySelector('.rm[data-room]');
    const n = root ? safeRoomIdx(root.dataset.room) : safeRoomIdx(typeof id !== 'undefined' ? id : 0);
    const state = readRoomState(n);
    state.daylight = kelvin;
    writeRoomState(n, state, false);
    if (root) {
      const r = roomSheet(n);
      root.dataset.daylight = kelvin;
      const pal = root.querySelector('.rm-palette');
      if (pal) pal.dataset.daylight = kelvin;
      root.querySelectorAll('[data-room-light]').forEach(btn => {
        btn.setAttribute('aria-pressed', String(btn.dataset.roomLight === kelvin));
      });
      root.querySelectorAll('[data-swatch-idx]').forEach(btn => {
        const idx = Number(btn.dataset.swatchIdx);
        const chip = btn.querySelector('i');
        if (chip && r.colorMeta[idx]) chip.style.background = tintHex(r.colorMeta[idx].hex, kelvin);
      });
      const mood = root.querySelector('.rm-mood-bar');
      if (mood) {
        mood.title = 'Proportional room palette in ' + kelvin + ' light';
        mood.querySelectorAll('span').forEach((sp, idx) => {
          if (r.colorMeta[idx]) sp.style.background = tintHex(r.colorMeta[idx].hex, kelvin);
        });
      }
      const lrvChip = root.querySelector('.rm-lrv-chip');
      if (lrvChip && activeSwatch && activeSwatch.room === n && r.colorMeta[activeSwatch.idx]) {
        lrvChip.style.background = tintHex(r.colorMeta[activeSwatch.idx].hex, kelvin);
      }
    }
  };

  window.getRoomSummary = function (rawIndex) {
    const r = roomSheet(rawIndex);
    return {
      index: r.index,
      name: r.name,
      colors: r.colors,
      colorMeta: r.colorMeta,
      budget: r.budget,
      total: r.total,
      remaining: r.remaining,
      overBudget: r.overBudget,
      items: r.allItems,
      customItems: r.customItems,
      tasks: r.tasks,
      done: r.done,
      count: r.tasks.length,
      taskCount: r.tasks.length,
      daylight: r.daylight,
      summary: r.summary,
      usd: r.usd
    };
  };

  window.getRoomData = function () {
    return ROOM_DEFS.map((_, i) => {
      const r = roomSheet(i);
      return {
        index: i,
        name: r.name,
        limit: ROOM_DEFS[i].limit,
        colors: r.colorMeta,
        items: ROOM_DEFS[i].items,
        tasks: r.tasks,
        currentBudget: r.budget,
        currentTotal: r.total,
        daylight: r.daylight,
        customItems: r.customItems
      };
    });
  };

  window.roomSheet = roomSheet;
  window.roomTool = function roomTool() {
    const n = safeRoomIdx(typeof id !== 'undefined' ? id : 0);
    applyPendingIntent(n);
    return buildHtml(n);
  };
})();
