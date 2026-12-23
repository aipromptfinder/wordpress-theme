(() => {
'use strict';
const SAVE_KEY = 'daymarkSavedV2';
const dialog = document.getElementById('dm-saved-dialog');
const openBtn = document.querySelector('.dm-open');
const listEl = dialog ? dialog.querySelector('ul') : null;
const badgeEl = openBtn ? openBtn.querySelector('.dm-open-badge') : null;
function readSaves() {
try {
const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '[]');
if (!Array.isArray(raw)) return [];
return raw.filter(item => item && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.url === 'string' && new URL(item.url, location.href).origin === location.origin);
} catch { return []; }
}
function writeSaves(items) {
try { localStorage.setItem(SAVE_KEY, JSON.stringify(items)); } catch {}
}
function syncSaves() {
const items = readSaves();
if (openBtn) {
openBtn.hidden = false;
openBtn.classList.toggle('has-saves', items.length > 0);
openBtn.setAttribute('aria-label', 'Saved guides (' + items.length + ')');
}
if (badgeEl) {
badgeEl.textContent = String(items.length);
badgeEl.hidden = items.length === 0;
}
document.querySelectorAll('.dm-tile[data-story]').forEach(card => {
const btn = card.querySelector('.dm-save');
if (!btn) return;
btn.hidden = false;
btn.setAttribute('aria-pressed', String(items.some(i => i.id === card.dataset.story)));
});
if (dialog && listEl) {
const empty = dialog.querySelector('.dm-list-empty');
if (empty) empty.hidden = items.length > 0;
listEl.replaceChildren();
items.forEach(item => {
const li = document.createElement('li');
const a = document.createElement('a');
a.href = item.url;
a.textContent = item.title;
const rm = document.createElement('button');
rm.type = 'button';
rm.textContent = '×';
rm.setAttribute('aria-label', 'Remove ' + item.title);
rm.onclick = () => {
toggleSave(item);
if (listEl.querySelector('a')) listEl.querySelector('a').focus();
else dialog.querySelector('button')?.focus();
};
li.append(a, rm);
listEl.append(li);
});
}
}
function toggleSave(item) {
const items = readSaves();
const next = items.some(i => i.id === item.id)
? items.filter(i => i.id !== item.id)
: [item, ...items].slice(0, 40);
writeSaves(next);
syncSaves();
}
document.querySelectorAll('.dm-tile[data-story]').forEach(card => {
const btn = card.querySelector('.dm-save');
if (!btn) return;
btn.onclick = () => toggleSave({
id: card.dataset.story,
url: card.dataset.storyUrl || card.querySelector('a')?.href || '',
title: card.dataset.storyTitle || card.querySelector('h1,h2,h3')?.textContent?.trim() || 'Guide'
});
});
if (openBtn && dialog) {
openBtn.onclick = () => { syncSaves(); dialog.showModal(); };
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
}
addEventListener('storage', e => { if (e.key === SAVE_KEY) syncSaves(); });
syncSaves();
const filterBtns = document.querySelectorAll('.dmh-filters [data-cat]');
const tiles = document.querySelectorAll('.dmh-gallery .dm-tile');
const countEl = document.querySelector('[data-dmh-count]');
filterBtns.forEach(btn => {
btn.onclick = () => {
const cat = btn.dataset.cat;
filterBtns.forEach(b => {
const active = b === btn;
b.classList.toggle('active', active);
b.setAttribute('aria-pressed', String(active));
});
let visible = 0;
tiles.forEach(tile => {
const cats = (tile.dataset.cats || '').split(/\s+/).filter(Boolean);
const show = cat === 'all' || cats.includes(cat);
tile.hidden = !show;
if (show) visible++;
});
if (countEl) countEl.textContent = '(' + visible + ')';
};
});
const nav = document.querySelector('.dmh-nav[data-nav-posts]');
if (nav) {
let cfg = null;
try { cfg = JSON.parse(nav.dataset.navPosts || '{}'); } catch {}
if (cfg && Array.isArray(cfg.posts) && cfg.posts.length) {
const updateNav = () => {
const vals = (nav.dataset.navValues || '0-0').split('-').map(Number);
const cols = Number(cfg.cols) || 4;
const idx = (vals[0] || 0) * cols + (vals[1] || 0);
const post = cfg.posts[idx % cfg.posts.length];
const reason = (cfg.reasons && cfg.reasons[vals[1] % cfg.reasons.length]) || post.excerpt || '';
const catEl = nav.querySelector('[data-nav-cat]');
const titleEl = nav.querySelector('[data-nav-title]');
const reasonEl = nav.querySelector('[data-nav-reason]');
const linkEl = nav.querySelector('[data-nav-link]');
const metaEl = nav.querySelector('[data-nav-meta]');
if (catEl) catEl.textContent = post.category + ' · Guide ' + post.num;
if (titleEl) titleEl.textContent = post.title;
if (reasonEl) reasonEl.textContent = reason;
if (linkEl) linkEl.href = post.url;
if (metaEl) metaEl.textContent = post.minutes + ' min read';
};
nav.querySelectorAll('[data-nav-opt]').forEach(btn => {
btn.onclick = () => {
const [qi, oi] = btn.dataset.navOpt.split('-').map(Number);
const vals = (nav.dataset.navValues || '0-0').split('-').map(Number);
vals[qi] = oi;
nav.dataset.navValues = vals.join('-');
nav.querySelectorAll('[data-nav-opt]').forEach(other => {
const [oq, oo] = other.dataset.navOpt.split('-').map(Number);
other.setAttribute('aria-pressed', String(vals[oq] === oo));
});
updateNav();
};
});
}
}
})();