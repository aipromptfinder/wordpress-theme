/* Daymark Next v2.0 — core shell, v3 store + migration, timers, discovery pool,
   scroll-spy TOC, clips, diagnostics, funnel/tripwire, slide-up, adhesion & JSON-LD. */
const SITE_KEYS = ['bedroom', 'recipe', 'prompts', 'coloring'];
const STORE_KEY = 'daymark-review-v3';
const LEGACY_STORE_KEY = 'daymark-review-v2';
const VALID_PRESETS = new Set(['linen', 'berry', 'indigo', 'playful']);
const TRIPWIRE_DURATION_MS = 15 * 60 * 1000;
const SLIDEUP_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000;
const SLIDEUP_DWELL_MS = 3500;
const WIDE_MQ = window.matchMedia('(min-width: 1025px)');

const $ = s => document.querySelector(s);
const by = id => document.getElementById(id);
const img = n => by('photos').content.getElementById(n).src;
const sites = {
  bedroom: ['Home Bedroom Refresh', 'Make my room plan', 'Room ideas'],
  recipe: ['Spoon & Skillet', 'Get the recipe', 'Recipes'],
  prompts: ['Prompt Atelier', 'Try this prompt', 'Prompts'],
  coloring: ['Coloring Club', 'Print this page', 'Printables']
};

const escapeText = s => String(s)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;');

const icon = pathD => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' + pathD + '</svg>';
const arrowRight = icon('<path d="M4 12h15M13 6l6 6-6 6"/>');
const arrowDown = icon('<path d="M12 4v15M6 13l6 6 6-6"/>');
const MARKS = {
  bedroom: icon('<path d="M1 16h22M4 20h16M6 16a6 6 0 0 1 12 0M12 2v4M3 6l3 3M21 6l-3 3M1 11l2 1M23 11l-2 1"/>'),
  recipe: icon('<path d="M7 3v6a2.2 2.2 0 0 0 4.4 0V3M9.2 3v18M17.2 3c-1.6 1.8-2.4 3.8-2.4 6.4 0 1.8.8 2.8 2.4 2.8V21"/>'),
  prompts: icon('<path d="M11 3l1.8 5.7L18.5 10.5l-5.7 1.8L11 18l-1.8-5.7L3.5 10.5l5.7-1.8L11 3ZM19 15l.9 2.6 2.6.9-2.6.9L19 22l-.9-2.6-2.6-.9 2.6-.9L19 15Z"/>'),
  coloring: icon('<path d="M4 20l4.4-.9L19 8.5a2.2 2.2 0 0 0-3.1-3.1L5.3 16 4 20ZM14.2 6.8l3.1 3.1M4 20h8"/>')
};
const markIcon = s => MARKS[s] || MARKS.bedroom;

let site = 'bedroom';
let id = 0;
let key = 'bedroom-0';
let story = null;
let home = false;
let inDraft = false;
let toast = null;
let adsOff = false;
let data = {};
let pendingScroll = '';
let lastWide = null;
let activeCookMode = false;
let slideUpDwellTimer = null;
let _unmountFns = [];

window.pendingIntent = null;

function isPlainObj(v) {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function safeJsonParse(raw, fallback = null) {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    const parsed = JSON.parse(raw, (k, v) => {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') return undefined;
      return v;
    });
    return parsed === undefined ? fallback : parsed;
  } catch {
    return fallback;
  }
}

function defaultStore() {
  return {
    v: 3,
    prefs: { adsOff: false, metric: false, preset: null, adhesionDismissed: false },
    bookmarks: {},
    tools: {},
    clips: {},
    tray: { bedroom: {}, recipe: { ids: [] }, prompts: {}, coloring: { stack: [] } },
    completed: {},
    funnel: {},
    draft: null,
    reviewNotes: {},
    recent: []
  };
}

function normalizeStore(raw) {
  const base = defaultStore();
  if (!isPlainObj(raw)) return base;
  if (isPlainObj(raw.prefs)) {
    base.prefs.adsOff = !!raw.prefs.adsOff;
    base.prefs.metric = !!raw.prefs.metric;
    base.prefs.preset = VALID_PRESETS.has(raw.prefs.preset) ? raw.prefs.preset : null;
    base.prefs.adhesionDismissed = !!raw.prefs.adhesionDismissed;
  }
  if (isPlainObj(raw.bookmarks)) {
    for (const [k, v] of Object.entries(raw.bookmarks)) {
      if (/^(bedroom|recipe|prompts|coloring)-[0-5]$/.test(k) && v) base.bookmarks[k] = true;
    }
  }
  if (isPlainObj(raw.tools)) {
    for (const [k, v] of Object.entries(raw.tools)) {
      if (/^(bedroom|recipe|prompts|coloring)-[0-5]$/.test(k) && isPlainObj(v)) base.tools[k] = v;
    }
  }
  if (isPlainObj(raw.clips)) {
    for (const [k, v] of Object.entries(raw.clips)) {
      if (/^(bedroom|recipe|prompts|coloring)-[0-5]$/.test(k) && Array.isArray(v)) {
        base.clips[k] = [...new Set(v.filter(x => typeof x === 'string'))];
      }
    }
  }
  if (isPlainObj(raw.tray)) {
    if (isPlainObj(raw.tray.bedroom)) base.tray.bedroom = raw.tray.bedroom;
    if (isPlainObj(raw.tray.recipe) && Array.isArray(raw.tray.recipe.ids)) {
      base.tray.recipe = { ids: [...new Set(raw.tray.recipe.ids.filter(Number.isInteger))] };
    }
    if (isPlainObj(raw.tray.prompts)) base.tray.prompts = raw.tray.prompts;
    if (isPlainObj(raw.tray.coloring) && Array.isArray(raw.tray.coloring.stack)) {
      base.tray.coloring = { stack: [...new Set(raw.tray.coloring.stack.filter(Number.isInteger))] };
    }
  }
  if (isPlainObj(raw.completed)) {
    for (const [k, v] of Object.entries(raw.completed)) {
      if (/^(bedroom|recipe|prompts|coloring)-[0-5]$/.test(k) && v) base.completed[k] = true;
    }
  }
  if (isPlainObj(raw.funnel)) {
    for (const s of SITE_KEYS) {
      const f = raw.funnel[s];
      if (isPlainObj(f) && f.stage === 'UNLOCKED') {
        base.funnel[s] = {
          stage: 'UNLOCKED',
          source: typeof f.source === 'string' ? f.source : 'inline',
          capturedAt: Number.isFinite(f.capturedAt) ? f.capturedAt : Date.now(),
          tripwireEndsAt: Number.isFinite(f.tripwireEndsAt) ? f.tripwireEndsAt : 0,
          tripwireExpired: !!f.tripwireExpired
        };
      }
    }
    if (Number.isFinite(raw.funnel.slideUpDismissedAt)) {
      base.funnel.slideUpDismissedAt = raw.funnel.slideUpDismissedAt;
    }
  }
  if (isPlainObj(raw.draft)) {
    base.draft = {
      title: typeof raw.draft.title === 'string' ? raw.draft.title.slice(0, 300) : '',
      source: typeof raw.draft.source === 'string' ? raw.draft.source.slice(0, 50000) : '',
      format: typeof raw.draft.format === 'string' ? raw.draft.format : 'auto'
    };
  }
  if (isPlainObj(raw.reviewNotes)) {
    for (const [k, v] of Object.entries(raw.reviewNotes)) {
      if (typeof v === 'string' && v.trim()) base.reviewNotes[k] = v;
    }
  }
  if (Array.isArray(raw.recent)) {
    base.recent = raw.recent.filter(x => typeof x === 'string' && /^(bedroom|recipe|prompts|coloring)\/[0-5]$/.test(x)).slice(0, 4);
  }
  return base;
}

function loadStore() {
  try {
    const v3Raw = localStorage.getItem(STORE_KEY);
    if (v3Raw) {
      const parsed = safeJsonParse(v3Raw, null);
      if (isPlainObj(parsed)) {
        data = normalizeStore(parsed);
        return;
      }
    }
    const v2Raw = localStorage.getItem(LEGACY_STORE_KEY);
    if (v2Raw) {
      const legacy = safeJsonParse(v2Raw, {});
      const migrated = defaultStore();
      if (isPlainObj(legacy)) {
        for (const s of SITE_KEYS) {
          for (let n = 0; n < 6; n++) {
            const bk = s + '-' + n;
            if (legacy[bk]) migrated.bookmarks[bk] = true;
          }
          if (legacy['signup-' + s]) {
            migrated.funnel[s] = {
              stage: 'UNLOCKED',
              source: 'migrated',
              capturedAt: Date.now(),
              tripwireEndsAt: Date.now() + TRIPWIRE_DURATION_MS,
              tripwireExpired: false
            };
          }
        }
        for (let n = 0; n < 6; n++) {
          if (isPlainObj(legacy['room' + n])) migrated.tools['bedroom-' + n] = legacy['room' + n];
        }
        if (isPlainObj(legacy.reviewNotes)) migrated.reviewNotes = legacy.reviewNotes;
      }
      data = normalizeStore(migrated);
      persist();
      localStorage.removeItem(LEGACY_STORE_KEY);
      return;
    }
  } catch {}
  data = defaultStore();
}

function persist() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  } catch {}
}

function getToolState(docKey, defaults = {}) {
  const saved = isPlainObj(data.tools?.[docKey]) ? data.tools[docKey] : null;
  return saved ? { ...defaults, ...saved } : { ...defaults };
}

function setToolState(docKey, patch) {
  if (!docKey) return;
  data.tools = isPlainObj(data.tools) ? data.tools : {};
  if (patch === null) {
    delete data.tools[docKey];
  } else if (isPlainObj(patch)) {
    const prev = isPlainObj(data.tools[docKey]) ? data.tools[docKey] : {};
    data.tools[docKey] = { ...prev, ...patch };
  }
  persist();
}

function onRouteUnmount(fn) {
  if (typeof fn === 'function') _unmountFns.push(fn);
}

function runUnmount() {
  const fns = _unmountFns;
  _unmountFns = [];
  for (const fn of fns) {
    try { fn(); } catch {}
  }
}

/* Shared wall-clock tick manager — runs ONE 250ms interval only while timers exist. */
const DM_TIMERS = (() => {
  const active = new Map();
  let intervalId = null;

  function format(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function stopIfIdle() {
    if (active.size === 0 && intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }

  function tick() {
    const now = Date.now();
    for (const [timerId, entry] of [...active.entries()]) {
      const remaining = Math.max(0, entry.endsAt - now);
      if (remaining <= 0) {
        active.delete(timerId);
        try { if (typeof entry.onTick === 'function') entry.onTick(0, '00:00'); } catch {}
        try { if (typeof entry.onDone === 'function') entry.onDone(); } catch {}
      } else {
        try { if (typeof entry.onTick === 'function') entry.onTick(remaining, format(remaining)); } catch {}
      }
    }
    stopIfIdle();
  }

  function ensureRunning() {
    if (intervalId === null && active.size > 0) {
      intervalId = setInterval(tick, 250);
    }
  }

  return {
    set(timerId, cfg) {
      if (!timerId || !cfg || !Number.isFinite(cfg.endsAt)) return;
      active.set(timerId, {
        endsAt: cfg.endsAt,
        label: cfg.label || '',
        onTick: cfg.onTick || null,
        onDone: cfg.onDone || null
      });
      const remaining = Math.max(0, cfg.endsAt - Date.now());
      if (remaining <= 0) {
        active.delete(timerId);
        try { if (typeof cfg.onTick === 'function') cfg.onTick(0, '00:00'); } catch {}
        try { if (typeof cfg.onDone === 'function') cfg.onDone(); } catch {}
        stopIfIdle();
        return;
      }
      try { if (typeof cfg.onTick === 'function') cfg.onTick(remaining, format(remaining)); } catch {}
      ensureRunning();
    },
    clear(timerId) {
      active.delete(timerId);
      stopIfIdle();
    },
    get(timerId) {
      return active.get(timerId) || null;
    },
    format
  };
})();
window.DM_TIMERS = DM_TIMERS;

function consumeIntent(docKey) {
  const intent = window.pendingIntent;
  if (!intent || typeof intent !== 'object') return null;
  if (docKey && intent.docKey && intent.docKey !== docKey) return null;
  window.pendingIntent = null;
  return intent;
}

function notify(msg) {
  clearTimeout(toast);
  by('note').textContent = msg;
  toast = setTimeout(() => { by('note').textContent = ''; }, 2600);
}

function modal(modalTitle, content) {
  hideSlideUp();
  by('heading').textContent = modalTitle;
  by('inside').innerHTML = content;
  by('inside').scrollTop = 0;
  by('panel').scrollTop = 0;
  if (!by('panel').open) by('panel').showModal();
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    notify('Copied to clipboard');
    return true;
  } catch {
    modal('Copy this text', '<p class="mini">Select the text below, then copy it.</p><textarea id="manual" aria-label="Text to copy" readonly>' + escapeText(text) + '</textarea>');
    const field = by('manual');
    field.focus();
    field.select();
    return false;
  }
}

function title(s, n) {
  return s === 'bedroom' && n === 0 ? 'A softer bedroom in one afternoon' : stories[s][n][1];
}

function deck(s, n) {
  if (s === 'coloring') return COLORING_COPY[n].deck;
  return stories[s][n][2] || '';
}

const path = (s, n) => '#' + s + '/' + n;
const pad = n => String(n).padStart(2, '0');

function rows() {
  return stories[site].map((_, i) => [site, i]);
}

function cards(list) {
  return '<div class="gallery">' + list.map(([s, n]) => {
    const done = !!data.completed?.[s + '-' + n];
    return '<a class="tile" href="' + path(s, n) + '">' +
      '<img loading="lazy" width="500" height="500" decoding="async" data-pin-nopin="true" src="' + img(s + '-' + n) + '" alt="">' +
      '<small>' + escapeText(stories[s][n][0]) + '</small>' +
      '<h3>' + escapeText(title(s, n)) + '</h3>' +
      (done ? '<span class="tile-done">✓ Done</span>' : '') +
    '</a>';
  }).join('') + '</div>';
}

function ad(kind = 'inline', slotName = '') {
  const slot = slotName || kind;
  if (kind === 'sidebar') {
    return '<aside class="ad ad-sidebar" data-ad-slot="' + escapeText(slot) + '" aria-label="Advertisement placeholder">' +
      '<span class="ad-label">Advertisement</span>' +
      '<div class="ad-frame"><small>Reserved 300 × 250</small></div>' +
    '</aside>';
  }
  return '<aside class="ad ad-inline" data-ad-slot="' + escapeText(slot) + '" aria-label="Advertisement placeholder">' +
    '<span class="ad-label">Advertisement</span>' +
    '<div class="ad-frame"><small><span class="wide">Reserved 728 × 90</span><span class="narrow">Reserved 300 × 250</span></small></div>' +
  '</aside>';
}

function progress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const value = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  by('progress').style.width = (value * 100) + '%';
  checkSlideUpEligibility(value);
}

function scrollToId(target, behavior = 'smooth') {
  const el = by(target);
  if (!el) return;
  const offset = () => (by('mast') ? by('mast').offsetHeight : 0) + 16;
  const destination = () => Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset());
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const smooth = !reduce && behavior === 'smooth';
  window.scrollTo({ top: destination(), behavior: smooth ? 'smooth' : 'instant' });
  if (!smooth) return;
  let done = false;
  const cancel = () => { done = true; cleanup(); };
  const cleanup = () => {
    window.removeEventListener('scrollend', settle);
    ['wheel', 'touchstart', 'keydown'].forEach(type => window.removeEventListener(type, cancel));
    clearTimeout(fallback);
  };
  const settle = () => {
    if (done) return;
    done = true;
    cleanup();
    const drift = el.getBoundingClientRect().top - offset();
    if (Math.abs(drift) > 4) window.scrollTo({ top: destination(), behavior: 'instant' });
  };
  window.addEventListener('scrollend', settle);
  ['wheel', 'touchstart', 'keydown'].forEach(type => window.addEventListener(type, cancel, { passive: true }));
  const fallback = setTimeout(settle, 2500);
}

function savedCount() {
  return Object.keys(data.bookmarks || {}).filter(k => data.bookmarks[k]).length;
}

function updateSavedBadge() {
  const badge = by('saved-count');
  if (!badge) return;
  const count = savedCount();
  badge.textContent = count ? String(count) : '';
  badge.hidden = !count;
}

let _avClipSeq = 0;
function getAuthorAvatarHtml(s) {
  if (s === 'bedroom') {
    return '<img class="author-avatar" data-pin-nopin="true" width="55" height="55" decoding="async" src="' + img('guide-mira') + '" alt="">';
  }
  const a = AUTHORS[s] || AUTHORS.bedroom;
  const [c1, c2, c3] = a.palette || ['#4a3fd0', '#e9e7f8', '#ff8a66'];
  const clipId = 'dm-av-clip-' + s + '-' + (++_avClipSeq);
  const motif = s === 'recipe'
    ? '<circle cx="44" cy="12" r="9" fill="' + c3 + '" opacity="0.35"/>'
    : s === 'prompts'
      ? '<polygon points="44,4 48,14 54,16 44,20" fill="' + c3 + '" opacity="0.55"/>'
      : '<path d="M36 44c6-8 14-8 18 0" fill="none" stroke="' + c3 + '" stroke-width="3" opacity="0.65"/>';
  return '<svg class="author-avatar" data-pin-nopin="true" width="55" height="55" viewBox="0 0 55 55" role="img" aria-hidden="true">' +
    '<defs><clipPath id="' + clipId + '"><circle cx="27.5" cy="27.5" r="24"/></clipPath></defs>' +
    '<rect width="55" height="55" rx="27.5" fill="' + c2 + '"/>' +
    '<g clip-path="url(#' + clipId + ')">' + motif + '</g>' +
    '<circle cx="27.5" cy="27.5" r="24" fill="none" stroke="' + c1 + '" stroke-opacity="0.28" stroke-width="1.5"/>' +
    '<text x="27.5" y="29" text-anchor="middle" dominant-baseline="middle" fill="' + c1 + '" font-family="Georgia, serif" font-weight="700" font-size="18" letter-spacing="0.04em">' + escapeText(a.initials || 'DM') + '</text>' +
  '</svg>';
}

function DM_PROGRESS_RING(done, total, label = '') {
  const safeTotal = Math.max(1, Number(total) || 1);
  const pct = Math.max(0, Math.min(100, Math.round((Number(done) || 0) / safeTotal * 100)));
  const r = 11;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - pct / 100);
  return '<span class="dm-ring" style="--ring-pct:' + pct + '%" aria-label="' + escapeText(label || (done + ' of ' + total)) + '">' +
    '<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">' +
      '<circle class="dm-ring-track" cx="14" cy="14" r="' + r + '" fill="none" stroke="currentColor" stroke-width="3"/>' +
      '<circle class="dm-ring-fill" cx="14" cy="14" r="' + r + '" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" transform="rotate(-90 14 14)" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + dashOffset.toFixed(1) + '"/>' +
    '</svg>' +
  '</span>';
}

function buildCompletionBridgeHtml(cfg = {}) {
  const kicker = cfg.kicker || 'Next logical step';
  const heading = cfg.title || 'Keep your momentum';
  const body = cfg.body || '';
  const ctaLabel = cfg.ctaLabel || 'Open pairing';
  const href = cfg.href || '#';
  const secondary = cfg.secondaryLabel
    ? '<button type="button" class="outline" ' + (cfg.secondaryAttr || '') + '>' + escapeText(cfg.secondaryLabel) + '</button>'
    : '';
  return '<aside class="completion-bridge" aria-label="' + escapeText(heading) + '">' +
    '<div class="completion-bridge-copy">' +
      '<span class="kicker">' + escapeText(kicker) + '</span>' +
      '<h3>' + escapeText(heading) + '</h3>' +
      (body ? '<p>' + escapeText(body) + '</p>' : '') +
    '</div>' +
    '<div class="completion-bridge-actions">' +
      '<a class="btn" href="' + escapeText(href) + '">' + escapeText(ctaLabel) + ' ' + arrowRight + '</a>' +
      secondary +
    '</div>' +
  '</aside>';
}

function getMakeItems(s, n) {
  if (s === 'bedroom') return BEDROOM_WINS[n] || [];
  if (s === 'recipe') return RECIPE_NOTES[n] || [];
  if (s === 'prompts') return PROMPT_TIPS;
  return COLORING_TIPS;
}

function getClippedNotes(docKey) {
  const match = String(docKey || '').match(/^(bedroom|recipe|prompts|coloring)-([0-5])$/);
  if (!match) return [];
  const [, s, numStr] = match;
  const n = Number(numStr);
  const ids = Array.isArray(data.clips?.[docKey]) ? data.clips[docKey] : [];
  const note = NOTES[s]?.[n];
  const wins = getMakeItems(s, n);
  return ids.map(clipId => {
    if (clipId === 'pro-tip' && note?.tip) {
      return { id: clipId, label: 'Field note tip', text: note.tip };
    }
    const winMatch = clipId.match(/^win-(\d+)$/);
    if (winMatch) {
      const idx = Number(winMatch[1]);
      if (wins[idx]) return { id: clipId, label: 'Quick win ' + pad(idx + 1), text: wins[idx] };
    }
    return null;
  }).filter(Boolean);
}

function updateArtifactButtons(docKey = key) {
  const clips = getClippedNotes(docKey);
  document.querySelectorAll('#page [data-artifact]').forEach(btn => {
    if (!btn.dataset.baseLabel) btn.dataset.baseLabel = btn.textContent.trim();
    btn.dataset.clipCount = String(clips.length);
    btn.textContent = clips.length
      ? btn.dataset.baseLabel + ' (' + clips.length + ' clip' + (clips.length === 1 ? '' : 's') + ')'
      : btn.dataset.baseLabel;
  });
}

function getContextualSignupCopy(s, n) {
  const base = SITE_COPY[s].lead;
  if (home || inDraft) return base;
  if (s === 'bedroom' && typeof window.getRoomSummary === 'function') {
    const summary = window.getRoomSummary(n);
    if (summary && summary.done > 0) {
      return {
        ...base,
        title: 'Save your ' + summary.name + ' checklist',
        pitch: 'You checked ' + summary.done + ' of ' + (summary.taskCount ?? summary.count) + ' styling steps (' + summary.summary + '). Get the printable room-reset sheet plus weekly plans.'
      };
    }
  }
  if (s === 'recipe' && typeof window.getRecipeMeta === 'function') {
    const meta = window.getRecipeMeta(n);
    if (meta && meta.yield) {
      return {
        ...base,
        title: 'Cook like this all week (' + meta.yield + ' ' + meta.unit + ')',
        pitch: 'Scaled this recipe to ' + meta.yield + ' ' + meta.unit + (meta.metric ? ' in metric' : '') + '? Grab seven matched dinners with one clean shopping list.'
      };
    }
  }
  return base;
}

function refreshQuickFactsDom(s, n) {
  const factsEl = document.querySelector('#page .quick-facts');
  if (factsEl) {
    factsEl.innerHTML = articleFacts(s, n).map(([label, value]) =>
      '<div><dt>' + escapeText(label) + '</dt><dd>' + escapeText(value) + '</dd></div>'
    ).join('');
  }
  const stamp = document.querySelector('#page .cover-stamp');
  if (stamp && SITE_COPY[s].badge) {
    stamp.textContent = coverBadge(s, n);
  }
}

function emitToolEvent(docKey, payload = {}) {
  if (!docKey) return;
  let dirty = false;
  if (typeof payload.completed === 'boolean') {
    if (payload.completed && !data.completed[docKey]) {
      data.completed[docKey] = true;
      dirty = true;
    } else if (!payload.completed && data.completed[docKey]) {
      delete data.completed[docKey];
      dirty = true;
    }
  }
  if (dirty) persist();

  if (typeof payload.cookMode === 'boolean') {
    activeCookMode = payload.cookMode;
    if (activeCookMode) hideSlideUp();
  }

  if (docKey === key && !home && !inDraft) {
    refreshQuickFactsDom(site, id);
    updateArtifactButtons(docKey);
    const funnel = data.funnel?.[site];
    if (!funnel || funnel.stage !== 'UNLOCKED') {
      const lead = getContextualSignupCopy(site, id);
      const t = by('signup-title');
      const p = document.querySelector('#signup .signup-copy p');
      if (t) t.textContent = lead.title;
      if (p) p.textContent = lead.pitch;
    }
  }
}

function setPreset(presetId) {
  const valid = VALID_PRESETS.has(presetId) ? presetId : null;
  data.prefs.preset = valid;
  if (valid) document.body.dataset.preset = valid;
  else delete document.body.dataset.preset;
  persist();
}

function syncAdhesion() {
  const el = by('adhesion');
  if (!el) return;
  const show = !home && !inDraft && !adsOff && !data.prefs.adhesionDismissed && window.innerWidth <= 760;
  el.hidden = !show;
  document.body.classList.toggle('has-adhesion', show);
}

function setAdhesion(enabled) {
  data.prefs.adhesionDismissed = !enabled;
  persist();
  syncAdhesion();
}

function resetDemoData() {
  DM_TIMERS.clear('tripwire-countdown');
  try {
    localStorage.removeItem(STORE_KEY);
    localStorage.removeItem(LEGACY_STORE_KEY);
  } catch {}
  data = defaultStore();
  adsOff = false;
  activeCookMode = false;
  delete document.body.dataset.preset;
  setAdsButton();
  render();
  notify('Demo data reset');
}

function isSignedUp(siteKey) {
  return data.funnel?.[siteKey]?.stage === 'UNLOCKED';
}

function tripwireHtml(siteKey) {
  const funnel = data.funnel?.[siteKey];
  const kit = TRIPWIRES[siteKey];
  if (!funnel || funnel.stage !== 'UNLOCKED' || !kit) return '';
  const now = Date.now();
  const expired = !!funnel.tripwireExpired || !funnel.tripwireEndsAt || now >= funnel.tripwireEndsAt;
  if (expired) {
    if (!funnel.tripwireExpired) {
      funnel.tripwireExpired = true;
      persist();
    }
    return '<div class="signup-tripwire is-expired">' +
      '<p>Your free guide remains unlocked above. The optional ' + escapeText(kit.title) + ' intro window has closed.</p>' +
      '<button type="button" class="text-link" data-act="reset-signup">Reset demo signup</button>' +
    '</div>';
  }
  const remaining = DM_TIMERS.format(funnel.tripwireEndsAt - now);
  return '<div class="signup-tripwire" data-tripwire-site="' + escapeText(siteKey) + '">' +
    '<div class="tripwire-head">' +
      '<span class="kicker">Thank you · Optional toolkit</span>' +
      '<span class="tripwire-timer">Intro pricing ends in <b data-tripwire-clock>' + remaining + '</b></span>' +
    '</div>' +
    '<h3>' + escapeText(kit.title) + ' <span class="tripwire-price">' + escapeText(kit.price) + '</span></h3>' +
    '<p class="tripwire-sub">' + escapeText(kit.subtitle) + '</p>' +
    '<ul class="tripwire-bullets">' + kit.bullets.map(b => '<li>' + escapeText(b) + '</li>').join('') + '</ul>' +
    '<div class="tripwire-previews">' + kit.previews.map(p =>
      '<article class="tripwire-card"><span>' + escapeText(p.tag) + '</span><b>' + escapeText(p.title) + '</b><small>' + escapeText(p.detail) + '</small></article>'
    ).join('') + '</div>' +
    '<div class="tripwire-actions">' +
      '<button type="button" class="btn" data-act="tripwire-demo">' + escapeText(kit.cta) + '</button>' +
      '<button type="button" class="text-link" data-act="reset-signup">Reset demo signup</button>' +
    '</div>' +
  '</div>';
}

function startTripwireCountdown(siteKey) {
  DM_TIMERS.clear('tripwire-countdown');
  const funnel = data.funnel?.[siteKey];
  if (!funnel || funnel.stage !== 'UNLOCKED' || funnel.tripwireExpired || !funnel.tripwireEndsAt) return;
  DM_TIMERS.set('tripwire-countdown', {
    endsAt: funnel.tripwireEndsAt,
    label: 'Intro offer',
    onTick(_ms, formatted) {
      document.querySelectorAll('[data-tripwire-clock]').forEach(el => {
        el.textContent = formatted;
      });
    },
    onDone() {
      if (data.funnel?.[siteKey]) {
        data.funnel[siteKey].tripwireExpired = true;
        persist();
      }
      document.querySelectorAll('.signup-tripwire').forEach(el => {
        el.outerHTML = tripwireHtml(siteKey);
      });
    }
  });
}

function recordSignup(siteKey = site, source = 'inline') {
  const targetSite = SITE_KEYS.includes(siteKey) ? siteKey : site;
  data.funnel = isPlainObj(data.funnel) ? data.funnel : {};
  // Privacy: NEVER store email strings anywhere.
  data.funnel[targetSite] = {
    stage: 'UNLOCKED',
    source: typeof source === 'string' ? source : 'inline',
    capturedAt: Date.now(),
    tripwireEndsAt: Date.now() + TRIPWIRE_DURATION_MS,
    tripwireExpired: false
  };
  persist();
  hideSlideUp();
  document.querySelectorAll('#signup').forEach(section => {
    section.outerHTML = signupHtml(targetSite);
  });
  startTripwireCountdown(targetSite);
  notify('Demo signup complete — nothing was sent');
}

function openThankYouTripwire(siteKey = site) {
  const targetSite = SITE_KEYS.includes(siteKey) ? siteKey : site;
  if (!isSignedUp(targetSite)) return;
  const signupEl = by('signup');
  if (signupEl) {
    scrollToId('signup');
    startTripwireCountdown(targetSite);
    return;
  }
  const lead = SITE_COPY[targetSite].lead;
  modal('Your freebie is unlocked',
    '<div class="signup-success"><span class="signup-check" aria-hidden="true">✓</span>' +
    '<div><b>You’re on the list.</b><p>' + escapeText(lead.success) + ' Nothing left this page.</p></div></div>' +
    tripwireHtml(targetSite)
  );
  startTripwireCountdown(targetSite);
}

function hideSlideUp() {
  clearTimeout(slideUpDwellTimer);
  slideUpDwellTimer = null;
  const el = by('slideup');
  if (el) el.hidden = true;
}

function slideUpEligible() {
  if (home || inDraft || isSignedUp(site) || activeCookMode) return false;
  if (by('panel')?.open) return false;
  if (document.documentElement.classList.contains('present')) return false;
  const dismissedAt = Number(data.funnel?.slideUpDismissedAt || 0);
  if (dismissedAt && Date.now() - dismissedAt < SLIDEUP_COOLDOWN_MS) return false;
  return true;
}

function renderSlideUp() {
  const el = by('slideup');
  if (!el || !slideUpEligible()) return;
  const lead = getContextualSignupCopy(site, id);
  el.innerHTML = '<button type="button" class="slideup-close" data-act="dismiss-slideup" aria-label="Dismiss signup prompt">×</button>' +
    '<span class="kicker">Free for readers</span>' +
    '<h3>' + escapeText(lead.title) + '</h3>' +
    '<p>' + escapeText(lead.pitch) + '</p>' +
    '<form class="slideup-form" data-signup="slideup">' +
      '<label class="sr-only" for="slideup-email">Email address</label>' +
      '<input id="slideup-email" name="email" type="email" autocomplete="email" inputmode="email" placeholder="you@example.com" required>' +
      '<button type="submit" class="btn">' + escapeText(lead.cta) + '</button>' +
    '</form>';
  el.hidden = false;
}

function checkSlideUpEligibility(scrollRatio) {
  const el = by('slideup');
  if (!el) return;
  if (!slideUpEligible()) {
    hideSlideUp();
    return;
  }
  if (!el.hidden) return;
  const signupEl = by('signup');
  const pastSignup = signupEl ? signupEl.getBoundingClientRect().top < window.innerHeight * 0.85 : false;
  if (scrollRatio >= 0.6 || pastSignup) {
    if (!slideUpDwellTimer) {
      slideUpDwellTimer = setTimeout(() => {
        slideUpDwellTimer = null;
        if (slideUpEligible()) renderSlideUp();
      }, SLIDEUP_DWELL_MS);
    }
  } else if (slideUpDwellTimer) {
    clearTimeout(slideUpDwellTimer);
    slideUpDwellTimer = null;
  }
}

function updateJsonLd() {
  const node = by('daymark-jsonld');
  if (!node) return;
  const baseUrl = 'https://example.daymark.local/' + site + '/';
  const graph = [];
  if (inDraft) {
    graph.push({
      '@type': 'Article',
      headline: document.querySelector('.dm-draft h1')?.textContent || 'Draft preview',
      publisher: { '@type': 'Organization', name: sites[site][0] },
      url: baseUrl + 'draft/'
    });
  } else if (home) {
    graph.push({
      '@type': 'WebSite',
      name: sites[site][0],
      url: baseUrl
    });
  } else {
    const a = AUTHORS[site];
    const pageUrl = baseUrl + 'guide-' + (id + 1) + '/';
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
        { '@type': 'ListItem', position: 2, name: SITE_COPY[site].categoryLabel, item: baseUrl + '#library' },
        { '@type': 'ListItem', position: 3, name: title(site, id), item: pageUrl }
      ]
    });
    if (site === 'recipe') {
      const [prep, cook] = RECIPE_TIMES[id];
      const meta = typeof window.getRecipeMeta === 'function' ? window.getRecipeMeta(id) : null;
      graph.push({
        '@type': 'Recipe',
        name: title(site, id),
        description: deck(site, id),
        author: { '@type': 'Person', name: a.name },
        dateModified: '2026-12-01',
        prepTime: 'PT' + prep + 'M',
        cookTime: 'PT' + cook + 'M',
        totalTime: 'PT' + (prep + cook) + 'M',
        recipeYield: meta ? meta.yield + ' ' + meta.unit : (id === 3 ? '6 cookies' : '2 servings'),
        url: pageUrl
      });
    } else if (site === 'bedroom' || site === 'coloring') {
      graph.push({
        '@type': 'HowTo',
        name: title(site, id),
        description: deck(site, id),
        author: { '@type': 'Person', name: a.name },
        dateModified: '2026-12-01',
        url: pageUrl
      });
    } else {
      graph.push({
        '@type': 'Article',
        headline: title(site, id),
        description: deck(site, id),
        author: { '@type': 'Person', name: a.name },
        dateModified: '2026-12-01',
        publisher: { '@type': 'Organization', name: sites[site][0] },
        url: pageUrl
      });
    }
  }
  node.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
}

function mastHtml() {
  const s = site;
  return '<div class="mast-inner">' +
    '<a class="brand" href="#' + s + '/home" aria-label="' + escapeText(sites[s][0]) + ' home">' + markIcon(s) + '<span>' + escapeText(sites[s][0]) + '</span></a>' +
    '<nav class="site-nav" aria-label="Primary">' +
      '<a href="#' + s + '/home"' + (home ? ' class="active" aria-current="page"' : '') + '>Home</a>' +
      '<button type="button" data-act="start"' + (!home && id === 0 ? ' class="active"' : '') + '>Start here</button>' +
      '<button type="button" data-act="library">' + escapeText(sites[s][2]) + '</button>' +
    '</nav>' +
    '<div class="tools">' +
      '<button type="button" class="icon" data-act="search" aria-label="Search all guides" title="Search (Ctrl+K)">' + icon('<circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/>') + '</button>' +
      '<button type="button" class="icon" data-act="saved" aria-label="Saved guides" title="Saved guides">' + icon('<path d="M5 3h14v18l-7-5-7 5Z"/>') + '<span class="count-badge" id="saved-count" hidden></span></button>' +
    '</div>' +
  '</div>' +
  '<nav class="mob-nav" aria-label="Mobile navigation">' +
    '<a href="#' + s + '/home"' + (home ? ' class="active" aria-current="page"' : '') + '>Home</a>' +
    '<button type="button" data-act="start"' + (!home && id === 0 ? ' class="active"' : '') + '>Start here</button>' +
    '<button type="button" data-act="library">' + escapeText(sites[s][2]) + '</button>' +
  '</nav>';
}

function footerHtml() {
  const s = site;
  const b = sites[s][0];
  return '<div class="wrap foot-grid">' +
    '<div class="foot-brand">' +
      '<a class="brand" href="#' + s + '/home">' + markIcon(s) + '<span>' + escapeText(b) + '</span></a>' +
      '<p>' + escapeText(SITE_COPY[s].footBlurb) + '</p>' +
    '</div>' +
    '<nav class="foot-col" aria-label="Explore">' +
      '<h3>Explore</h3>' +
      '<a href="#' + s + '/home">Latest guides</a>' +
      '<button type="button" data-act="start">Start here</button>' +
      '<button type="button" data-act="saved">Saved guides</button>' +
    '</nav>' +
    '<nav class="foot-col" aria-label="Fine print">' +
      '<h3>The fine print</h3>' +
      '<button type="button" data-info="about">About &amp; contact</button>' +
      '<button type="button" data-info="affiliate">Affiliate disclosure</button>' +
      '<button type="button" data-info="privacy">Privacy</button>' +
    '</nav>' +
  '</div>' +
  '<div class="wrap foot-bottom"><span>© 2026 ' + escapeText(b) + '. Sample content for design review.</span><span>No trackers · No external requests</span></div>';
}

function homePage() {
  const c = SITE_COPY[site];
  return '<div class="wrap home-wrap">' +
    homeView() +
    '<section class="home-proof" aria-labelledby="proof-title">' +
      '<div class="proof-head"><span class="kicker">' + escapeText(c.homeKicker) + '</span><h2 id="proof-title">Made to be used, not just read.</h2></div>' +
      '<div class="proof-grid">' +
        c.promises.map(([heading, text], i) =>
          '<article class="proof-card"><span class="proof-num">' + pad(i + 1) + '</span><h3>' + escapeText(heading) + '</h3><p>' + escapeText(text) + '</p></article>'
        ).join('') +
      '</div>' +
      '<div class="proof-cta"><p><b>Start with the guide everyone begins with.</b><span>' + escapeText(title(site, 0)) + '</span></p><a class="btn" href="' + path(site, 0) + '">Open the start-here guide ' + arrowRight + '</a></div>' +
    '</section>' +
    signupHtml(site) +
  '</div>';
}

function articleFacts(s, n) {
  if (s === 'bedroom') {
    if (typeof window.getRoomSummary === 'function') {
      const r = window.getRoomSummary(n);
      if (r) return [['Plan budget', r.summary], ['Progress', r.done + ' / ' + (r.taskCount ?? r.count) + ' steps']];
    }
    if (typeof roomSheet === 'function') {
      const plan = roomSheet(n);
      return [['Plan budget', plan.usd(plan.budget) + ' sample'], ['Make time', 'One afternoon']];
    }
    return [['Make time', 'One afternoon'], ['Format', 'Editable room plan']];
  }
  if (s === 'recipe') {
    const meta = typeof window.getRecipeMeta === 'function' ? window.getRecipeMeta(n) : null;
    if (meta) {
      return [
        ['Makes', meta.yield + ' ' + meta.unit + (meta.metric ? ' · metric' : ' · US')],
        ['Total time', meta.total + ' minutes']
      ];
    }
    const [prep, cook] = RECIPE_TIMES[n];
    return [['Makes', (n === 3 ? 6 : 2) + ' ' + RECIPE_UNITS[n] + ' · scales up'], ['Total time', (prep + cook) + ' minutes']];
  }
  if (s === 'prompts') {
    return [['Works with', 'Any image model'], ['Studio options', '2 directions · 4 formats']];
  }
  return [['Print size', 'US Letter · portrait'], ['Style', COLORING_COPY[n].style]];
}

function coverBadge(s, n) {
  if (s === 'recipe') {
    const meta = typeof window.getRecipeMeta === 'function' ? window.getRecipeMeta(n) : null;
    if (meta) return meta.total + ' min · ' + (meta.unit === 'cookies' ? meta.yield + ' cookies' : 'serves ' + meta.yield);
    const [prep, cook] = RECIPE_TIMES[n];
    return (prep + cook) + ' min · ' + (n === 3 ? '6 cookies' : 'serves 2');
  }
  return SITE_COPY[s].badge;
}

function breadcrumbsHtml(s, n) {
  return '<nav class="breadcrumbs" aria-label="Breadcrumb">' +
    '<a href="#' + s + '/home">Home</a>' +
    '<span aria-hidden="true">›</span>' +
    '<button type="button" data-act="library">' + escapeText(SITE_COPY[s].categoryLabel) + '</button>' +
    '<span aria-hidden="true">›</span>' +
    '<span aria-current="page">' + escapeText(stories[s][n][0]) + '</span>' +
  '</nav>';
}

function proofStripHtml(s) {
  const spec = PROOF_SPECS[s];
  if (!spec) return '';
  return '<details class="proof-strip">' +
    '<summary><b>' + escapeText(spec.badge) + '</b><span>' + escapeText(spec.summary) + '</span></summary>' +
    '<dl class="proof-strip-grid">' + spec.items.map(([label, val]) =>
      '<div><dt>' + escapeText(label) + '</dt><dd>' + escapeText(val) + '</dd></div>'
    ).join('') + '</dl>' +
  '</details>';
}

function ftcNoteHtml(s) {
  const note = SITE_COPY[s]?.ftcNote;
  if (!note) return '';
  return '<p class="ftc-note">' + escapeText(note) + '</p>';
}

function heroPhoto(s, n) {
  const heroKey = s + '-' + n;
  const pinDesc = title(s, n) + ' — ' + deck(s, n);
  const spots = s === 'bedroom' && n === 0
    ? [[68, 65, 'Layer the bed', 0], [75, 42, 'Lower the light', 1], [33, 76, 'Clear one surface', 2]].map(([x, y, label, part]) =>
        '<a class="hot" href="#part' + part + '" data-scroll="part' + part + '" style="left:' + x + '%;top:' + y + '%" aria-label="Jump to ' + label + '">+<span>' + label + '</span></a>'
      ).join('')
    : '';
  return '<figure class="hero-photo">' +
    '<img width="502" height="502" src="' + img(heroKey) + '" alt="' + escapeText(ALT[heroKey] || title(s, n)) + '" data-pin-description="' + escapeText(pinDesc) + '" fetchpriority="high" decoding="async">' +
    (SITE_COPY[s].badge ? '<span class="cover-stamp">' + escapeText(coverBadge(s, n)) + '</span>' : '') +
    spots +
    '<button type="button" class="pin" data-pin="' + heroKey + '" data-pin-title="' + escapeText(title(s, n)) + '" data-pin-summary="' + escapeText(deck(s, n)) + '" aria-label="Create a Pinterest pin from this photo"><b>P</b> Pin</button>' +
  '</figure>';
}

function createDiscoveryPool(s, n) {
  const total = stories[s].length;
  const used = new Set([n]);
  return {
    claim(count = 1) {
      const picks = [];
      for (let step = 1; step < total && picks.length < count; step++) {
        const candidate = (n + step) % total;
        if (!used.has(candidate)) {
          used.add(candidate);
          picks.push(candidate);
        }
      }
      return picks;
    }
  };
}

function tocItems(s, n) {
  const c = SITE_COPY[s];
  const items = [['tool', '01', c.toolToc]];
  let number = 2;
  if (n === 0 && WALKTHROUGHS[s]) items.push(['walkthrough', pad(number++), WALKTHROUGHS[s].toc]);
  items.push(['field-note', pad(number++), 'Field note']);
  items.push(['make-it-work', pad(number++), MAKE_META[s].title]);
  items.push(['more', pad(number++), 'Keep exploring']);
  return items;
}

function tocBlock(items) {
  return '<details class="toc" open>' +
    '<summary><span>In this guide</span><i aria-hidden="true"></i></summary>' +
    '<ol>' + items.map(([target, num, label]) =>
      '<li><a href="#' + target + '" data-scroll="' + target + '"><span>' + num + '</span>' + escapeText(label) + '</a></li>'
    ).join('') + '</ol>' +
  '</details>';
}

function setupTocScrollSpy(items) {
  if (!('IntersectionObserver' in window) || !items?.length) return;
  const links = new Map();
  items.forEach(([target]) => {
    const a = document.querySelector('.toc a[data-scroll="' + target + '"]');
    if (a) links.set(target, a);
  });
  const setCurrent = target => {
    links.forEach((a, k) => {
      if (k === target) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  };
  const visible = new Set();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target.id);
      else visible.delete(entry.target.id);
    }
    const firstVisible = items.find(([target]) => visible.has(target));
    if (firstVisible) setCurrent(firstVisible[0]);
  }, { rootMargin: '-18% 0px -65% 0px', threshold: 0 });
  items.forEach(([target]) => {
    const el = by(target);
    if (el) observer.observe(el);
  });
  onRouteUnmount(() => observer.disconnect());
}

function asidePick(s, pickIdx) {
  return '<aside class="aside-pick">' +
    '<span class="kicker">Next up</span>' +
    '<a class="pick-link" href="' + path(s, pickIdx) + '">' +
      '<img loading="lazy" width="500" height="500" decoding="async" data-pin-nopin="true" src="' + img(s + '-' + pickIdx) + '" alt="">' +
      '<span><small>' + escapeText(stories[s][pickIdx][0]) + '</small><b>' + escapeText(title(s, pickIdx)) + '</b></span>' +
    '</a>' +
  '</aside>';
}

function inlineReadNextHtml(s, pickIdx) {
  return '<aside class="read-next-card" aria-label="Read next">' +
    '<img loading="lazy" width="120" height="120" decoding="async" data-pin-nopin="true" src="' + img(s + '-' + pickIdx) + '" alt="">' +
    '<div>' +
      '<span class="kicker">Read next · ' + escapeText(stories[s][pickIdx][0]) + '</span>' +
      '<h3><a href="' + path(s, pickIdx) + '">' + escapeText(title(s, pickIdx)) + '</a></h3>' +
      '<p>' + escapeText(deck(s, pickIdx)) + '</p>' +
    '</div>' +
    '<a class="btn" href="' + path(s, pickIdx) + '">Open ' + arrowRight + '</a>' +
  '</aside>';
}

function walkthroughHtml(s) {
  const guide = WALKTHROUGHS[s];
  if (!guide) return '';
  return '<section id="walkthrough" class="walkthrough" aria-labelledby="walkthrough-title">' +
    '<div class="section-head"><span class="kicker">' + escapeText(guide.kicker) + '</span><h2 id="walkthrough-title">' + escapeText(guide.title) + '</h2><p>' + escapeText(guide.pitch) + '</p></div>' +
    guide.parts.map(([imageKey, heading, body], i) =>
      '<section class="feature' + (i % 2 ? ' flip' : '') + '" id="part' + i + '">' +
        '<figure class="feature-photo">' +
          '<img loading="lazy" width="504" height="504" decoding="async" src="' + img(imageKey) + '" alt="' + escapeText(ALT[imageKey] || heading) + '" data-pin-description="' + escapeText(heading + ' — ' + body) + '">' +
          '<button type="button" class="pin pin-small" data-pin="' + imageKey + '" data-pin-title="' + escapeText(heading) + '" data-pin-summary="' + escapeText(body) + '" aria-label="Create a Pinterest pin from ' + escapeText(heading) + '"><b>P</b> Pin</button>' +
        '</figure>' +
        '<div class="feature-copy">' +
          '<span class="feature-num">' + pad(i + 1) + '</span>' +
          '<div class="eyebrow">' + escapeText(story[0]) + '</div>' +
          '<h3>' + escapeText(heading) + '</h3>' +
          '<p>' + escapeText(body) + '</p>' +
        '</div>' +
      '</section>'
    ).join('') +
  '</section>';
}

function ideaHtml(s, n) {
  const c = SITE_COPY[s];
  let paras;
  if (s === 'coloring') {
    paras = [COLORING_COPY[n].intro, COLORING_COPY[n].second];
  } else if (IDEA_PROSE[s]?.[n]) {
    paras = IDEA_PROSE[s][n];
  } else {
    paras = [story[3], IDEA_FOLLOWUP[s]];
  }
  return '<section id="idea" class="article-prose">' +
    '<div class="section-head"><span class="kicker">' + escapeText(c.ideaKicker) + '</span><h2>' + escapeText(c.ideaTitle) + '</h2></div>' +
    paras.map(p => '<p>' + escapeText(p) + '</p>').join('') +
  '</section>';
}

function clipBtnHtml(clipId, docKey) {
  const clipped = (data.clips?.[docKey] || []).includes(clipId);
  return '<button type="button" class="clip-btn" data-clip-id="' + escapeText(clipId) + '" aria-pressed="' + clipped + '">' + (clipped ? '✓ Clipped' : '+ Clip') + '</button>';
}

function fieldNoteHtml(s, n) {
  const note = NOTES[s][n];
  const diag = DIAGNOSTICS[s]?.[n];
  const ledgerHtml = diag?.bench?.length
    ? '<details class="bench-ledger">' +
        '<summary><span>Bench-test ledger</span><small>3 verified specs</small></summary>' +
        '<table><thead><tr><th>Check</th><th>Target</th><th>Condition</th></tr></thead><tbody>' +
        diag.bench.map(([spec, res, cond]) =>
          '<tr><td>' + escapeText(spec) + '</td><td><b>' + escapeText(res) + '</b></td><td>' + escapeText(cond) + '</td></tr>'
        ).join('') +
        '</tbody></table>' +
      '</details>'
    : '';
  const symptomHtml = diag?.symptoms?.length
    ? '<div class="diag-box">' +
        '<span class="diag-label">Troubleshoot a symptom</span>' +
        '<div class="diag-chips" role="group" aria-label="Symptom checks">' +
        diag.symptoms.map((sym, i) =>
          '<button type="button" class="diag-chip" data-diag-idx="' + i + '" aria-pressed="false">' + escapeText(sym.label) + '</button>'
        ).join('') +
        '</div>' +
        '<div class="diag-answer" aria-live="polite" hidden></div>' +
      '</div>'
    : '';

  return '<section id="field-note" class="field-note" aria-labelledby="note-title">' +
    '<div class="note-top"><span>Field note</span><b>' + pad(n + 1) + ' / 06</b></div>' +
    '<h2 id="note-title">' + escapeText(note.headline) + '</h2>' +
    '<p>' + escapeText(note.body) + '</p>' +
    '<div class="pro-tip"><span>Make it easier</span><p>' + escapeText(note.tip) + '</p>' + clipBtnHtml('pro-tip', s + '-' + n) + '</div>' +
    ledgerHtml +
    symptomHtml +
  '</section>';
}

function makeItWorkHtml(s, n) {
  const meta = MAKE_META[s];
  const items = getMakeItems(s, n);
  const docKey = s + '-' + n;
  return '<section id="make-it-work" class="make-work" aria-labelledby="make-title">' +
    '<div class="section-head"><span class="kicker">' + escapeText(meta.kicker) + '</span><h2 id="make-title">' + escapeText(meta.title) + '</h2><p>' + escapeText(meta.intro) + '</p></div>' +
    '<ol class="work-list">' + items.map((text, i) =>
      '<li><span class="work-index">' + pad(i + 1) + '</span><p>' + escapeText(text) + '</p>' + clipBtnHtml('win-' + i, docKey) + '</li>'
    ).join('') + '</ol>' +
  '</section>';
}

function signupHtml(s) {
  const lead = getContextualSignupCopy(s, id);
  const done = isSignedUp(s);
  return '<section id="signup" class="signup" aria-labelledby="signup-title">' +
    '<div class="signup-copy">' +
      '<span class="kicker">Free for readers</span>' +
      '<h2 id="signup-title">' + escapeText(lead.title) + '</h2>' +
      '<p>' + escapeText(lead.pitch) + '</p>' +
      '<ul>' + lead.points.map(point => '<li>' + escapeText(point) + '</li>').join('') + '</ul>' +
    '</div>' +
    '<form class="signup-form" data-signup="inline">' +
      '<div class="signup-fields"' + (done ? ' hidden' : '') + '>' +
        '<label class="sr-only" for="signup-email">Email address</label>' +
        '<input id="signup-email" name="email" type="email" autocomplete="email" inputmode="email" placeholder="you@example.com" required>' +
        '<button type="submit" class="btn">' + escapeText(lead.cta) + ' ' + arrowRight + '</button>' +
        '<small>Demo only — no email is sent or stored in this HTML prototype.</small>' +
      '</div>' +
      '<div class="signup-success" role="status"' + (done ? '' : ' hidden') + '>' +
        '<span class="signup-check" aria-hidden="true">✓</span>' +
        '<div><b>You’re on the list.</b><p>' + escapeText(lead.success) + ' Nothing left this page.</p></div>' +
      '</div>' +
      (done ? tripwireHtml(s) : '') +
    '</form>' +
  '</section>';
}

function authorHtml(s) {
  const a = AUTHORS[s];
  return '<section id="author" class="author-box" aria-label="About the author">' +
    getAuthorAvatarHtml(s) +
    '<div class="author-copy">' +
      '<span class="kicker">The writer</span>' +
      '<h3>' + escapeText(a.name) + ' · ' + escapeText(a.role) + '</h3>' +
      '<p>' + escapeText(a.bio) + '</p>' +
      '<button type="button" class="text-link" data-act="library">More guides by ' + escapeText(a.name.split(' ')[0]) + ' ' + arrowRight + '</button>' +
    '</div>' +
  '</section>';
}

function relatedHtml(s, indices) {
  return '<section id="more" class="related" aria-labelledby="more-title">' +
    '<div class="section-head row">' +
      '<div><span class="kicker">More from ' + escapeText(sites[s][0]) + '</span><h2 id="more-title">Keep exploring</h2></div>' +
      '<button type="button" class="text-link" data-act="library">All ' + escapeText(sites[s][2].toLowerCase()) + ' ' + arrowRight + '</button>' +
    '</div>' +
    cards(indices.map(idx => [s, idx])) +
  '</section>';
}

function toolHtml() {
  if (site === 'bedroom') return roomTool();
  if (site === 'recipe') return foodTool();
  if (site === 'prompts') return promptTool();
  return paintTool();
}

function articlePage() {
  const s = site;
  const n = id;
  const c = SITE_COPY[s];
  const a = AUTHORS[s];
  const toc = tocItems(s, n);
  const facts = articleFacts(s, n);
  const pool = createDiscoveryPool(s, n);
  const [asideIdx] = pool.claim(1);
  const [inlineIdx] = pool.claim(1);
  const relatedIdxs = pool.claim(3);
  const pair = PAIRINGS[s]?.[n];
  const bridge = pair
    ? buildCompletionBridgeHtml({
        kicker: pair.label,
        title: title(s, pair.target),
        body: pair.reason,
        ctaLabel: 'Open guide ' + pad(pair.target + 1),
        href: path(s, pair.target),
        secondaryLabel: c.toolName + ' sheet',
        secondaryAttr: 'data-artifact="' + (s === 'bedroom' ? 'room' : s === 'prompts' ? 'prompt' : s) + '"'
      })
    : '';

  return '<div class="wrap story-wrap">' +
    breadcrumbsHtml(s, n) +
    '<header class="story-hero">' +
      heroPhoto(s, n) +
      '<div class="story-head">' +
        '<div class="eyebrow"><span>' + escapeText(story[0]) + '</span><i></i><span>Guide ' + pad(n + 1) + ' / 06</span></div>' +
        '<h1>' + escapeText(title(s, n)) + '</h1>' +
        '<p class="lead">' + escapeText(deck(s, n)) + '</p>' +
        '<div class="byline">' +
          getAuthorAvatarHtml(s) +
          '<div><b>By ' + escapeText(a.name) + '</b><span>' + escapeText(a.role) + ' · Updated Dec 2026 · ' + READ_TIME[s][n] + ' min read</span></div>' +
        '</div>' +
        '<dl class="quick-facts">' + facts.map(([label, value]) =>
          '<div><dt>' + escapeText(label) + '</dt><dd>' + escapeText(value) + '</dd></div>'
        ).join('') + '</dl>' +
        '<div class="story-actions">' +
          '<a class="btn" href="#tool" data-scroll="tool">' + escapeText(c.toolCta) + ' ' + arrowDown + '</a>' +
          (s === 'coloring' ? '<button type="button" class="outline" data-act="print-blank">Print blank page</button>' : '') +
          '<button type="button" class="outline" data-act="save" aria-pressed="' + (!!data.bookmarks[key]) + '">' + (data.bookmarks[key] ? 'Saved ✓' : 'Bookmark') + '</button>' +
          '<button type="button" class="outline" data-act="copy-link">Copy link</button>' +
        '</div>' +
        proofStripHtml(s) +
      '</div>' +
    '</header>' +
    '<div class="story-grid">' +
      '<aside class="story-aside" aria-label="Guide navigation">' +
        tocBlock(toc) +
        '<div class="aside-sticky">' +
          ad('sidebar') +
          asidePick(s, asideIdx) +
        '</div>' +
      '</aside>' +
      '<article class="story-main">' +
        ftcNoteHtml(s) +
        '<div class="tool-stage">' + toolHtml() + '</div>' +
        ad('inline', 'mid') +
        ideaHtml(s, n) +
        (n === 0 ? walkthroughHtml(s) : '') +
        inlineReadNextHtml(s, inlineIdx) +
        fieldNoteHtml(s, n) +
        makeItWorkHtml(s, n) +
        bridge +
        ad('inline', 'bottom') +
        signupHtml(s) +
        authorHtml(s) +
        relatedHtml(s, relatedIdxs) +
      '</article>' +
    '</div>' +
  '</div>';
}

function openInfo(kind) {
  const b = sites[site][0];
  const c = SITE_COPY[site];
  const titles = { about: 'About & contact', affiliate: 'Affiliate disclosure', privacy: 'Privacy' };
  const fields = {
    about: '<div class="info-page"><span class="kicker">About &amp; contact</span><h3>' + escapeText(b) + '</h3><p>' + escapeText(c.about) + '</p>' +
      '<p><b>Contact:</b> hello@' + site + '.example · We reply within two business days.</p>' +
      '<p class="mini">This is a sample page. In the live WordPress theme, the setup wizard creates a normal page with starter copy like this for you to edit in the block editor.</p></div>',
    affiliate: '<div class="info-page"><span class="kicker">Sample starter page</span><h3>How we make money</h3>' +
      '<p>' + escapeText(b) + ' may earn a small commission when you buy through some links in our guides, at no extra cost to you. We only recommend products we would use ourselves, and a commission never changes what we write.</p>' +
      '<p>Whenever a guide contains an affiliate link, the disclosure appears clearly before the first link. Prices and availability are accurate at the time of publishing.</p>' +
      '<p class="mini">This disclosure is starter copy. The live theme lets you set your own disclosure once and shows it under every post automatically.</p></div>',
    privacy: '<div class="info-page"><span class="kicker">Sample starter page</span><h3>Your privacy, in plain words</h3>' +
      '<p>This HTML prototype keeps bookmarks, tool edits, clipped notes and signup status flags only in your browser’s local storage under <code>daymark-review-v3</code>. Email addresses are never stored, nothing is sent to a server, and no trackers or external scripts are loaded.</p>' +
      '<p>In the live WordPress theme, this page would explain what your site collects—such as email addresses for freebies, basic analytics and advertising partners—and how readers can ask for their data to be removed.</p>' +
      '<p class="mini">Nothing you enter here leaves this page.</p>' +
      '<p><button type="button" class="outline" data-act="reset-all">Reset all demo data</button></p></div>'
  };
  modal(titles[kind] || 'Information', fields[kind] || '');
}

function go(s, n) {
  if (by('panel').open) by('panel').close();
  const target = path(s, n);
  if (location.hash === target) render();
  else location.hash = target;
}

function goLibrary() {
  const target = path(site, 'home');
  if (location.hash === target) {
    render();
    requestAnimationFrame(() => scrollToId('dmh-heading', 'smooth'));
  } else {
    pendingScroll = 'dmh-heading';
    location.hash = target;
  }
}

function parseRoute(hash) {
  const match = (hash || '').match(/^#(bedroom|recipe|prompts|coloring)\/(home|[0-5])$/);
  if (!match) return null;
  return { site: match[1], home: match[2] === 'home', id: match[2] === 'home' ? 0 : Number(match[2]) };
}

function recordRecent(route) {
  if (!route || route.home) return;
  const tag = route.site + '/' + route.id;
  data.recent = [tag, ...(data.recent || []).filter(x => x !== tag)].slice(0, 4);
  persist();
}

function render() {
  runUnmount();
  hideSlideUp();
  activeCookMode = false;
  inDraft = false;

  const route = parseRoute(location.hash) || { site: 'bedroom', home: false, id: 0 };
  site = route.site;
  home = route.home;
  id = route.id;
  if (by('panel').open) by('panel').close();
  key = site + '-' + id;
  story = stories[site][id];

  recordRecent(route);

  document.body.className = site + (home ? ' is-home' : ' is-article') + (adsOff ? ' clean' : '');
  if (data.prefs.preset) document.body.dataset.preset = data.prefs.preset;
  else delete document.body.dataset.preset;

  document.title = (home ? 'Home' : title(site, id)) + ' · ' + sites[site][0] + ' — Daymark review';
  by('site').value = site;
  by('mast').innerHTML = mastHtml();
  updateSavedBadge();
  by('page').innerHTML = home ? homePage() : articlePage();
  by('foot').innerHTML = footerHtml();

  lastWide = WIDE_MQ.matches;
  const toc = document.querySelector('.toc');
  if (toc) toc.open = lastWide;

  if (!home) {
    setupTocScrollSpy(tocItems(site, id));
    updateArtifactButtons(key);
  }

  startTripwireCountdown(site);
  syncAdhesion();
  updateJsonLd();

  if (pendingScroll) {
    const target = pendingScroll;
    pendingScroll = '';
    requestAnimationFrame(() => { scrollToId(target, 'auto'); progress(); });
  } else {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }
  progress();
}

function setAdsButton() {
  const button = by('ads');
  button.textContent = adsOff ? 'Ads off' : 'Ads on';
  button.setAttribute('aria-pressed', String(!adsOff));
  button.title = adsOff ? 'Show ad placeholders' : 'Hide ad placeholders';
}

function printBlankColoringPage() {
  document.querySelectorAll('body > .paint-print').forEach(node => node.remove());
  const pageImg = document.createElement('img');
  pageImg.className = 'paint-print';
  pageImg.alt = '';
  pageImg.src = img(site + '-' + id);
  const cleanup = () => pageImg.remove();
  window.addEventListener('afterprint', cleanup, { once: true });
  document.body.append(pageImg);
  if (pageImg.complete) window.print();
  else pageImg.onload = () => window.print();
}

function handleDocumentClick(e) {
  const scrollLink = e.target.closest('[data-scroll]');
  if (scrollLink) {
    e.preventDefault();
    const target = scrollLink.dataset.scroll;
    const toc = scrollLink.closest('.toc');
    if (toc && !WIDE_MQ.matches) toc.open = false;
    scrollToId(target);
    return;
  }

  const info = e.target.closest('[data-info]');
  if (info) {
    openInfo(info.dataset.info);
    return;
  }

  const pin = e.target.closest('[data-pin]');
  if (pin) {
    const ctx = {
      imageKey: pin.dataset.pin,
      heading: pin.dataset.pinTitle || title(site, id),
      summary: pin.dataset.pinSummary || deck(site, id)
    };
    pinStudio(pin.dataset.pin, ctx);
    return;
  }

  const clipBtn = e.target.closest('[data-clip-id]');
  if (clipBtn) {
    const clipId = clipBtn.dataset.clipId;
    data.clips = isPlainObj(data.clips) ? data.clips : {};
    const list = Array.isArray(data.clips[key]) ? data.clips[key] : [];
    const idx = list.indexOf(clipId);
    const added = idx < 0;
    if (added) list.push(clipId);
    else list.splice(idx, 1);
    data.clips[key] = list;
    persist();
    clipBtn.setAttribute('aria-pressed', String(added));
    clipBtn.textContent = added ? '✓ Clipped' : '+ Clip';
    updateArtifactButtons(key);
    notify(added ? 'Clipped to takeaway sheet' : 'Removed from takeaway sheet');
    return;
  }

  const diagChip = e.target.closest('[data-diag-idx]');
  if (diagChip) {
    const box = diagChip.closest('.diag-box');
    const symIdx = Number(diagChip.dataset.diagIdx);
    const sym = DIAGNOSTICS[site]?.[id]?.symptoms?.[symIdx];
    if (!sym || !box) return;
    box.querySelectorAll('.diag-chip').forEach(b => b.setAttribute('aria-pressed', String(b === diagChip)));
    const answer = box.querySelector('.diag-answer');
    const patchBtn = sym.patch
      ? '<button type="button" class="outline diag-patch-btn" data-diag-patch="' + symIdx + '">' + escapeText(sym.patch.label) + ' ' + arrowRight + '</button>'
      : '';
    answer.innerHTML = '<p>' + escapeText(sym.fix) + '</p>' + patchBtn;
    answer.hidden = false;
    return;
  }

  const diagPatch = e.target.closest('[data-diag-patch]');
  if (diagPatch) {
    const symIdx = Number(diagPatch.dataset.diagPatch);
    const patch = DIAGNOSTICS[site]?.[id]?.symptoms?.[symIdx]?.patch;
    if (!patch) return;
    let applied = false;
    if (patch.type === 'prompt' && typeof window.applyPromptPatch === 'function') {
      window.applyPromptPatch(patch.text, patch.label);
      applied = true;
    } else if (patch.type === 'daylight' && typeof window.applyRoomDaylight === 'function') {
      window.applyRoomDaylight(patch.kelvin);
      applied = true;
    } else if (patch.type === 'palette' && typeof window.applyColoringPreset === 'function') {
      window.applyColoringPreset(patch.preset);
      applied = true;
    }
    scrollToId('tool');
    notify(applied ? 'Applied: ' + patch.label : 'Scrolled to tool — try this setting there');
    return;
  }

  const category = e.target.closest('[data-cat]');
  if (category) {
    const chosen = category.dataset.cat;
    category.parentElement.querySelectorAll('button').forEach(button => {
      const on = button === category;
      button.classList.toggle('active', on);
      button.setAttribute('aria-pressed', String(on));
    });
    const filtered = chosen === 'All' ? rows() : rows().filter(([, n]) => stories[site][n][0] === chosen);
    by('results').innerHTML = cards(filtered);
    return;
  }

  const tile = e.target.closest('a.tile');
  if (tile) {
    if (by('panel').open) by('panel').close();
    if (tile.hash === location.hash) {
      e.preventDefault();
      render();
    }
    return;
  }

  const button = e.target.closest('[data-act]');
  if (!button) return;
  switch (button.dataset.act) {
    case 'search':
      exploreSearch();
      break;
    case 'saved':
      exploreSaved();
      break;
    case 'start':
      go(site, 0);
      break;
    case 'library':
      goLibrary();
      break;
    case 'save': {
      const on = !data.bookmarks[key];
      if (on) data.bookmarks[key] = true;
      else delete data.bookmarks[key];
      persist();
      document.querySelectorAll('#page [data-act="save"]').forEach(saveButton => {
        saveButton.textContent = on ? 'Saved ✓' : 'Bookmark';
        saveButton.setAttribute('aria-pressed', String(on));
      });
      updateSavedBadge();
      notify(on ? 'Saved to your guides' : 'Bookmark removed');
      break;
    }
    case 'copy-link':
      copy(location.href);
      break;
    case 'print-blank':
      printBlankColoringPage();
      break;
    case 'dismiss-slideup':
      data.funnel = isPlainObj(data.funnel) ? data.funnel : {};
      data.funnel.slideUpDismissedAt = Date.now();
      persist();
      hideSlideUp();
      break;
    case 'reset-signup':
      if (data.funnel?.[site]) {
        delete data.funnel[site];
        persist();
      }
      DM_TIMERS.clear('tripwire-countdown');
      document.querySelectorAll('#signup').forEach(section => {
        section.outerHTML = signupHtml(site);
      });
      notify('Demo signup cleared');
      break;
    case 'tripwire-demo':
      notify('Demo preview only — no purchase or payment occurs');
      break;
    case 'reset-all':
      if (by('panel').open) by('panel').close();
      resetDemoData();
      break;
    case 'preview':
      previewDraft();
      break;
    case 'edit':
      by('paste').click();
      break;
    default:
      break;
  }
}

function handleSubmit(e) {
  const form = e.target.closest('form[data-signup]');
  if (!form) return;
  e.preventDefault();
  const input = form.querySelector('input[type="email"]');
  if (input && !input.checkValidity()) {
    input.reportValidity();
    return;
  }
  const source = form.dataset.signup || 'inline';
  recordSignup(site, source);
}

function initDaymark() {
  loadStore();
  adsOff = !!data.prefs.adsOff;
  if (data.prefs.preset) document.body.dataset.preset = data.prefs.preset;

  by('close').onclick = () => by('panel').close();
  by('panel').addEventListener('close', updateSavedBadge);
  by('panel').addEventListener('click', e => { if (e.target === by('panel')) by('panel').close(); });
  by('site').onchange = e => go(e.target.value, 'home');
  by('ads').onclick = () => {
    adsOff = !adsOff;
    data.prefs.adsOff = adsOff;
    persist();
    document.body.classList.toggle('clean', adsOff);
    setAdsButton();
    syncAdhesion();
    notify(adsOff ? 'Ad placeholders hidden' : 'Ad placeholders shown');
    progress();
  };
  const adClose = by('adhesion-close');
  if (adClose) adClose.onclick = () => setAdhesion(false);

  const skip = document.querySelector('.skip');
  if (skip) skip.addEventListener('click', e => { e.preventDefault(); by('page').focus(); });
  addEventListener('hashchange', () => {
    if (parseRoute(location.hash)) render();
    else {
      const target = by(decodeURIComponent(location.hash.slice(1)));
      if (target) target.scrollIntoView();
    }
  });
  addEventListener('resize', () => {
    const wide = WIDE_MQ.matches;
    if (wide !== lastWide) {
      lastWide = wide;
      const toc = document.querySelector('.toc');
      if (toc) toc.open = wide;
    }
    syncAdhesion();
    progress();
  }, { passive: true });
  addEventListener('scroll', progress, { passive: true });
  document.addEventListener('click', handleDocumentClick);
  document.addEventListener('submit', handleSubmit);
  setAdsButton();
  render();
}

window.safeJsonParse = safeJsonParse;
window.getToolState = getToolState;
window.setToolState = setToolState;
window.onRouteUnmount = onRouteUnmount;
window.consumeIntent = consumeIntent;
window.emitToolEvent = emitToolEvent;
window.getClippedNotes = getClippedNotes;
window.openThankYouTripwire = openThankYouTripwire;
window.recordSignup = recordSignup;
window.setPreset = setPreset;
window.setAdhesion = setAdhesion;
window.resetDemoData = resetDemoData;
window.updateJsonLd = updateJsonLd;
window.DM_PROGRESS_RING = DM_PROGRESS_RING;
window.buildCompletionBridgeHtml = buildCompletionBridgeHtml;
window.getAuthorAvatarHtml = getAuthorAvatarHtml;
