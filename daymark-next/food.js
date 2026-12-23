/* Recipes share one ingredient list for print, shopping, cook mode, wall-clock timers & Stove HUD. */
const foodTool = (() => {
  const recipes = [
    {
      time: [5, 15],
      ingredients: [
        ['Spaghetti', 8, 'oz', 225], ['Lemon, zested', 1], ['Unsalted butter', 2, 'tbsp', 28],
        ['Finely grated Parmesan', 0.5, 'cup', 45], ['Fresh basil leaves', 6], ['Salt & black pepper']
      ],
      stepIngs: [[1, 3], [0, 5], [0, 2, 1, 3], [1, 4, 5]],
      extraTimers: { 1: [{ label: 'Pasta boil · 10 min', ms: 10 * 60 * 1000 }] },
      steps: [
        ['Prep the sauce', 'Zest the lemon before juicing it. Grate the cheese finely. Set a mug by the colander for the pasta water.'],
        ['Save the starch', 'Boil the pasta in salted water until al dente. Reserve half a cup (120 ml) of pasta water per serving, then drain.'],
        ['Toss off the heat', 'Toss the hot spaghetti with butter, zest and a splash of pasta water. Add the cheese a little at a time, tossing as you go.'],
        ['Taste and finish', 'Stir in lemon juice to taste. Loosen with a spoonful of pasta water if needed. Tear the basil over each bowl and finish with pepper.']
      ]
    },
    {
      time: [10, 15], jump: 2,
      ingredients: [
        ['All-purpose flour', 1, 'cup', 120], ['Baking powder', 2, 'tsp', 8], ['Sugar', 1, 'tbsp', 13],
        ['Large egg', 1], ['Milk', 0.75, 'cup', 180, 'ml'], ['Melted butter', 2, 'tbsp', 28],
        ['Blueberries', 0.5, 'cup', 75], ['Salt & oil for the pan']
      ],
      stepIngs: [[0, 1, 2, 7], [3, 4, 5, 6], [7]],
      extraTimers: {},
      steps: [
        ['Whisk the dry mix', 'Combine flour, baking powder, sugar and a pinch of salt in a wide bowl.'],
        ['Fold gently', 'Beat the egg with milk and melted butter. Stir into the flour just until moist. Fold in the berries. A few lumps are fine.'],
        ['Watch for bubbles', 'Lightly oil a skillet over medium heat. Pour ¼ cup (60 ml) per pancake. When bubbles pop and the edges set, flip. Cook until golden with no wet batter in the center.']
      ]
    },
    {
      time: [10, 0],
      ingredients: [
        ['Ripe tomatoes', 2], ['Fresh mozzarella', 8, 'oz', 225], ['Olive oil', 1, 'tbsp', 15, 'ml'],
        ['Fresh basil leaves', 8], ['Balsamic vinegar & flaky salt']
      ],
      stepIngs: [[0, 1], [0, 1, 3], [2, 4]],
      extraTimers: {},
      steps: [
        ['Slice evenly', 'Drain the mozzarella and pat dry. Slice tomatoes and cheese into matching rounds.'],
        ['Build the platter', 'Overlap the rounds, alternating tomato and cheese. Tuck basil leaves between the slices.'],
        ['Season at the table', 'Drizzle with olive oil and a little balsamic vinegar. Add salt just before serving so the tomatoes stay juicy.']
      ]
    },
    {
      time: [10, 14], jump: 6,
      ingredients: [
        ['Softened butter', 0.25, 'cup', 57], ['Packed brown sugar', 1 / 3, 'cup', 70],
        ['Egg yolk', 1], ['All-purpose flour', 0.5, 'cup', 60], ['Baking soda', 1 / 8, 'tsp', 0.6],
        ['Chocolate chunks', 1 / 3, 'cup', 55]
      ],
      stepIngs: [[], [0, 1, 2, 3, 4, 5], [5]],
      extraTimers: {},
      steps: [
        ['Heat the oven', 'Preheat to 350°F (175°C). Line a baking sheet with parchment paper.'],
        ['Mix the dough', 'Cream the butter with brown sugar. Stir in the yolk, then fold in the flour, baking soda and chocolate.'],
        ['Portion and bake', 'Shape one ball per cookie. Space 2 inches apart on the sheet. Bake for 11–14 minutes until the edges are golden and the centers are set. Cool on the tray.']
      ]
    },
    {
      time: [5, 7],
      ingredients: [
        ['Cremini mushrooms', 8, 'oz', 225], ['Olive oil', 1, 'tbsp', 15, 'ml'], ['Butter', 1, 'tbsp', 14],
        ['Garlic clove, minced', 1], ['Thyme leaves', 1, 'tsp', 1], ['Salt & pepper']
      ],
      stepIngs: [[0], [1, 0], [2, 3, 4, 5]],
      extraTimers: {},
      steps: [
        ['Dry before slicing', 'Wipe the mushrooms clean and slice evenly. Pat away any moisture so the slices brown.'],
        ['Leave room to sear', 'Heat oil over medium-high heat. Cook in a single layer, turning occasionally, for about 6 minutes. Work in batches if necessary.'],
        ['Finish with butter', 'Reduce the heat. Add butter, garlic and thyme. Toss for about 1 minute until fragrant, then season.']
      ]
    },
    {
      time: [5, 0],
      ingredients: [
        ['Raspberries', 0.5, 'cup', 62], ['Honey', 1, 'tsp', 7],
        ['Greek yogurt', 1, 'cup', 245], ['Granola', 0.25, 'cup', 30]
      ],
      stepIngs: [[0, 1], [2, 0], [3, 0]],
      extraTimers: {},
      steps: [
        ['Make a berry ripple', 'Mash most of the berries with honey. Leave a few pieces whole for texture.'],
        ['Layer the glasses', 'Alternate spoonfuls of yogurt and crushed berries in each glass. Reserve the whole berries for the top.'],
        ['Keep the crunch', 'Add granola and the whole berries just before serving.']
      ]
    }
  ];

  const FALLBACK_PAIRINGS = [2, 5, 0, 5, 0, 1];
  const localTimers = new Map();
  let tickTimer = null;
  let wakeLock = null;
  let wakeWanted = false;
  let activeDockTimerKey = null;
  let finishedFlag = {};
  let intentChip = {};
  let unmountBound = false;

  function safeIdx(raw) {
    const n = Number(raw);
    return Number.isFinite(n) ? Math.max(0, Math.min(recipes.length - 1, Math.floor(n))) : 0;
  }

  function isMetric() {
    return !!(data && data.prefs && data.prefs.metric);
  }

  function setMetric(val) {
    data.prefs = data.prefs || {};
    data.prefs.metric = !!val;
    if (typeof persist === 'function') persist();
  }

  function defaultState(n) {
    return { yield: recipes[n].jump || 2, done: [], step: -1 };
  }

  function readRecipeState(n) {
    const toolKey = 'recipe-' + n;
    const def = defaultState(n);
    const r = recipes[n];
    const minY = r.jump === 6 ? 6 : 1;
    const maxY = (r.jump || 2) * 6;
    let raw = null;
    if (typeof getToolState === 'function') raw = getToolState(toolKey, def);
    else if (data && data.tools && data.tools[toolKey] && typeof data.tools[toolKey] === 'object') raw = data.tools[toolKey];
    const doneRaw = raw && raw.done;
    const doneArr = doneRaw instanceof Set
      ? [...doneRaw]
      : (Array.isArray(doneRaw) ? doneRaw : []);
    const done = [...new Set(doneArr.map(Number).filter(i => Number.isInteger(i) && i >= 0 && i < r.ingredients.length))];
    const yRaw = raw && Number.isFinite(Number(raw.yield)) ? Number(raw.yield) : def.yield;
    const y = Math.max(minY, Math.min(maxY, r.jump === 6 ? Math.round(yRaw / 6) * 6 || 6 : Math.round(yRaw) || minY));
    const stepRaw = raw && Number.isInteger(raw.step) ? raw.step : -1;
    const step = Math.max(-1, Math.min(r.steps.length - 1, stepRaw));
    return { yield: y, done, step };
  }

  function writeRecipeState(n, next) {
    const toolKey = 'recipe-' + n;
    const clean = {
      yield: next.yield,
      done: Array.isArray(next.done) ? next.done : [...next.done],
      step: next.step
    };
    if (typeof setToolState === 'function') setToolState(toolKey, clean);
    else {
      data.tools = data.tools || {};
      data.tools[toolKey] = clean;
      if (typeof persist === 'function') persist();
    }
  }

  function getTrayIds() {
    if (data && data.tray && data.tray.recipe && Array.isArray(data.tray.recipe.ids)) {
      return [...new Set(data.tray.recipe.ids.map(Number).filter(i => Number.isInteger(i) && i >= 0 && i < recipes.length))];
    }
    return [];
  }

  function addTrayId(n) {
    data.tray = data.tray || {};
    data.tray.recipe = data.tray.recipe || { ids: [] };
    if (!Array.isArray(data.tray.recipe.ids)) data.tray.recipe.ids = [];
    if (!data.tray.recipe.ids.includes(n)) data.tray.recipe.ids.push(n);
    if (typeof persist === 'function') persist();
  }

  function getPartner(n) {
    if (typeof PAIRINGS !== 'undefined' && PAIRINGS && Array.isArray(PAIRINGS.recipe) && PAIRINGS.recipe[n] != null) {
      const p = PAIRINGS.recipe[n];
      const idx = typeof p === 'number' ? p : (Number.isInteger(p.target) ? p.target : p.index);
      if (Number.isInteger(idx) && idx >= 0 && idx < recipes.length && idx !== n) return idx;
    }
    return FALLBACK_PAIRINGS[n] ?? ((n + 1) % recipes.length);
  }

  const amount = x => {
    const f = { 0: '', 1: '⅛', 2: '⅙', 3: '¼', 4: '⅓', 5: '⅜', 6: '½', 7: '⅝', 8: '⅔', 9: '¾', 10: '⅚', 11: '⅞' };
    const fractions = [
      [1 / 8, 1], [1 / 6, 2], [1 / 4, 3], [1 / 3, 4], [3 / 8, 5],
      [1 / 2, 6], [5 / 8, 7], [2 / 3, 8], [3 / 4, 9], [5 / 6, 10], [7 / 8, 11]
    ];
    const whole = Math.floor(x);
    if (Math.abs(x - Math.round(x)) < 0.008) return Math.round(x);
    const match = fractions.find(([v]) => Math.abs(x - whole - v) < 0.008);
    return match ? (whole || '') + f[match[1]] : +x.toFixed(2);
  };

  function formatIngredientAmount(ing, qty, metric) {
    const [, q, u = '', g, m = 'g'] = ing;
    if (metric && g) return +(g * qty).toFixed(1) + ' ' + m;
    if (q) return (amount(q * qty) + ' ' + (u === 'cup' && q * qty > 1 ? 'cups' : u)).trim();
    return 'To taste';
  }

  function formatMs(ms) {
    const clamped = Math.max(0, Math.ceil(ms / 1000));
    const mins = Math.floor(clamped / 60);
    const secs = clamped % 60;
    return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  }

  // Synthesized 2-tone chime using Web Audio API (100% CSP-safe under media-src 'none').
  function playChime() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const now = ctx.currentTime;
      [587.33, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.22);
        gain.gain.setValueAtTime(0.001, now + i * 0.22);
        gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.22 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.22 + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.22);
        osc.stop(now + i * 0.22 + 0.6);
      });
      setTimeout(() => { try { ctx.close(); } catch {} }, 1400);
    } catch {}
  }

  // Timer abstraction bridging DM_TIMERS (if present) or wall-clock Map fallback.
  function hasExternalTimers() {
    return typeof DM_TIMERS === 'object' && DM_TIMERS && typeof DM_TIMERS.set === 'function' && typeof DM_TIMERS.get === 'function';
  }

  function timerGet(tKey) {
    return localTimers.get(tKey) || null;
  }

  function timerSet(tKey, obj) {
    localTimers.set(tKey, obj);
    if (hasExternalTimers()) {
      try {
        if (!obj.paused && !obj.done && Number.isFinite(obj.endsAt)) {
          DM_TIMERS.set(tKey, {
            endsAt: obj.endsAt,
            label: obj.label,
            onTick: () => { syncTimerUi(); syncStoveHud(); },
            onDone: () => {
              const cur = localTimers.get(tKey);
              if (cur && !cur.done) {
                localTimers.set(tKey, { ...cur, remainingMs: 0, paused: false, done: true });
                playChime();
                if (typeof notify === 'function') notify(cur.label + ' — done!');
              }
              syncTimerUi();
              syncStoveHud();
            }
          });
        } else if (typeof DM_TIMERS.clear === 'function') {
          DM_TIMERS.clear(tKey);
        }
      } catch {}
    }
  }

  function timerDelete(tKey) {
    localTimers.delete(tKey);
    if (hasExternalTimers()) {
      try {
        if (typeof DM_TIMERS.clear === 'function') DM_TIMERS.clear(tKey);
        else if (typeof DM_TIMERS.remove === 'function') DM_TIMERS.remove(tKey);
      } catch {}
    }
  }

  function timerRemaining(t) {
    if (!t) return 0;
    if (t.done) return 0;
    if (t.paused) return Math.max(0, t.remainingMs || 0);
    return Math.max(0, (t.endsAt || 0) - Date.now());
  }

  function startOrToggleTimer(tKey, label, durationMs) {
    const existing = timerGet(tKey);
    if (!existing || existing.done) {
      timerSet(tKey, {
        key: tKey, label, durationMs,
        endsAt: Date.now() + durationMs,
        remainingMs: durationMs,
        paused: false, done: false
      });
      activeDockTimerKey = tKey;
      ensureTicker();
      syncTimerUi();
      syncStoveHud();
      if (!document.getElementById('live-dock') && typeof notify === 'function') notify('Timer started: ' + label);
      return;
    } else if (existing.paused) {
      const rem = Math.max(1000, existing.remainingMs || durationMs);
      timerSet(tKey, { ...existing, endsAt: Date.now() + rem, paused: false, done: false });
      activeDockTimerKey = tKey;
      ensureTicker();
    } else {
      timerSet(tKey, { ...existing, remainingMs: timerRemaining(existing), paused: true });
    }
    syncTimerUi();
    syncStoveHud();
  }

  function adjustDockTimer(action) {
    if (!activeDockTimerKey) return;
    const t = timerGet(activeDockTimerKey);
    if (!t) return;
    if (action === 'toggle') {
      startOrToggleTimer(t.key, t.label, t.durationMs);
      return;
    }
    if (action === 'plus') {
      const extra = 60 * 1000;
      if (t.paused || t.done) {
        timerSet(t.key, { ...t, remainingMs: Math.max(0, (t.remainingMs || 0) + extra), done: false, paused: true });
      } else {
        timerSet(t.key, { ...t, endsAt: Math.max(Date.now(), t.endsAt) + extra, done: false });
      }
      ensureTicker();
    } else if (action === 'reset') {
      timerDelete(t.key);
      activeDockTimerKey = findActiveTimerKey();
    }
    syncTimerUi();
    syncStoveHud();
  }

  function findActiveTimerKey() {
    for (const [k, v] of localTimers.entries()) {
      if (v && !v.done) return k;
    }
    return null;
  }

  function anyTimerActive() {
    for (const v of localTimers.values()) {
      if (v && !v.done) return true;
    }
    return false;
  }

  function ensureTicker() {
    if (hasExternalTimers()) return;
    if (tickTimer) return;
    tickTimer = setInterval(() => {
      let running = false;
      let finishedAny = false;
      for (const [k, t] of localTimers.entries()) {
        if (!t || t.paused || t.done) continue;
        const rem = timerRemaining(t);
        if (rem <= 0) {
          timerSet(k, { ...t, remainingMs: 0, paused: false, done: true });
          playChime();
          if (typeof notify === 'function') notify(t.label + ' — done!');
          finishedAny = true;
        } else {
          running = true;
        }
      }
      syncTimerUi();
      syncStoveHud();
      if (!running && !anyTimerActive()) {
        clearInterval(tickTimer);
        tickTimer = null;
      } else if (finishedAny && !running) {
        clearInterval(tickTimer);
        tickTimer = null;
      }
    }, 300);
  }

  function parseStepTimers(n, stepIdx, body) {
    const chips = [];
    const rx = /(\d+)(?:[–-](\d+))?\s*(minutes?|mins?|seconds?|secs?)/gi;
    let m;
    let idx = 0;
    while ((m = rx.exec(body)) !== null) {
      const low = Number(m[1]);
      const high = m[2] ? Number(m[2]) : null;
      const isSec = /^s/i.test(m[3]);
      const unitShort = isSec ? 'sec' : 'min';
      const label = high ? `${low}–${high} ${unitShort}` : `${low} ${unitShort}`;
      const ms = low * (isSec ? 1000 : 60 * 1000);
      chips.push({ key: `r${n}-s${stepIdx}-t${idx++}`, label, ms });
    }
    const extra = recipes[n].extraTimers && recipes[n].extraTimers[stepIdx];
    if (Array.isArray(extra)) {
      extra.forEach((ex, ei) => {
        chips.push({ key: `r${n}-s${stepIdx}-x${ei}`, label: ex.label, ms: ex.ms });
      });
    }
    return chips;
  }

  function syncTimerUi() {
    document.querySelectorAll('.fc [data-timer-key]').forEach(btn => {
      const tKey = btn.dataset.timerKey;
      const baseLabel = btn.dataset.timerLabel;
      const t = timerGet(tKey);
      btn.classList.remove('is-running', 'is-paused', 'is-done');
      if (!t) {
        btn.textContent = '⏱ ' + baseLabel;
        btn.setAttribute('aria-pressed', 'false');
      } else if (t.done) {
        btn.textContent = '✓ ' + baseLabel + ' done';
        btn.classList.add('is-done');
        btn.setAttribute('aria-pressed', 'false');
      } else if (t.paused) {
        btn.textContent = '⏸ ' + formatMs(timerRemaining(t));
        btn.classList.add('is-paused');
        btn.setAttribute('aria-pressed', 'false');
      } else {
        btn.textContent = '⏱ ' + formatMs(timerRemaining(t));
        btn.classList.add('is-running');
        btn.setAttribute('aria-pressed', 'true');
      }
    });
  }

  // Wake Lock management (silent feature detection, zero console warnings).
  async function requestWakeLock() {
    if (!wakeWanted) return;
    if (!navigator.wakeLock || typeof navigator.wakeLock.request !== 'function') return;
    try {
      if (wakeLock && !wakeLock.released) return;
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } catch { wakeLock = null; }
  }

  function releaseWakeLock() {
    wakeWanted = false;
    if (wakeLock) {
      try { wakeLock.release(); } catch {}
      wakeLock = null;
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && wakeWanted && document.getElementById('live-dock')) {
      requestWakeLock();
    }
  });

  function removeStoveHud() {
    const dock = document.getElementById('live-dock');
    if (dock) dock.remove();
  }

  function cleanupStoveHud() {
    if (tickTimer) {
      clearInterval(tickTimer);
      tickTimer = null;
    }
    releaseWakeLock();
    removeStoveHud();
  }

  function bindUnmountHook() {
    if (unmountBound) return;
    unmountBound = true;
    if (typeof onRouteUnmount === 'function') {
      onRouteUnmount(cleanupStoveHud);
    }
    window.addEventListener('hashchange', () => {
      const m = (location.hash || '').match(/^#recipe\/([0-5])$/);
      if (!m) cleanupStoveHud();
    });
  }

  function syncStoveHud() {
    const root = document.querySelector('.fc[data-recipe]');
    if (!root) { removeStoveHud(); return; }
    const n = safeIdx(root.dataset.recipe);
    const r = recipes[n];
    const s = readRecipeState(n);
    const cookActive = s.step >= 0;
    const dockTimer = (activeDockTimerKey && timerGet(activeDockTimerKey)) || (findActiveTimerKey() ? timerGet(findActiveTimerKey()) : null);
    if (!cookActive && !dockTimer) {
      releaseWakeLock();
      removeStoveHud();
      return;
    }
    bindUnmountHook();
    let dock = document.getElementById('live-dock');
    if (!dock) {
      dock = document.createElement('aside');
      dock.id = 'live-dock';
      dock.setAttribute('aria-label', 'Stove HUD');
      document.body.append(dock);
    }
    const timerHtml = dockTimer
      ? `<div class="dock-timer${dockTimer.done ? ' is-done' : ''}">
          <strong aria-live="polite">${dockTimer.done ? 'DONE' : formatMs(timerRemaining(dockTimer))}</strong>
          <span class="dock-label">${escapeText(dockTimer.label)}</span>
          <button type="button" data-dock-timer="toggle" aria-label="${dockTimer.paused ? 'Resume timer' : 'Pause timer'}">${dockTimer.done ? '↻' : (dockTimer.paused ? '▶' : '⏸')}</button>
          <button type="button" data-dock-timer="plus" aria-label="Add one minute">+1m</button>
          <button type="button" data-dock-timer="reset" aria-label="Clear timer">×</button>
        </div>`
      : `<div class="dock-timer is-idle"><span>Tap a timer chip to start</span></div>`;

    const stepHtml = cookActive
      ? `<div class="dock-step">
          <button type="button" data-dock-step="-1" aria-label="Previous step" ${s.step === 0 ? 'disabled' : ''}>←</button>
          <span>Step ${s.step + 1}/${r.steps.length}</span>
          <button type="button" data-dock-step="1" aria-label="${s.step === r.steps.length - 1 ? 'Finish recipe' : 'Next step'}">${s.step === r.steps.length - 1 ? '✓' : '→'}</button>
        </div>`
      : '';

    const canWake = !!(navigator.wakeLock && typeof navigator.wakeLock.request === 'function');
    dock.innerHTML = `${timerHtml}${stepHtml}
      <div class="dock-right">
        <button type="button" data-dock-wake aria-pressed="${wakeWanted}" title="${canWake ? 'Keep screen awake while cooking' : 'Screen wake lock unavailable'}">${wakeWanted ? 'Awake on' : 'Keep awake'}</button>
      </div>`;
  }

  function syncHeroStamp(n, s) {
    const stamp = document.querySelector('.hero-photo .cover-stamp');
    if (!stamp) return;
    const r = recipes[n];
    const total = r.time[0] + r.time[1];
    const label = r.jump === 6 ? s.yield + ' cookies' : 'serves ' + s.yield;
    stamp.textContent = total + ' min · ' + label;
  }

  function dualRingSvg(ingDone, ingTotal, stepPos, stepTotal) {
    const iPct = ingTotal > 0 ? Math.min(1, ingDone / ingTotal) : 0;
    const sPct = stepPos >= 0 && stepTotal > 0 ? Math.min(1, (stepPos + 1) / stepTotal) : 0;
    const r1 = 15, c1 = 2 * Math.PI * r1;
    const r2 = 10, c2 = 2 * Math.PI * r2;
    return `<svg class="dm-ring dm-ring-dual" viewBox="0 0 38 38" width="38" height="38" aria-hidden="true">
      <circle cx="19" cy="19" r="${r1}" fill="none" stroke="currentColor" stroke-width="2.6" opacity=".28"/>
      <circle cx="19" cy="19" r="${r1}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"
        stroke-dasharray="${c1.toFixed(2)}" stroke-dashoffset="${(c1 * (1 - iPct)).toFixed(2)}" transform="rotate(-90 19 19)"/>
      <circle cx="19" cy="19" r="${r2}" fill="none" stroke="currentColor" stroke-width="2.4" opacity=".24"/>
      <circle cx="19" cy="19" r="${r2}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"
        stroke-dasharray="${c2.toFixed(2)}" stroke-dashoffset="${(c2 * (1 - sPct)).toFixed(2)}" transform="rotate(-90 19 19)"/>
    </svg>`;
  }

  function bridgeHtml(n, s) {
    const r = recipes[n];
    const partner = getPartner(n);
    const pr = recipes[partner];
    const partnerTotal = pr.time[0] + pr.time[1];
    const partnerTitle = stories.recipe[partner]?.[1] || 'Companion dish';
    const unit = r.jump === 6 ? 'cookies' : (s.yield === 1 ? 'serving' : 'servings');
    const pairLabel = r.jump === 6
      ? `Pair with ${partnerTitle} (+${partnerTotal} min)`
      : `Pair for ${s.yield} ${unit} → Add ${partnerTitle} (+${partnerTotal} min)`;
    if (typeof buildCompletionBridgeHtml === 'function') {
      return buildCompletionBridgeHtml({
        kicker: 'Cook complete',
        title: (stories.recipe[n]?.[1] || 'Recipe') + ' finished',
        body: 'Save your scaled ' + s.yield + ' ' + unit + ' sheet or carry it straight into a paired dish.',
        ctaLabel: pairLabel,
        href: '#recipe/' + partner,
        secondaryLabel: 'Save scaled recipe sheet',
        secondaryAttr: 'data-artifact="recipe"'
      });
    }
    return `<div class="completion-bridge" role="status">
      <div class="cb-copy">
        <span class="kicker">Cook complete</span>
        <h4>${escapeText(stories.recipe[n]?.[1] || 'Recipe')} finished</h4>
        <p>Save your scaled ${escapeText(s.yield + ' ' + unit)} sheet, or pair it with another tested dish.</p>
      </div>
      <div class="cb-actions">
        <button type="button" class="btn" data-artifact="recipe">Save scaled recipe sheet</button>
        <button type="button" class="outline" data-food-pair="${partner}">${escapeText(pairLabel)}</button>
      </div>
    </div>`;
  }

  function button(action, label, aria, extra = '') {
    return '<button type="button" data-food="' + action + '" aria-label="' + aria + '" ' + extra + '>' + label + '</button>';
  }

  function applyPendingIntent(n) {
    const toolKey = 'recipe-' + n;
    const intent = typeof consumeIntent === 'function' ? consumeIntent(toolKey) : null;
    if (!intent || typeof intent !== 'object') return;
    const r = recipes[n];
    const s = readRecipeState(n);
    const minY = r.jump === 6 ? 6 : 1;
    const maxY = (r.jump || 2) * 6;
    const labels = [];
    let changed = false;
    if (typeof intent.yield === 'number' && Number.isFinite(intent.yield)) {
      s.yield = Math.max(minY, Math.min(maxY, r.jump === 6 ? Math.round(intent.yield / 6) * 6 || 6 : Math.round(intent.yield)));
      changed = true;
      labels.push(s.yield + ' ' + (r.jump === 6 ? 'cookies' : (s.yield === 1 ? 'serving' : 'servings')));
    }
    if (typeof intent.metric === 'boolean') {
      setMetric(intent.metric);
      labels.push(intent.metric ? 'Metric' : 'US');
    }
    if (intent.mode === 'cook') {
      s.step = 0;
      changed = true;
      labels.push('Cook mode');
    }
    if (changed) writeRecipeState(n, s);
    if (labels.length) intentChip[n] = labels.join(' · ');
  }

  function card(n) {
    const r = recipes[n];
    const s = readRecipeState(n);
    const metric = isMetric();
    const [prep, cook] = r.time;
    const base = r.jump || 2;
    const minYield = r.jump === 6 ? 6 : 1;
    const maxYield = base * 6;
    const qty = s.yield / base;
    const unit = r.jump === 6 ? 'cookies' : (s.yield === 1 ? 'serving' : 'servings');
    const doneSet = new Set(s.done);
    const chip = intentChip[n] || '';

    const items = r.ingredients.map((ing, i) => {
      const value = formatIngredientAmount(ing, qty, metric);
      return '<label><input data-item="' + i + '" type="checkbox" ' + (doneSet.has(i) ? 'checked' : '') + '><span>' + escapeText(ing[0]) + '</span><b>' + escapeText(value) + '</b></label>';
    }).join('');

    const active = s.step >= 0;
    const method = r.steps.map(([head, body], i) => {
      const ingIndices = r.stepIngs[i] || [];
      const pillsHtml = active && ingIndices.length
        ? '<div class="fc-step-ings" role="group" aria-label="Ingredients for this step">' + ingIndices.map(ii => {
            const ing = r.ingredients[ii];
            const val = formatIngredientAmount(ing, qty, metric);
            return '<button type="button" class="fc-ing-pill' + (doneSet.has(ii) ? ' is-done' : '') + '" data-step-ing="' + ii + '" aria-pressed="' + doneSet.has(ii) + '">' + escapeText(ing[0]) + ' <b>' + escapeText(val) + '</b></button>';
          }).join('') + '</div>'
        : '';
      const timers = parseStepTimers(n, i, body);
      const timerHtml = timers.length
        ? '<div class="fc-timer-row">' + timers.map(tc => {
            const t = timerGet(tc.key);
            const cls = t ? (t.done ? ' is-done' : t.paused ? ' is-paused' : ' is-running') : '';
            const txt = t ? (t.done ? '✓ ' + tc.label + ' done' : (t.paused ? '⏸ ' : '⏱ ') + formatMs(timerRemaining(t))) : '⏱ ' + tc.label;
            return '<button type="button" class="fc-timer-chip' + cls + '" data-timer-key="' + tc.key + '" data-timer-label="' + escapeText(tc.label) + '" data-timer-ms="' + tc.ms + '" aria-pressed="' + (!!t && !t.paused && !t.done) + '">' + escapeText(txt) + '</button>';
          }).join('') + '</div>'
        : '';
      return '<li ' + (active && s.step !== i ? 'hidden' : '') + '><h4>' + escapeText(head) + '</h4><p>' + escapeText(body) + '</p>' + pillsHtml + timerHtml + '</li>';
    }).join('');

    const progressSummary = `${doneSet.size}/${r.ingredients.length} prepped` + (active ? ` · Step ${s.step + 1}/${r.steps.length}` : '');
    const showBridge = !!finishedFlag[n] && !active;

    return (chip ? '<div class="preset-chip" role="status"><span>Pre-set for your pick · ' + escapeText(chip) + '</span><button type="button" data-food-preset-reset>Reset</button></div>' : '') +
      '<div class="fc-top"><span>Recipe card</span><div class="fc-top-actions">' + button('print', 'Print ↗', 'Print recipe') + '<button type="button" data-artifact="recipe">Takeaway sheet</button></div></div>' +
      '<div class="fc-head"><h2>' + escapeText(stories.recipe[n][1]) + '</h2><div class="fc-ring-wrap">' + dualRingSvg(doneSet.size, r.ingredients.length, s.step, r.steps.length) + '<span>' + escapeText(progressSummary) + '</span></div></div>' +
      '<div class="fc-clock"><span>Prep<b>' + prep + ' min</b></span><span>Cook<b>' + (cook ? cook + ' min' : 'No heat') + '</b></span><span>Total<b>' + (prep + cook) + ' min</b></span></div>' +
      '<div class="fc-tools"><div>' + button('less', '−', 'Reduce yield', s.yield <= minYield ? 'disabled' : '') + '<strong aria-live="polite">' + s.yield + ' ' + unit + '</strong>' + button('more', '+', 'Increase yield', s.yield >= maxYield ? 'disabled' : '') + '</div><div>' +
      button('us', 'US', 'US measures', 'aria-pressed="' + (!metric) + '"') + button('metric', 'Metric', 'Metric measures', 'aria-pressed="' + metric + '"') + '</div></div>' +
      '<div class="fc-list"><div class="fc-top"><h3>Ingredients</h3>' + button('reset', 'Reset', 'Reset checklist') + '</div>' +
      '<progress aria-label="Ingredients ready" value="' + doneSet.size + '" max="' + r.ingredients.length + '"></progress>' + items + '</div>' +
      '<div class="fc-guide"><div class="fc-top"><h3>' + (active ? 'Step ' + (s.step + 1) + ' of ' + r.steps.length : 'Directions') + '</h3>' + button('mode', active ? 'Show all' : 'Cook mode →', 'Toggle step-by-step view', 'aria-pressed="' + active + '"') + '</div>' +
      '<ol aria-live="polite">' + method + '</ol>' +
      (active ? '<div class="fc-top">' + button('prev', '← Back', 'Previous step', s.step ? '' : 'disabled') + button('next', s.step === r.steps.length - 1 ? 'Finish ✓' : 'Next step →', 'Advance cooking step') + '</div>' : '') +
      '</div>' +
      (showBridge ? bridgeHtml(n, s) : '');
  }

  function updateCard(root, n, focusAction, keepScroll) {
    const guide = root.querySelector('.fc-guide');
    const top = guide ? guide.getBoundingClientRect().top : 0;
    const s = readRecipeState(n);
    root.innerHTML = card(n);
    syncHeroStamp(n, s);
    syncStoveHud();
    if (focusAction) {
      const target = root.querySelector('[data-food="' + focusAction + '"]:not(:disabled)') || root.querySelector('[data-food="mode"]');
      if (target) target.focus({ preventScroll: true });
    }
    if (keepScroll) {
      const nextGuide = root.querySelector('.fc-guide');
      if (nextGuide) window.scrollBy(0, nextGuide.getBoundingClientRect().top - top);
    }
  }

  document.addEventListener('change', e => {
    const input = e.target.closest('.fc [data-item]');
    if (!input) return;
    const root = input.closest('.fc');
    const n = safeIdx(root.dataset.recipe);
    const s = readRecipeState(n);
    const set = new Set(s.done);
    set[input.checked ? 'add' : 'delete'](Number(input.dataset.item));
    s.done = [...set].sort((a, b) => a - b);
    writeRecipeState(n, s);
    const prog = root.querySelector('progress');
    if (prog) prog.value = s.done.length;
    const ring = root.querySelector('.fc-ring-wrap');
    if (ring) {
      const r = recipes[n];
      ring.innerHTML = dualRingSvg(s.done.length, r.ingredients.length, s.step, r.steps.length) +
        '<span>' + escapeText(s.done.length + '/' + r.ingredients.length + ' prepped' + (s.step >= 0 ? ' · Step ' + (s.step + 1) + '/' + r.steps.length : '')) + '</span>';
    }
  });

  document.addEventListener('click', e => {
    // Dock controls
    const dockTimerBtn = e.target.closest('#live-dock [data-dock-timer]');
    if (dockTimerBtn) {
      adjustDockTimer(dockTimerBtn.dataset.dockTimer);
      return;
    }
    const dockStepBtn = e.target.closest('#live-dock [data-dock-step]');
    if (dockStepBtn) {
      const root = document.querySelector('.fc[data-recipe]');
      if (!root) return;
      const n = safeIdx(root.dataset.recipe);
      const s = readRecipeState(n);
      const r = recipes[n];
      const delta = Number(dockStepBtn.dataset.dockStep);
      if (delta > 0 && s.step === r.steps.length - 1) {
        s.step = -1;
        finishedFlag[n] = true;
        addTrayId(n);
        data.completed = data.completed || {};
        data.completed['recipe-' + n] = true;
        if (typeof emitToolEvent === 'function') emitToolEvent('recipe-' + n, { completed: true, cookMode: false });
      } else {
        s.step = Math.max(0, Math.min(r.steps.length - 1, s.step + delta));
      }
      writeRecipeState(n, s);
      updateCard(root, n, null, false);
      return;
    }
    if (e.target.closest('#live-dock [data-dock-wake]')) {
      if (wakeWanted) {
        releaseWakeLock();
      } else {
        if (!navigator.wakeLock || typeof navigator.wakeLock.request !== 'function') {
          if (typeof notify === 'function') notify('Screen wake lock unavailable in this browser');
        } else {
          wakeWanted = true;
          requestWakeLock();
        }
      }
      syncStoveHud();
      return;
    }

    const root = e.target.closest('.fc');
    if (!root) return;
    const n = safeIdx(root.dataset.recipe);
    const r = recipes[n];

    if (e.target.closest('[data-food-preset-reset]')) {
      delete intentChip[n];
      delete finishedFlag[n];
      setMetric(false);
      writeRecipeState(n, defaultState(n));
      updateCard(root, n, null, false);
      return;
    }

    const pairLink = e.target.closest('.completion-bridge a[href^="#recipe/"]');
    if (pairLink) {
      const m = pairLink.getAttribute('href').match(/^#recipe\/([0-5])$/);
      if (m) {
        e.preventDefault();
        const partner = Number(m[1]);
        const cur = readRecipeState(n);
        const pr = recipes[partner];
        const pMin = pr.jump === 6 ? 6 : 1;
        const pMax = (pr.jump || 2) * 6;
        const scaledYield = pr.jump === 6
          ? Math.max(pMin, Math.min(pMax, Math.round(cur.yield / 6) * 6 || 6))
          : Math.max(pMin, Math.min(pMax, cur.yield));
        addTrayId(n);
        addTrayId(partner);
        const ps = readRecipeState(partner);
        ps.yield = scaledYield;
        writeRecipeState(partner, ps);
        if (typeof notify === 'function') notify('Paired dish added with ' + scaledYield + ' ' + (pr.jump === 6 ? 'cookies' : 'servings'));
        if (typeof go === 'function') go('recipe', partner);
        else location.hash = '#recipe/' + partner;
        return;
      }
    }
    const pairBtn = e.target.closest('[data-food-pair]');
    if (pairBtn) {
      const partner = safeIdx(pairBtn.dataset.foodPair);
      const cur = readRecipeState(n);
      const pr = recipes[partner];
      const pMin = pr.jump === 6 ? 6 : 1;
      const pMax = (pr.jump || 2) * 6;
      const scaledYield = pr.jump === 6
        ? Math.max(pMin, Math.min(pMax, Math.round(cur.yield / 6) * 6 || 6))
        : Math.max(pMin, Math.min(pMax, cur.yield));
      addTrayId(n);
      addTrayId(partner);
      const ps = readRecipeState(partner);
      ps.yield = scaledYield;
      writeRecipeState(partner, ps);
      if (typeof notify === 'function') notify('Paired dish added with ' + scaledYield + ' ' + (pr.jump === 6 ? 'cookies' : 'servings'));
      if (typeof go === 'function') go('recipe', partner);
      else location.hash = '#recipe/' + partner;
      return;
    }

    const stepIng = e.target.closest('[data-step-ing]');
    if (stepIng) {
      const idx = Number(stepIng.dataset.stepIng);
      const s = readRecipeState(n);
      const set = new Set(s.done);
      const nextOn = !set.has(idx);
      set[nextOn ? 'add' : 'delete'](idx);
      s.done = [...set].sort((a, b) => a - b);
      writeRecipeState(n, s);
      updateCard(root, n, null, false);
      return;
    }

    const timerBtn = e.target.closest('[data-timer-key]');
    if (timerBtn) {
      startOrToggleTimer(timerBtn.dataset.timerKey, timerBtn.dataset.timerLabel, Number(timerBtn.dataset.timerMs));
      return;
    }

    const btn = e.target.closest('[data-food]');
    if (!btn) return;
    const action = btn.dataset.food;
    const s = readRecipeState(n);
    const minYield = r.jump === 6 ? 6 : 1;
    const maxYield = (r.jump || 2) * 6;
    const step = r.jump === 6 ? 6 : 1;
    const keepScroll = ['mode', 'prev', 'next'].includes(action);

    switch (action) {
      case 'print':
        window.print();
        return;
      case 'reset':
        s.done = [];
        delete finishedFlag[n];
        break;
      case 'us':
      case 'metric':
        setMetric(action === 'metric');
        break;
      case 'less':
        s.yield = Math.max(minYield, s.yield - step);
        break;
      case 'more':
        s.yield = Math.min(maxYield, s.yield + step);
        break;
      case 'mode':
        if (s.step < 0) {
          s.step = 0;
          delete finishedFlag[n];
          addTrayId(n);
          if (typeof emitToolEvent === 'function') emitToolEvent('recipe-' + n, { cookMode: true });
        } else {
          s.step = -1;
          if (typeof emitToolEvent === 'function') emitToolEvent('recipe-' + n, { cookMode: false });
        }
        break;
      case 'prev':
        s.step = Math.max(0, s.step - 1);
        break;
      case 'next':
        if (s.step === r.steps.length - 1) {
          s.step = -1;
          finishedFlag[n] = true;
          addTrayId(n);
          data.completed = data.completed || {};
          data.completed['recipe-' + n] = true;
          if (typeof emitToolEvent === 'function') emitToolEvent('recipe-' + n, { completed: true, cookMode: false });
        } else {
          s.step += 1;
        }
        break;
    }
    writeRecipeState(n, s);
    updateCard(root, n, action, keepScroll);
  });

  window.foodArtifact = function (rawIndex) {
    const n = safeIdx(rawIndex);
    const r = recipes[n];
    const s = readRecipeState(n);
    const metric = isMetric();
    const [prep, cook] = r.time;
    const base = r.jump || 2;
    const qty = s.yield / base;
    const unit = r.jump === 6 ? 'cookies' : (s.yield === 1 ? 'serving' : 'servings');
    const total = prep + cook;
    const doneSet = new Set(s.done);
    const trayIds = getTrayIds();
    return {
      index: n,
      title: stories.recipe[n][1],
      yield: s.yield,
      yieldLabel: s.yield + ' ' + unit,
      prep, cook, total,
      system: metric ? 'Metric' : 'US',
      metric,
      activeStep: s.step,
      doneCount: doneSet.size,
      totalIngredients: r.ingredients.length,
      pairedIds: trayIds,
      ingredients: r.ingredients.map((ing, i) => ({
        name: ing[0],
        q: ing[1] || 0,
        u: ing[2] || '',
        g: ing[3] || 0,
        m: ing[4] || 'g',
        qty,
        done: doneSet.has(i),
        value: formatIngredientAmount(ing, qty, metric)
      })),
      steps: r.steps.map(([t, b]) => ({ title: t, body: b }))
    };
  };

  window.getRecipeMeta = function (rawIndex) {
    const n = safeIdx(rawIndex);
    const r = recipes[n];
    const s = readRecipeState(n);
    const [prep, cook] = r.time;
    return {
      index: n,
      title: stories.recipe[n]?.[1] || '',
      time: r.time,
      prep, cook, total: prep + cook,
      jump: r.jump || 1,
      baseYield: r.jump || 2,
      unit: r.jump === 6 ? 'cookies' : (s.yield === 1 ? 'serving' : 'servings'),
      yield: s.yield,
      metric: isMetric(),
      ingredients: r.ingredients.map(ing => [...ing]),
      steps: r.steps.map(([t, b]) => ({ title: t, body: b })),
      notes: typeof RECIPE_NOTES !== 'undefined' ? (RECIPE_NOTES[n] || []) : [],
      pairing: getPartner(n)
    };
  };

  window.getRecipeData = function () {
    return recipes.map((_, i) => window.getRecipeMeta(i));
  };

  return function foodTool() {
    const n = safeIdx(typeof id !== 'undefined' ? id : 0);
    applyPendingIntent(n);
    bindUnmountHook();
    requestAnimationFrame(() => {
      syncHeroStamp(n, readRecipeState(n));
      syncStoveHud();
      syncTimerUi();
    });
    return '<section class="work fc" id="tool" data-recipe="' + n + '">' + card(n) + '</section>';
  };
})();
