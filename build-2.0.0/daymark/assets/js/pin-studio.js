(() => {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function ensureModal() {
let dialog = document.getElementById('dm-modal');
if (dialog) return dialog;
dialog = document.createElement('dialog');
dialog.id = 'dm-modal';
dialog.className = 'dm-modal';
dialog.innerHTML = '<div class="dm-modal-head"><h2 id="dm-modal-title"></h2><button type="button" class="dm-modal-close" aria-label="Close dialog">×</button></div><div id="dm-modal-body"></div>';
dialog.querySelector('.dm-modal-close').onclick = () => dialog.close();
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
document.body.append(dialog);
return dialog;
}
function toast(msg) {
if (window.DaymarkUI && window.DaymarkUI.toast) { window.DaymarkUI.toast(msg); return; }
const el = document.getElementById('dm-toast');
if (el) { el.textContent = msg; setTimeout(() => { el.textContent = ''; }, 2400); }
}
function openPinStudio(meta) {
const dialog = ensureModal();
const titleEl = dialog.querySelector('#dm-modal-title');
const bodyEl = dialog.querySelector('#dm-modal-body');
const brand = meta.site || document.title;
const headline = meta.title || document.title;
const desc = [headline, meta.summary || '', brand].filter(Boolean).join(' — ').slice(0, 260);
const domain = meta.domain || location.hostname || 'yoursite.com';
const category = (meta.category || 'GUIDE').toUpperCase();
const coloring = meta.mode === 'coloring';
titleEl.textContent = 'Create a Pin';
bodyEl.innerHTML =
'<div class="dm-pin-studio-grid">' +
'<canvas id="dm-pin-canvas" width="1000" height="1500" role="img" aria-label="' + esc(headline) + ' Pin preview"></canvas>' +
'<div class="dm-pin-tools">' +
'<div class="dm-pin-size">2:3 · 1000 × 1500 px</div>' +
'<div class="dm-pin-layouts" role="group" aria-label="Choose layout">' +
'<button type="button" data-layout="editorial" aria-pressed="true">Editorial</button>' +
'<button type="button" data-layout="cover" aria-pressed="false">Cover</button>' +
'<button type="button" data-layout="cheatsheet" aria-pressed="false">Cheat Sheet</button>' +
'</div>' +
'<label class="dm-pin-field"><span>Headline</span><input type="text" id="dm-pin-title" maxlength="90" value="' + esc(headline) + '"></label>' +
'<label class="dm-pin-field"><span>Description</span><textarea id="dm-pin-desc" rows="2" maxlength="260">' + esc(desc) + '</textarea></label>' +
'<label class="dm-pin-field"><span>Domain watermark</span><input type="text" id="dm-pin-domain" maxlength="40" value="' + esc(domain) + '"></label>' +
'<div class="dm-pin-actions">' +
'<button type="button" id="dm-pin-dl" class="dm-pin-primary" disabled>Download PNG</button>' +
'<button type="button" id="dm-pin-share" disabled>Share Pin</button>' +
'</div>' +
'<div class="dm-pin-actions">' +
'<button type="button" id="dm-pin-copy">Copy description</button>' +
'<button type="button" id="dm-pin-link">Copy link</button>' +
'<a href="https://www.pinterest.com/pin-creation-tool/" target="_blank" rel="noopener noreferrer">Pinterest Create ↗</a>' +
'</div>' +
'<p class="dm-pin-note">Generated locally inside your browser. Nothing is uploaded.</p>' +
'</div>' +
'</div>';
if (!dialog.open) dialog.showModal();
const canvas = document.getElementById('dm-pin-canvas');
const ctx = canvas.getContext('2d');
const titleInput = document.getElementById('dm-pin-title');
const descInput = document.getElementById('dm-pin-desc');
const domainInput = document.getElementById('dm-pin-domain');
const dlBtn = document.getElementById('dm-pin-dl');
const shareBtn = document.getElementById('dm-pin-share');
const layoutBtns = bodyEl.querySelectorAll('[data-layout]');
const cs = getComputedStyle(document.documentElement);
const paper = cs.getPropertyValue('--paper').trim() || '#fffdf8';
const soft = cs.getPropertyValue('--soft').trim() || '#f4ede1';
const ink = cs.getPropertyValue('--ink').trim() || '#1f1a16';
const accent = cs.getPropertyValue('--accent').trim() || '#96482a';
const displayFont = cs.getPropertyValue('--display').trim() || 'Georgia, serif';
const uiFont = cs.getPropertyValue('--ui').trim() || 'system-ui, sans-serif';
let layout = 'editorial';
const photo = new Image();
function wrap(text, maxW, font) {
ctx.font = font;
const words = String(text || '').split(/\s+/).filter(Boolean);
const lines = [];
let line = '';
for (const w of words) {
const next = line ? line + ' ' + w : w;
if (line && ctx.measureText(next).width > maxW) { lines.push(line); line = w; }
else line = next;
}
if (line) lines.push(line);
return lines;
}
function drawTitle(text, cy, maxW, startSize, maxH, color) {
let size = startSize;
let lines = [text];
for (; size >= 34; size -= 2) {
lines = wrap(text, maxW, size + 'px ' + displayFont);
if (lines.length * size * 1.06 <= maxH) break;
}
ctx.fillStyle = color;
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
lines.forEach((ln, i) => ctx.fillText(ln, 500, cy + (i - (lines.length - 1) / 2) * size * 1.06, maxW));
}
function drawCover(dx, dy, dw, dh) {
const s = Math.max(dw / photo.naturalWidth, dh / photo.naturalHeight);
const w = photo.naturalWidth * s, h = photo.naturalHeight * s;
ctx.save(); ctx.beginPath(); ctx.rect(dx, dy, dw, dh); ctx.clip();
ctx.drawImage(photo, dx + (dw - w) / 2, dy + (dh - h) / 2, w, h);
ctx.restore();
}
function drawContain(dx, dy, dw, dh, pad = 32) {
const iw = dw - pad * 2, ih = dh - pad * 2;
const s = Math.min(iw / photo.naturalWidth, ih / photo.naturalHeight);
const w = photo.naturalWidth * s, h = photo.naturalHeight * s;
ctx.fillStyle = '#ffffff'; ctx.fillRect(dx, dy, dw, dh);
ctx.drawImage(photo, dx + (dw - w) / 2, dy + (dh - h) / 2, w, h);
}
function drawWatermark(light) {
const dom = domainInput.value.trim();
ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
ctx.fillStyle = light ? '#ffffff' : accent;
ctx.font = 'italic 38px ' + displayFont;
ctx.fillText(brand, 500, dom ? 1404 : 1430);
if (dom) {
ctx.fillStyle = light ? 'rgba(255,255,255,.8)' : ink;
ctx.globalAlpha = light ? 1 : 0.6;
ctx.font = '600 22px ' + uiFont;
ctx.fillText(dom, 500, 1450);
ctx.globalAlpha = 1;
}
}
function render() {
if (!photo.complete || !photo.naturalWidth) return;
const t = titleInput.value.trim() || headline;
if (layout === 'cover') {
if (coloring) {
ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 1000, 1500);
drawContain(40, 160, 920, 920, 20);
ctx.strokeStyle = accent; ctx.lineWidth = 8; ctx.strokeRect(40, 160, 920, 920);
ctx.fillStyle = accent; ctx.textAlign = 'center'; ctx.font = '700 24px ' + uiFont;
ctx.fillText('FREE PRINTABLE · ' + category, 500, 96);
drawTitle(t, 1236, 860, 76, 210, ink);
drawWatermark(false);
} else {
drawCover(0, 0, 1000, 1500);
const g = ctx.createLinearGradient(0, 480, 0, 1500);
g.addColorStop(0, 'transparent'); g.addColorStop(0.4, 'rgba(15,12,10,.68)'); g.addColorStop(1, 'rgba(15,12,10,.92)');
ctx.fillStyle = g; ctx.fillRect(0, 480, 1000, 1020);
ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.font = '700 24px ' + uiFont;
ctx.fillText(category, 500, 860);
drawTitle(t, 1110, 860, 98, 360, '#ffffff');
drawWatermark(true);
}
} else if (layout === 'cheatsheet') {
ctx.fillStyle = paper; ctx.fillRect(0, 0, 1000, 1500);
if (coloring) drawContain(0, 0, 1000, 620, 28);
else drawCover(0, 0, 1000, 620);
ctx.fillStyle = accent; ctx.fillRect(60, 586, 880, 68);
ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
ctx.font = '700 25px ' + uiFont;
ctx.fillText(category + ' · QUICK GUIDE', 500, 620);
drawTitle(t, 760, 860, 66, 170, ink);
ctx.fillStyle = soft; ctx.fillRect(60, 890, 880, 440);
ctx.fillStyle = ink; ctx.textAlign = 'center';
const summaryLines = wrap(descInput.value.trim(), 780, '30px ' + uiFont).slice(0, 6);
summaryLines.forEach((ln, i) => ctx.fillText(ln, 500, 1020 + i * 48));
drawWatermark(false);
} else {
if (coloring) drawContain(0, 0, 1000, 980, 36);
else drawCover(0, 0, 1000, 980);
ctx.fillStyle = paper; ctx.fillRect(0, 980, 1000, 520);
ctx.fillStyle = accent; ctx.textAlign = 'center'; ctx.font = '700 24px ' + uiFont;
ctx.fillText(category, 500, 1054);
drawTitle(t, 1220, 870, 88, 250, ink);
drawWatermark(false);
}
dlBtn.disabled = false;
shareBtn.disabled = !(navigator.canShare && typeof File !== 'undefined');
}
layoutBtns.forEach(btn => {
btn.onclick = () => {
layout = btn.dataset.layout;
layoutBtns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
render();
};
});
titleInput.oninput = render;
descInput.oninput = render;
domainInput.oninput = render;
dlBtn.onclick = () => {
try {
const a = document.createElement('a');
a.href = canvas.toDataURL('image/png');
a.download = (headline.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 42) || 'pin') + '-' + layout + '.png';
a.click();
toast('Pin PNG downloaded');
} catch { toast('Could not export image (cross-origin restriction).'); }
};
shareBtn.onclick = () => {
canvas.toBlob(async blob => {
if (!blob) return;
const file = new File([blob], 'pin.png', { type: 'image/png' });
if (navigator.canShare && navigator.canShare({ files: [file] })) {
try { await navigator.share({ files: [file], title: titleInput.value, text: descInput.value }); } catch {}
}
}, 'image/png');
};
document.getElementById('dm-pin-copy').onclick = async () => {
try { await navigator.clipboard.writeText(descInput.value); toast('Description copied'); }
catch { descInput.focus(); descInput.select(); }
};
document.getElementById('dm-pin-link').onclick = async () => {
const url = meta.url || location.href;
try { await navigator.clipboard.writeText(url); toast('Link copied'); }
catch { toast(url); }
};
photo.onload = render;
photo.onerror = () => { toast('Could not load image for Pin Studio.'); };
photo.src = meta.src;
}
window.DaymarkPinStudio = { open: openPinStudio };
})();