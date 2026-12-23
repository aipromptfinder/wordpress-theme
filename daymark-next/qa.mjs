// Zero-dependency Chrome DevTools Protocol QA for Daymark Next v2.0.
// Usage: node qa.mjs [--shots] [--full]
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = resolve(import.meta.dirname);
const FILE = pathToFileURL(join(ROOT, 'Daymark.html')).href;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS = process.argv.includes('--shots');
const FULL = process.argv.includes('--full');
const SHOT_DIR = join(tmpdir(), 'daymark-next-shots');
if (SHOTS) mkdirSync(SHOT_DIR, { recursive: true });

const profile = mkdtempSync(join(tmpdir(), 'dm-next-chrome-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--disable-extensions', '--disable-background-networking', '--hide-scrollbars',
  '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1280,900', 'about:blank'
], { stdio: ['ignore', 'ignore', 'pipe'] });

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function connect() {
  const portFile = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !existsSync(portFile); i++) await sleep(100);
  const port = readFileSync(portFile, 'utf8').split('\n')[0].trim();
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = list.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0;
  const pending = new Map();
  const handlers = new Map();
  ws.onmessage = ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id) {
      const p = pending.get(msg.id); pending.delete(msg.id);
      if (!p) return;
      if (msg.error) p.rej(new Error(`${p.method}: ${msg.error.message}`));
      else p.res(msg.result);
    } else if (msg.method) {
      for (const fn of handlers.get(msg.method) || []) fn(msg.params);
    }
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const id = ++seq; pending.set(id, { res, rej, method });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const on = (method, fn) => { if (!handlers.has(method)) handlers.set(method, []); handlers.get(method).push(fn); };
  return { ws, send, on };
}

const { ws, send, on } = await connect();
let currentLabel = 'startup';
const errors = [];
const consoleErrors = [];
on('Runtime.exceptionThrown', p => errors.push(`[${currentLabel}] exception: ${p.exceptionDetails.exception?.description || p.exceptionDetails.text}`));
on('Runtime.consoleAPICalled', p => { if (['error', 'warning'].includes(p.type)) consoleErrors.push(`[${currentLabel}] console.${p.type}: ${p.args.map(a => a.value ?? a.description ?? '').join(' ')}`); });
on('Log.entryAdded', p => { if (p.entry.level === 'error') errors.push(`[${currentLabel}] log: ${p.entry.text}`); });

await send('Runtime.enable');
await send('Page.enable');
await send('Log.enable');
await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
const externalRequests = [];
on('Network.requestWillBeSent', p => {
  const u = p.request.url;
  if (/^(https?:|wss?:)/i.test(u)) externalRequests.push(u);
});

async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) {
    throw new Error(`Eval failed: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}\n${expression.slice(0, 260)}`);
  }
  return r.result.value;
}

async function viewport(width, height) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await sleep(60);
}

async function openHash(hash) {
  currentLabel = hash;
  await evaluate(`(async () => {
    if (location.hash !== ${JSON.stringify('#' + hash)}) {
      location.hash = ${JSON.stringify('#' + hash)};
      await new Promise(r => setTimeout(r, 55));
    }
  })()`);
  await sleep(65);
}

async function waitFor(expr, timeout = 6000, interval = 80) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try { if (await evaluate(`Boolean(${expr})`)) return true; } catch {}
    await sleep(interval);
  }
  return false;
}

const failures = [];
const expect = (cond, msg) => { if (!cond) failures.push(msg); };

async function screenshot(name, fullPage = false) {
  let params = { format: 'png' };
  if (fullPage) {
    const m = await send('Page.getLayoutMetrics');
    const s = m.cssContentSize;
    params = { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: s.width, height: Math.min(s.height, 12000), scale: 1 } };
  }
  const r = await send('Page.captureScreenshot', params);
  const file = join(SHOT_DIR, name + '.png');
  writeFileSync(file, Buffer.from(r.data, 'base64'));
  return file;
}

await send('Page.navigate', { url: FILE });
for (let i = 0; i < 80; i++) {
  if (await evaluate('document.readyState') === 'complete') break;
  await sleep(100);
}
await sleep(300);

const sites = ['bedroom', 'recipe', 'prompts', 'coloring'];

if (!FULL) {
  await viewport(1280, 900);
  const summary = await evaluate(`({
    title: document.title, hash: location.hash, h1: document.querySelector('h1')?.textContent,
    width: document.documentElement.scrollWidth, inner: innerWidth, photos: document.querySelector('#photos').content.querySelectorAll('img').length,
    body: document.body.className
  })`);
  console.log('SMOKE', JSON.stringify(summary));
  if (SHOTS) {
    for (const s of sites) {
      await openHash(`${s}/0`); await sleep(200); await screenshot(`desk-${s}-0`);
      await openHash(`${s}/home`); await sleep(200); await screenshot(`desk-${s}-home`);
    }
    await viewport(390, 844);
    for (const s of sites) {
      await openHash(`${s}/0`); await sleep(200); await screenshot(`mob-${s}-0`);
    }
    await openHash('bedroom/home'); await sleep(200); await screenshot('mob-bedroom-home');
    console.log('SHOTS in', SHOT_DIR);
  }
} else {
  async function freshLoad(width, height = 900) {
    try { await evaluate('localStorage.clear(); sessionStorage.clear();'); } catch {}
    await viewport(width, height);
    currentLabel = `load-${width}`;
    await send('Page.navigate', { url: FILE + `?run=${width}-${Date.now()}` });
    await sleep(120);
    const ok = await waitFor("document.readyState==='complete' && !!document.querySelector('#page h1')", 9000);
    expect(ok, `${width}: page did not boot`);
    await sleep(180);
  }

  async function layoutSweep(width) {
    for (const s of sites) {
      for (const r of ['home', 0, 1, 2, 3, 4, 5]) {
        const hash = `${s}/${r}`;
        await openHash(hash);
        const info = await evaluate(`(() => {
          const iw = innerWidth, de = document.documentElement;
          const out = [];
          for (const el of document.querySelectorAll('#studio *, #mast *, #page *, #foot *')) {
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden' || cs.position === 'fixed') continue;
            const b = el.getBoundingClientRect();
            if (b.width < 1 || b.height < 1) continue;
            if (b.right > iw + 1 || b.left < -1) {
              out.push((el.tagName + '.' + String(el.className).slice(0, 36)).trim() + ' [' + Math.round(b.left) + ',' + Math.round(b.right) + ']');
              if (out.length >= 6) break;
            }
          }
          const hero = document.querySelector('.hero-photo img');
          const inline = [...document.querySelectorAll('.ad-inline')];
          const side = document.querySelector('.ad-sidebar');
          const asideSticky = document.querySelector('.story-aside > .aside-sticky');
          const toc = document.querySelector('.story-aside .toc');
          const mobNav = document.querySelector('#mast .mob-nav');
          const sideRect = side ? side.getBoundingClientRect() : null;
          const stampEl = document.querySelector('.hero-photo .cover-stamp');
          const pinEl = document.querySelector('.hero-photo .pin');
          const adhesionEl = by('adhesion');
          const launcherEl = by('review-launcher');
          const adhesionRect = adhesionEl && !adhesionEl.hidden ? adhesionEl.getBoundingClientRect() : null;
          const launcherRect = launcherEl ? launcherEl.getBoundingClientRect() : null;
          const adCloseEl = by('adhesion-close');
          const adCloseRect = adCloseEl && !adhesionEl.hidden ? adCloseEl.getBoundingClientRect() : null;
          const paintWidths = [...document.querySelectorAll('.paint-colors [data-color]')].map(el => Math.round(el.getBoundingClientRect().width));
          const rectsOverlap = (a, b) => !!(a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);
          return {
            h1: document.querySelectorAll('#page h1').length,
            h1text: document.querySelector('#page h1')?.textContent.trim() || '',
            hasUndefined: /\\bundefined\\b/.test(by('page')?.textContent || ''),
            stampH: stampEl ? Math.round(stampEl.getBoundingClientRect().height) : 0,
            pinH: pinEl ? Math.round(pinEl.getBoundingClientRect().height) : 0,
            dockB: getComputedStyle(document.body).getPropertyValue('--dock-b').trim(),
            adhesionShown: !!adhesionRect,
            launcherOverlapsAd: rectsOverlap(launcherRect, adhesionRect),
            launcherOverlapsClose: rectsOverlap(launcherRect, adCloseRect),
            paintMinW: paintWidths.length ? Math.min(...paintWidths) : 0,
            sw: Math.max(de.scrollWidth, document.body.scrollWidth, de.clientWidth),
            iw, overflow: out, body: document.body.className,
            home: document.body.classList.contains('is-home'),
            hasSignup: !!by('signup'),
            ads: inline.map(el => ({
              h: Math.round(el.getBoundingClientRect().height),
              fh: Math.round((el.querySelector('.ad-frame') || el).getBoundingClientRect().height),
              d: getComputedStyle(el).display
            })),
            sideDisplay: side ? getComputedStyle(side).display : null,
            sideStickyDisplay: asideSticky ? getComputedStyle(asideSticky).display : null,
            sideW: sideRect ? Math.round(sideRect.width) : 0,
            sideH: sideRect ? Math.round(sideRect.height) : 0,
            tocOutsideSticky: toc && asideSticky ? !asideSticky.contains(toc) : true,
            tocOpen: toc ? toc.open : null,
            mobNavDisplay: mobNav ? getComputedStyle(mobNav).display : 'none',
            mobNavSw: mobNav ? mobNav.scrollWidth : 0,
            mobNavCw: mobNav ? mobNav.clientWidth : 0,
            heroOk: hero ? hero.complete && hero.naturalWidth > 0 : true,
            tiles: document.querySelectorAll('#page .tile').length,
            title: document.title
          };
        })()`);
        expect(info.h1 === 1, `${width} ${hash}: expected 1 h1, got ${info.h1}`);
        expect(info.h1text.length > 0, `${width} ${hash}: empty h1`);
        expect(!info.hasUndefined, `${width} ${hash}: literal "undefined" found in #page`);
        expect(info.sw <= width, `${width} ${hash}: overflow scrollWidth ${info.sw} :: ${info.overflow.join(' | ')}`);
        expect(info.body.includes(s) && info.body.includes(r === 'home' ? 'is-home' : 'is-article'), `${width} ${hash}: body class "${info.body}"`);
        expect(info.heroOk, `${width} ${hash}: hero image not loaded`);
        expect(info.title.includes('Daymark review'), `${width} ${hash}: title not updated`);
        if (width <= 760) {
          expect(info.mobNavDisplay !== 'none' && info.mobNavSw <= info.mobNavCw + 1, `${width} ${hash}: mob-nav display=${info.mobNavDisplay} sw=${info.mobNavSw}/${info.mobNavCw}`);
        } else {
          expect(info.mobNavDisplay === 'none', `${width} ${hash}: mob-nav should be hidden on ${width}px`);
        }
        if (r === 'home') {
          expect(info.home, `${width} ${hash}: home flag missing`);
          expect(info.hasSignup, `${width} ${hash}: homepage missing #signup`);
          expect(info.tiles === 6, `${width} ${hash}: expected 6 home tiles, got ${info.tiles}`);
          expect(info.ads.length === 0, `${width} ${hash}: home should have no ad slots`);
        } else {
          expect(!info.home, `${width} ${hash}: should be article`);
          expect(info.ads.length === 2, `${width} ${hash}: expected 2 inline ad slots, got ${info.ads.length}`);
          for (const ad of info.ads) {
            if (width <= 760) {
              expect(ad.d !== 'none' && ad.fh >= 250, `${width} ${hash}: mobile inline ad frame sizing d=${ad.d} fh=${ad.fh}`);
            } else {
              expect(ad.d !== 'none' && ad.h >= 96, `${width} ${hash}: desktop inline ad sizing d=${ad.d} h=${ad.h}`);
            }
          }
          expect(info.tocOutsideSticky === true, `${width} ${hash}: .toc must live outside .aside-sticky`);
          if (width <= 1024) {
            expect(info.sideDisplay === 'none' && info.sideStickyDisplay === 'none', `${width} ${hash}: tablet/mobile sidebar ad should be display:none (side=${info.sideDisplay}, sticky=${info.sideStickyDisplay})`);
            expect(info.tocOpen === false, `${width} ${hash}: toc should start collapsed at ${width}px`);
          } else {
            expect(info.sideDisplay !== 'none' && info.sideW >= 298 && info.sideH >= 250, `${width} ${hash}: desktop sidebar ad geometry d=${info.sideDisplay} ${info.sideW}x${info.sideH}`);
            expect(info.tocOpen === true, `${width} ${hash}: toc should start open at ${width}px`);
          }
          expect(info.tiles === 3, `${width} ${hash}: expected 3 related tiles, got ${info.tiles}`);
          if (s === 'recipe') {
            expect(info.stampH > 0 && info.stampH < 60 && info.pinH > 0 && info.pinH < 60, `${width} ${hash}: Berry hero stamp/pin stretched (${info.stampH}px, ${info.pinH}px)`);
          }
          if (width <= 760) {
            expect(info.adhesionShown && !info.launcherOverlapsAd && !info.launcherOverlapsClose, `${width} ${hash}: #review-launcher overlaps #adhesion/#adhesion-close (shown=${info.adhesionShown}, ad=${info.launcherOverlapsAd}, close=${info.launcherOverlapsClose}, dock-b=${info.dockB})`);
            expect(/^56px$/.test(info.dockB) || /calc\(\s*56px/.test(info.dockB), `${width} ${hash}: expected --dock-b 56px, got "${info.dockB}"`);
            if (s === 'coloring') {
              expect(info.paintMinW >= 36, `${width} ${hash}: coloring swatch collapsed to ${info.paintMinW}px (<36px)`);
            }
          }
        }
      }
    }
  }

  for (const width of [320, 390, 820, 1280]) {
    await freshLoad(width, width <= 390 ? 844 : 900);
    await layoutSweep(width);

    // Home category filter at every width.
    await openHash('bedroom/home');
    const firstFilter = await evaluate(`(() => {
      const buttons = [...document.querySelectorAll('#page .dmh-filters button')];
      buttons[1].click();
      const chosen = buttons[1].dataset.cat;
      const labels = [...document.querySelectorAll('#results .tile small')].map(el => el.textContent.trim());
      const count = labels.length;
      buttons[0].click();
      const restored = document.querySelectorAll('#results .tile').length;
      return { chosen, labels, count, restored };
    })()`);
    expect(firstFilter.count > 0 && firstFilter.count < 6, `${width} filter: expected subset, got ${firstFilter.count}`);
    expect(firstFilter.labels.every(l => l === firstFilter.chosen), `${width} filter: leaked category ${firstFilter.labels}`);
    expect(firstFilter.restored === 6, `${width} filter: All did not restore 6`);

    // Ads on/off preview toggle.
    await openHash('bedroom/0');
    const adsOff = await evaluate(`(() => {
      by('ads').click();
      const el = document.querySelector('.ad-inline');
      const off = { clean: document.body.classList.contains('clean'), pressed: by('ads').getAttribute('aria-pressed'), label: by('ads').textContent, display: getComputedStyle(el).display, h: el.getBoundingClientRect().height };
      by('ads').click();
      const on = { clean: document.body.classList.contains('clean'), pressed: by('ads').getAttribute('aria-pressed'), label: by('ads').textContent, display: getComputedStyle(el).display, h: Math.round(el.getBoundingClientRect().height) };
      return { off, on };
    })()`);
    expect(adsOff.off.clean && adsOff.off.pressed === 'false' && /off/i.test(adsOff.off.label), `${width} ads off state ${JSON.stringify(adsOff.off)}`);
    expect(adsOff.off.h === 0 && adsOff.off.display === 'none', `${width} ads off still reserves space`);
    expect(!adsOff.on.clean && adsOff.on.pressed === 'true' && /on/i.test(adsOff.on.label) && adsOff.on.h >= 96, `${width} ads on restore ${JSON.stringify(adsOff.on)}`);
  }

  // ======================================================================
  // Storage v2 -> v3 migration test
  // ======================================================================
  currentLabel = 'v2-to-v3 migration';
  await viewport(1280, 900);
  await evaluate(`(() => {
    localStorage.clear();
    localStorage.setItem('daymark-review-v2', JSON.stringify({
      'coloring-0': true,
      'signup-recipe': true,
      room0: { price0: 55, own0: true, task1: true },
      reviewNotes: { 'bedroom/0': 'Migrated from v2' }
    }));
  })()`);
  await send('Page.navigate', { url: FILE + '#bedroom/0' });
  await sleep(120);
  const migReady = await waitFor("document.readyState==='complete' && !!document.querySelector('#page h1') && !!document.querySelector('.rm')", 9000);
  expect(migReady, 'migration reload did not boot');
  await sleep(180);
  const mig = await evaluate(`(() => ({
    hasV2: localStorage.getItem('daymark-review-v2') !== null,
    v3: JSON.parse(localStorage.getItem('daymark-review-v3') || 'null'),
    roomPrice0: document.querySelector('[data-rm="price0"]')?.value,
    roomOwn0: document.querySelector('[data-rm="own0"]')?.checked,
    roomTask1: document.querySelector('[data-rm="task1"]')?.checked,
    savedBadge: by('saved-count')?.textContent
  }))()`);
  expect(mig.hasV2 === false, 'v2 localStorage key was not removed after migration');
  expect(mig.v3 && mig.v3.v === 3, `v3 schema missing version: ${JSON.stringify(mig.v3)}`);
  expect(mig.v3?.bookmarks?.['coloring-0'] === true, `migration bookmark missing: ${JSON.stringify(mig.v3?.bookmarks)}`);
  expect(mig.v3?.funnel?.recipe?.stage === 'UNLOCKED', `migration funnel missing: ${JSON.stringify(mig.v3?.funnel)}`);
  expect(mig.v3?.tools?.['bedroom-0']?.price0 === 55 && mig.v3?.tools?.['bedroom-0']?.own0 === true, `migration room0 missing: ${JSON.stringify(mig.v3?.tools)}`);
  expect(mig.v3?.reviewNotes?.['bedroom/0'] === 'Migrated from v2', `migration reviewNotes missing: ${JSON.stringify(mig.v3?.reviewNotes)}`);
  expect(mig.roomPrice0 === '55' && mig.roomOwn0 === true && mig.roomTask1 === true && mig.savedBadge === '1', `migration UI mismatch ${JSON.stringify(mig)}`);

  // Clear cleanly before desktop feature suite
  await freshLoad(1280, 900);

  // ======================================================================
  // Desktop feature suite (1280px)
  // ======================================================================

  // ---- Deduplicated DiscoveryPool, Prose Integrity, Proof Strip, FTC & Authors ----
  currentLabel = '1280 discovery & editorial';
  const authors = [];
  for (const s of sites) {
    await openHash(`${s}/0`);
    const ed = await evaluate(`(() => {
      const asideHref = document.querySelector('.aside-pick a')?.getAttribute('href') || '';
      const readNextHref = document.querySelector('.read-next-card a')?.getAttribute('href') || '';
      const moreHrefs = [...document.querySelectorAll('#more .tile')].map(a => a.getAttribute('href'));
      const allHrefs = [asideHref, readNextHref, ...moreHrefs];
      const author = document.querySelector('.byline b')?.textContent?.replace(/^By\\s+/i, '').trim() || '';
      return {
        allHrefs,
        uniqueCount: new Set(allHrefs).size,
        moreCount: moreHrefs.length,
        hasSelf: allHrefs.includes(${JSON.stringify('#' + s + '/0')}),
        proofStrip: !!document.querySelector('details.proof-strip'),
        ftcNote: !!document.querySelector('.ftc-note'),
        author,
        ideaText: by('idea')?.textContent || '',
        rawStory3: stories[${JSON.stringify(s)}][0][3] || '',
        makeText: by('make-it-work')?.textContent || '',
        roomTasks: ${JSON.stringify(s)} === 'bedroom' ? roomSheet(0).tasks : []
      };
    })()`);
    authors.push(ed.author);
    expect(ed.allHrefs.length === 5 && ed.uniqueCount === 5 && !ed.hasSelf && ed.moreCount === 3, `${s}/0 DiscoveryPool duplicate/self: ${JSON.stringify(ed.allHrefs)}`);
    expect(ed.proofStrip, `${s}/0 missing details.proof-strip`);
    if (s === 'bedroom' || s === 'recipe') {
      expect(ed.ftcNote, `${s}/0 missing .ftc-note`);
    }
    if (s === 'prompts') {
      expect(!ed.ideaText.includes(ed.rawStory3), `prompts/0 #idea dumps raw comma-separated story[3]`);
    }
    if (s === 'bedroom') {
      for (const task of ed.roomTasks) {
        expect(!ed.makeText.includes(task), `bedroom/0 #make-it-work repeats roomSheet task verbatim: ${task}`);
      }
    }
  }
  expect(new Set(authors).size === 4, `expected 4 distinct authors, got ${JSON.stringify(authors)}`);

  // ---- JSON-LD structured data check ----
  currentLabel = '1280 json-ld';
  await openHash('recipe/0');
  const jsonLd = await evaluate(`(() => {
    const raw = by('daymark-jsonld')?.textContent || '';
    let parsed = null;
    try { parsed = JSON.parse(raw); } catch {}
    const types = (parsed?.['@graph'] || []).map(x => x['@type']);
    return { raw, hasDataUri: raw.includes('data:image'), types, hasContext: parsed?.['@context'] === 'https://schema.org' };
  })()`);
  expect(jsonLd.hasContext && !jsonLd.hasDataUri && jsonLd.types.includes('BreadcrumbList') && jsonLd.types.includes('Recipe'), `recipe/0 JSON-LD invalid: ${JSON.stringify({ hasContext: jsonLd.hasContext, hasDataUri: jsonLd.hasDataUri, types: jsonLd.types })}`);

  // ---- Bedroom room planner (v2.0) ----
  currentLabel = '1280 room planner';
  await openHash('bedroom/0');
  await evaluate(`(() => {
    window.__copied = null;
    try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { window.__copied = t; } } }); } catch {}
  })()`);
  const room = await evaluate(`(async () => {
    const rm = document.querySelector('.rm');
    const q = sel => document.querySelector('.rm ' + sel);
    const out = {};
    out.initial = {
      summary: q('output').textContent,
      done: q('[data-rm-done]').textContent,
      budget: q('[data-rm="budget"]').value,
      palette: [...rm.querySelectorAll('.rm-palette button')].map(b => b.dataset.copy),
      price0: q('[data-rm="price0"]').value,
      resetLabel: q('[data-room-reset]').textContent
    };
    const b = q('[data-rm="budget"]'); b.value = '200'; b.dispatchEvent(new Event('input', { bubbles: true }));
    out.afterBudget = q('output').textContent;
    const p = q('[data-rm="price0"]'); p.value = '60'; p.dispatchEvent(new Event('input', { bubbles: true }));
    out.afterPrice = q('output').textContent;
    q('[data-rm="own0"]').click();
    out.afterOwn = { summary: q('output').textContent, rowOwned: q('[data-rm="own0"]').closest('.rm-row').classList.contains('is-owned') };
    q('[data-rm="task0"]').click();
    out.afterTask = q('[data-rm-done]').textContent;
    q('[data-copy="#E9DDC7"]').click();
    await new Promise(r => setTimeout(r, 40));
    out.copied = window.__copied;
    out.note = by('note').textContent;
    out.lrvVisible = !!q('.rm-lrv') && /LRV\\s+\\d+%/.test(q('.rm-lrv').textContent);
    q('[data-room-light="2700K"]').click();
    out.daylight = { attr: document.querySelector('.rm').dataset.daylight, pressed: q('[data-room-light="2700K"]').getAttribute('aria-pressed') };
    // Add custom item
    q('[data-room-add-toggle]').click();
    const nm = q('.rm-add-name'), pr = q('.rm-add-price');
    nm.value = 'Woven lamp'; pr.value = '25';
    q('[data-room-add-save]').click();
    out.afterAdd = { summary: q('output').textContent, hasCustom: document.querySelector('.rm').textContent.includes('Woven lamp') };
    const stored = JSON.parse(localStorage.getItem('daymark-review-v3') || '{}');
    out.stored = stored.tools?.['bedroom-0'];
    // Copy fallback dialog
    try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { throw new Error('blocked'); } } }); } catch {}
    q('[data-room-copy]').click();
    await new Promise(r => setTimeout(r, 60));
    out.fallback = { open: by('panel').open, heading: by('heading').textContent, manual: by('manual')?.value || '', readonly: by('manual')?.readOnly };
    by('panel').close();
    return out;
  })()`);
  expect(room.initial.summary === '$102 planned · $48 left', `room initial summary: ${room.initial.summary}`);
  expect(room.initial.done === '0 / 3' && room.initial.budget === '150' && room.initial.price0 === '49', `room initial state ${JSON.stringify(room.initial)}`);
  expect(room.initial.palette.join(',') === '#E9DDC7,#BFA179,#B46240,#646548', `room palette ${room.initial.palette}`);
  expect(room.initial.resetLabel === 'Reset plan', `room reset label ${room.initial.resetLabel}`);
  expect(room.afterBudget === '$102 planned · $98 left', `room budget edit summary: ${room.afterBudget}`);
  expect(room.afterPrice === '$113 planned · $87 left', `room price edit summary: ${room.afterPrice}`);
  expect(room.afterOwn.summary === '$53 planned · $147 left' && room.afterOwn.rowOwned, `room own toggle: ${JSON.stringify(room.afterOwn)}`);
  expect(room.afterTask === '1 / 3', `room task count: ${room.afterTask}`);
  expect(room.copied === '#E9DDC7' && room.note === 'Copied to clipboard', `room swatch copy: ${room.copied} / ${room.note}`);
  expect(room.lrvVisible, 'room LRV swatch inspector missing after swatch tap');
  expect(room.daylight.attr === '2700K' && room.daylight.pressed === 'true', `room daylight sim ${JSON.stringify(room.daylight)}`);
  expect(room.afterAdd.summary === '$78 planned · $122 left' && room.afterAdd.hasCustom, `room custom item add ${JSON.stringify(room.afterAdd)}`);
  expect(room.stored?.price0 === 60 && room.stored?.own0 === true && room.stored?.task0 === true && room.stored?.budget === 200 && room.stored?.daylight === '2700K' && room.stored?.customItems?.[0]?.name === 'Woven lamp', `room v3 storage ${JSON.stringify(room.stored)}`);
  expect(room.fallback.open && room.fallback.heading === 'Copy this text' && room.fallback.readonly && room.fallback.manual.includes('Woven lamp') && room.fallback.manual.includes('Striped throw — Already own'), `room copy fallback ${JSON.stringify(room.fallback)}`);

  // Reload persistence for Room custom item + daylight + budget
  await send('Page.reload', { ignoreCache: true });
  await waitFor("document.readyState==='complete' && !!document.querySelector('.rm')", 9000);
  await sleep(180);
  const roomReload = await evaluate(`(() => ({
    summary: document.querySelector('.rm output').textContent,
    done: document.querySelector('.rm [data-rm-done]').textContent,
    daylight: document.querySelector('.rm').dataset.daylight,
    hasCustom: document.querySelector('.rm').textContent.includes('Woven lamp'),
    ownStriked: document.querySelector('.rm [data-rm="own0"]').closest('.rm-row').classList.contains('is-owned')
  }))()`);
  expect(roomReload.summary === '$78 planned · $122 left' && roomReload.done === '1 / 3' && roomReload.daylight === '2700K' && roomReload.hasCustom && roomReload.ownStriked, `room reload persistence ${JSON.stringify(roomReload)}`);

  // Reset plan clears v3 tools['bedroom-0']
  const roomReset = await evaluate(`(() => {
    document.querySelector('[data-room-reset]').click();
    const stored = JSON.parse(localStorage.getItem('daymark-review-v3') || '{}');
    return { summary: document.querySelector('.rm output').textContent, done: document.querySelector('.rm [data-rm-done]').textContent, hasTool: !!stored.tools?.['bedroom-0'] };
  })()`);
  expect(roomReset.summary === '$102 planned · $48 left' && roomReset.done === '0 / 3' && !roomReset.hasTool, `room reset ${JSON.stringify(roomReset)}`);

  // ---- Recipe card (v2.0: 1 serving, pancakes >0, cookies min 6, fractions, step-ings, timers, live-dock, pairing) ----
  currentLabel = '1280 recipe card';
  await openHash('recipe/0');
  const food0 = await evaluate(`(async () => {
    const root = document.querySelector('.fc');
    const q = sel => root.querySelector(sel);
    const qty = name => [...root.querySelectorAll('.fc-list label')].find(l => l.querySelector('span').textContent === name)?.querySelector('b').textContent;
    const out = { h2: q('h2').textContent, prep: q('.fc-clock span:nth-child(1) b').textContent, cook: q('.fc-clock span:nth-child(2) b').textContent, total: q('.fc-clock span:nth-child(3) b').textContent };
    out.initial = { yield: q('.fc-tools strong').textContent, lessDisabled: q('[data-food="less"]').disabled, spaghetti: qty('Spaghetti'), parmesan: qty('Finely grated Parmesan') };
    q('[data-food="less"]').click();
    out.one = { yield: q('.fc-tools strong').textContent, lessDisabled: q('[data-food="less"]').disabled, spaghetti: qty('Spaghetti'), parmesan: qty('Finely grated Parmesan') };
    q('[data-food="more"]').click();
    q('[data-food="more"]').click();
    out.three = { yield: q('.fc-tools strong').textContent, spaghetti: qty('Spaghetti'), butter: qty('Unsalted butter') };
    q('[data-food="metric"]').click();
    out.metric = { spaghetti: qty('Spaghetti'), butter: qty('Unsalted butter'), pressed: q('[data-food="metric"]').getAttribute('aria-pressed') };
    q('[data-food="us"]').click();
    out.backUs = qty('Spaghetti');
    q('.fc-list input[data-item="0"]').click();
    out.checked = { progress: q('progress').value };
    // Cook mode + step-scoped ingredients + timer chip + #live-dock
    q('[data-food="mode"]').click();
    out.step1 = {
      h3: q('.fc-guide h3').textContent,
      stepIngs: q('.fc-step-ings')?.querySelectorAll('.fc-ing-pill').length || 0,
      dockVisible: !!by('live-dock') && getComputedStyle(by('live-dock')).display !== 'none'
    };
    q('[data-food="next"]').click(); // Step 2: Save the starch has Pasta boil 10 min timer chip
    const timerBtn = q('.fc-timer-chip');
    const t0 = timerBtn?.textContent || '';
    if (timerBtn) timerBtn.click();
    await new Promise(r => setTimeout(r, 1150));
    const t1 = document.querySelector('.fc-timer-chip')?.textContent || '';
    const dockText = by('live-dock')?.textContent || '';
    out.timer = { t0, t1, dockText, dockVisible: !!by('live-dock') };
    // Finish recipe -> completion bridge -> carry pairing
    document.querySelector('[data-food="next"]').click();
    document.querySelector('[data-food="next"]').click();
    document.querySelector('[data-food="next"]').click();
    out.finished = { bridge: !!document.querySelector('.fc .completion-bridge'), h3: document.querySelector('.fc .fc-guide h3').textContent };
    const stored = JSON.parse(localStorage.getItem('daymark-review-v3') || '{}');
    out.stored = stored.tools?.['recipe-0'];
    out.trayIds = stored.tray?.recipe?.ids || [];
    // Click paired dish link to carry yield & add partner to tray
    const pairLink = document.querySelector('.fc .completion-bridge a[href^="#recipe/"]');
    if (pairLink) pairLink.click();
    await new Promise(r => setTimeout(r, 120));
    const afterPair = JSON.parse(localStorage.getItem('daymark-review-v3') || '{}');
    out.afterPair = { hash: location.hash, trayIds: afterPair.tray?.recipe?.ids || [] };
    return out;
  })()`);
  expect(food0.h2 === 'Creamy Lemon Parmesan Spaghetti' && food0.prep === '5 min' && food0.cook === '15 min' && food0.total === '20 min', `food clock ${JSON.stringify(food0)}`);
  expect(food0.initial.yield === '2 servings' && food0.initial.lessDisabled === false && food0.initial.spaghetti === '8 oz' && food0.initial.parmesan === '½ cup', `food initial ${JSON.stringify(food0.initial)}`);
  expect(food0.one.yield === '1 serving' && food0.one.lessDisabled === true && food0.one.spaghetti === '4 oz' && food0.one.parmesan === '¼ cup', `food 1 serving ${JSON.stringify(food0.one)}`);
  expect(food0.three.yield === '3 servings' && food0.three.spaghetti === '12 oz' && food0.three.butter === '3 tbsp', `food 3 servings ${JSON.stringify(food0.three)}`);
  expect(food0.metric.spaghetti === '337.5 g' && food0.metric.butter === '42 g' && food0.metric.pressed === 'true' && food0.backUs === '12 oz', `food metric ${JSON.stringify(food0.metric)} back=${food0.backUs}`);
  expect(food0.checked.progress === 1, `food checklist ${JSON.stringify(food0.checked)}`);
  expect(food0.step1.h3 === 'Step 1 of 4' && food0.step1.stepIngs >= 1 && food0.step1.dockVisible, `food step 1 ${JSON.stringify(food0.step1)}`);
  expect(food0.timer.t0.includes('10 min') && /\d{2}:\d{2}/.test(food0.timer.t1) && food0.timer.t1 !== food0.timer.t0 && food0.timer.dockVisible && /\d{2}:\d{2}/.test(food0.timer.dockText), `food timer tick ${JSON.stringify(food0.timer)}`);
  expect(food0.finished.bridge && food0.finished.h3 === 'Directions', `food finish bridge ${JSON.stringify(food0.finished)}`);
  expect(food0.stored?.yield === 3 && food0.trayIds.includes(0), `food v3 storage ${JSON.stringify({ s: food0.stored, t: food0.trayIds })}`);
  expect(food0.afterPair.hash === '#recipe/2' && food0.afterPair.trayIds.includes(0) && food0.afterPair.trayIds.includes(2), `food pairing carry ${JSON.stringify(food0.afterPair)}`);

  // Pancakes min 1 (never 0) + Cookies min 6 + ⅝ fraction check
  await openHash('recipe/1');
  const pancakes = await evaluate(`(() => {
    document.querySelector('[data-food="less"]').click();
    document.querySelector('[data-food="less"]').click();
    return { yield: document.querySelector('.fc-tools strong').textContent, lessDisabled: document.querySelector('[data-food="less"]').disabled };
  })()`);
  expect(pancakes.yield === '1 serving' && pancakes.lessDisabled, `pancakes min check ${JSON.stringify(pancakes)}`);

  await openHash('recipe/3');
  const cookies = await evaluate(`(() => {
    const root = document.querySelector('.fc');
    const qty = name => [...root.querySelectorAll('.fc-list label')].find(l => l.querySelector('span').textContent === name)?.querySelector('b').textContent;
    const init = { yield: root.querySelector('.fc-tools strong').textContent, lessDisabled: root.querySelector('[data-food="less"]').disabled, butter: qty('Softened butter') };
    // Scale up to 30 cookies (qty = 5 -> 1/8 * 5 = 5/8 tsp)
    for (let i = 0; i < 4; i++) root.querySelector('[data-food="more"]').click();
    const scaled30 = { yield: root.querySelector('.fc-tools strong').textContent, soda: qty('Baking soda') };
    // Reset down to 12 for reload test
    for (let i = 0; i < 3; i++) root.querySelector('[data-food="less"]').click();
    const scaled12 = { yield: root.querySelector('.fc-tools strong').textContent, butter: qty('Softened butter') };
    root.querySelector('[data-food="metric"]').click();
    const metricButter = qty('Softened butter');
    return { init, scaled30, scaled12, metricButter };
  })()`);
  expect(cookies.init.yield === '6 cookies' && cookies.init.lessDisabled && cookies.init.butter === '¼ cup', `cookies init ${JSON.stringify(cookies.init)}`);
  expect(cookies.scaled30.yield === '30 cookies' && cookies.scaled30.soda === '⅝ tsp', `cookies ⅝ fraction ${JSON.stringify(cookies.scaled30)}`);
  expect(cookies.scaled12.yield === '12 cookies' && cookies.scaled12.butter === '½ cup' && cookies.metricButter === '114 g', `cookies scaled/metric ${JSON.stringify(cookies)}`);

  await send('Page.reload', { ignoreCache: true });
  await waitFor("document.readyState==='complete' && !!document.querySelector('.fc')", 9000);
  const recipeReload = await evaluate(`({ yield: document.querySelector('.fc-tools strong')?.textContent, metric: document.querySelector('[data-food="metric"]')?.getAttribute('aria-pressed') })`);
  expect(recipeReload.yield === '12 cookies' && recipeReload.metric === 'true', `recipe reload persistence ${JSON.stringify(recipeReload)}`);
  await evaluate(`document.querySelector('[data-food="us"]').click()`);

  // ---- Prompt studio (v2.0: role=radio, MJ --ar, no duplicate contradictions, diff curtain, variants, live patch, reload) ----
  currentLabel = '1280 prompt studio';
  await openHash('prompts/0');
  await evaluate(`(() => { window.__copied = null; try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { window.__copied = t; } } }); } catch {} })()`);
  const prompt = await evaluate(`(async () => {
    const q = sel => document.querySelector('#tool.ps ' + sel);
    const out = {};
    out.orig = q('#prompt').value;
    out.frameSwatchIcons = document.querySelectorAll('#tool.ps [data-frame] i').length;
    out.radios = [...document.querySelectorAll('#tool.ps [data-model]')].map(b => ({ m: b.dataset.model, role: b.getAttribute('role'), checked: b.getAttribute('aria-checked') }));
    q('[data-look="1"]').click();
    out.afterLook1 = { val: q('#prompt').value, hasConflict: /sunset peach light|pastel blue sky/i.test(q('#prompt').value), hasStageControls: !!q('.ps-stage .ps-wipe') };
    // Live diff curtain slider
    const wipe = q('.ps-wipe');
    wipe.value = '30'; wipe.dispatchEvent(new Event('input', { bubbles: true }));
    out.split = q('.ps-stage').style.getPropertyValue('--split');
    q('[data-frame="1"]').click();
    q('[data-model="midjourney"]').click();
    out.mj = { val: q('#prompt').value, checked: q('[data-model="midjourney"]').getAttribute('aria-checked') };
    // Manual edit + look swap must not double-append contradictory look text
    const field = q('#prompt');
    field.value = 'My custom twilight cottage';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    q('[data-look="2"]').click();
    out.afterSwap = q('#prompt').value;
    // Save variant + reload
    q('[data-variant-save]').click();
    out.variantSaved = document.querySelectorAll('#tool.ps [data-variant-load]').length;
    // Reset then load variant back
    const savedBeforeReset = JSON.parse(localStorage.getItem('daymark-review-v3') || '{}').tools?.['prompts-0'];
    out.stored = savedBeforeReset;
    return out;
  })()`);
  const LOOK1 = 'Replace the sunset with indigo twilight and a single glowing window.';
  const LOOK2 = 'Build the meadow and scalloped clouds from cut paper with fine shadows between layers.';
  expect(prompt.radios.length === 3 && prompt.radios.every(r => r.role === 'radio') && prompt.radios[0].checked === 'true', `prompt model radios ${JSON.stringify(prompt.radios)}`);
  expect(prompt.frameSwatchIcons === 0, `prompt Image format buttons contain ${prompt.frameSwatchIcons} stray <i> swatch elements`);
  expect(prompt.afterLook1.val.includes(LOOK1) && !prompt.afterLook1.hasConflict && prompt.afterLook1.hasStageControls, `prompt look1 conflict strip/stage ${JSON.stringify(prompt.afterLook1)}`);
  expect(prompt.split === '30%', `prompt diff curtain slider: ${prompt.split}`);
  expect(prompt.mj.val.includes('--ar 2:3') && prompt.mj.checked === 'true', `prompt Midjourney syntax ${JSON.stringify(prompt.mj)}`);
  expect(prompt.afterSwap.includes(LOOK2) && !prompt.afterSwap.includes(LOOK1) && prompt.afterSwap.split(LOOK2).length - 1 === 1, `prompt swap duplicate/conflict: ${prompt.afterSwap}`);
  expect(prompt.variantSaved === 1 && prompt.stored?.variants?.length === 1, `prompt variant save ${JSON.stringify(prompt.stored)}`);

  // Reload persistence + load variant + live diagnostic patch
  await send('Page.reload', { ignoreCache: true });
  await waitFor("document.readyState==='complete' && !!document.querySelector('#tool.ps')", 9000);
  const promptReload = await evaluate(`(() => {
    const out = {
      model: document.querySelector('#tool.ps [data-model="midjourney"]')?.getAttribute('aria-checked'),
      variants: document.querySelectorAll('#tool.ps [data-variant-load]').length
    };
    document.querySelector('#tool.ps [data-ps-reset]').click();
    out.afterReset = document.querySelector('#tool.ps #prompt').value;
    // Test diagnostic patch inside #field-note
    document.querySelector('#field-note .diag-chip').click();
    const patchBtn = document.querySelector('#field-note [data-diag-patch]');
    out.patchLabel = patchBtn?.textContent?.trim() || '';
    if (patchBtn) patchBtn.click();
    out.afterPatch = document.querySelector('#tool.ps #prompt').value;
    return out;
  })()`);
  expect(promptReload.model === 'true' && promptReload.variants === 1, `prompt reload persistence ${JSON.stringify(promptReload)}`);
  expect(promptReload.afterReset.length > 40 && promptReload.patchLabel.length > 0 && promptReload.afterPatch !== promptReload.afterReset && promptReload.afterPatch.includes('dangling roots'), `prompt diagnostic patch ${JSON.stringify(promptReload)}`);

  // Also test + Clip persists into Takeaway Artifact modal
  currentLabel = '1280 clips & artifact';
  await evaluate(`(async () => {
    document.querySelector('#field-note [data-clip-id="pro-tip"]').click();
  })()`);
  await sleep(50);
  const clipArt = await evaluate(`(async () => {
    document.querySelector('#page [data-artifact]').click();
    await new Promise(r => setTimeout(r, 60));
    const text = by('inside').querySelector('.artifact-sheet')?.textContent || '';
    const hasClips = text.includes('My clipped field notes') && text.includes('Field note tip');
    by('close').click();
    return { hasClips };
  })()`);
  expect(clipArt.hasClips, 'clicking + Clip did not add note to Takeaway Artifact modal');

  // ---- Coloring studio (v2.0: 9 swatches, eraser, harmony preset, peek example, sparse reload persistence, HiDPI print) ----
  currentLabel = '1280 coloring studio';
  await openHash('coloring/0');
  const paintReady = await waitFor("(() => { const f = document.querySelector('.paint-studio fieldset'); const c = document.querySelector('.paint-studio canvas'); return f && !f.disabled && c && c.width > 0 && c.height > 0; })()", 15000);
  expect(paintReady, 'coloring studio did not become ready');
  const paint = await evaluate(`(async () => {
    const root = document.querySelector('.paint-studio');
    const canvas = root.querySelector('canvas');
    const status = root.querySelector('[role="status"]');
    const before = canvas.toDataURL();
    const out = { colors: root.querySelectorAll('[data-color]').length, hasPeekBtn: !!root.querySelector('[data-paint="peek"]') };
    canvas.focus();
    canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    out.filled = canvas.toDataURL() !== before;
    // Test Eraser
    root.querySelector('[data-paint="eraser"]').click();
    out.eraserPressed = root.querySelector('[data-paint="eraser"]').getAttribute('aria-pressed');
    canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    out.erased = canvas.toDataURL() === before;
    // Test Peek example slider
    root.querySelector('[data-paint="peek"]').click();
    out.peeking = root.querySelector('.paint-canvas-wrap').classList.contains('is-peeking') && !root.querySelector('.paint-peek-bar').hidden;
    root.querySelector('[data-paint="peek"]').click();
    // Test harmony preset + persistence
    root.querySelector('[data-paint-preset="garden"]').click();
    out.presetPressed = root.querySelector('[data-paint-preset="garden"]').getAttribute('aria-pressed');
    const rawV3 = localStorage.getItem('daymark-review-v3') || '';
    out.hasBase64 = rawV3.includes('data:image');
    out.storedFills = JSON.parse(rawV3).tools?.['coloring-0']?.fills || {};
    // Test diagnostic patch on coloring/0
    document.querySelector('#field-note .diag-chip').click();
    const patchBtn = document.querySelector('#field-note [data-diag-patch]');
    out.diagPatchExists = !!patchBtn;
    if (patchBtn) patchBtn.click();
    // Test coloring/1 diagnostic patches (check every symptom patch actually applies!)
    // Print check
    window.__printed = 0; const origPrint = window.print; window.print = () => { window.__printed++; };
    root.querySelector('[data-paint="print"]').click();
    await new Promise(r => setTimeout(r, 300));
    const printImg = document.querySelector('body > .paint-print');
    out.print = { count: window.__printed, ok: !!printImg && printImg.src.startsWith('data:image/png'), natW: printImg?.naturalWidth || 0 };
    window.dispatchEvent(new Event('afterprint'));
    await new Promise(r => setTimeout(r, 80));
    out.printAfter = !!document.querySelector('body > .paint-print');
    window.print = origPrint;
    return out;
  })()`);
  expect(paint.colors === 9 && paint.hasPeekBtn, `paint init ${JSON.stringify(paint)}`);
  expect(paint.filled && paint.eraserPressed === 'true' && paint.erased, `paint fill/eraser ${JSON.stringify(paint)}`);
  expect(paint.peeking, 'coloring/0 Peek example did not activate comparison slider');
  expect(paint.presetPressed === 'true' && Object.keys(paint.storedFills).length > 0 && !paint.hasBase64, `paint harmony/sparse storage ${JSON.stringify({ p: paint.presetPressed, keys: Object.keys(paint.storedFills).length, b64: paint.hasBase64 })}`);
  expect(paint.print.count === 1 && paint.print.ok && paint.print.natW === 1500 && !paint.printAfter, `paint HiDPI print ${JSON.stringify(paint.print)} after=${paint.printAfter}`);

  // Reload persistence check for Coloring sparse fills
  await send('Page.reload', { ignoreCache: true });
  await waitFor("document.querySelector('.paint-studio fieldset') && !document.querySelector('.paint-studio fieldset').disabled", 15000);
  const paintReloadCount = await evaluate(`document.querySelector('.paint-studio [data-paint-count]')?.textContent || ''`);
  expect(/^[1-9]\d*\s+shapes?\s+colored$/.test(paintReloadCount), `coloring sparse fill did not persist across reload: ${paintReloadCount}`);

  // ---- Verify ALL coloring/0..5 diagnostic palette patches match HARMONY_PRESETS ----
  currentLabel = '1280 coloring diag patches';
  const badColorPresets = await evaluate(`(() => {
    const bad = [];
    for (let i = 0; i < DIAGNOSTICS.coloring.length; i++) {
      for (const s of DIAGNOSTICS.coloring[i].symptoms || []) {
        if (s.patch?.type === 'palette' && !['garden', 'berry', 'moonlight'].includes(s.patch.preset)) {
          bad.push({ guide: i, label: s.patch.label, preset: s.patch.preset });
        }
      }
    }
    return bad;
  })()`);
  expect(badColorPresets.length === 0, `invalid coloring diagnostic presets: ${JSON.stringify(badColorPresets)}`);
  await openHash('coloring/1');
  await waitFor("document.querySelector('.paint-studio fieldset') && !document.querySelector('.paint-studio fieldset').disabled", 15000);
  const diagColor1 = await evaluate(`(() => {
    const chips = [...document.querySelectorAll('#field-note .diag-chip')];
    const results = [];
    for (const c of chips) {
      c.click();
      const pb = document.querySelector('#field-note [data-diag-patch]');
      if (!pb) continue;
      const before = document.querySelector('.paint-studio [role="status"]').textContent;
      pb.click();
      const after = document.querySelector('.paint-studio [role="status"]').textContent;
      results.push({ label: pb.textContent.trim(), changed: after !== before && /applied/i.test(after), after });
    }
    return results;
  })()`);
  expect(diagColor1.length > 0 && diagColor1.every(r => r.changed), `coloring/1 diagnostic patch failed: ${JSON.stringify(diagColor1)}`);

  // ---- Pinterest Pin studio (v2.0: 3 layouts incl Cheat Sheet, editable headline, walkthrough slug, coloring cover contain) ----
  currentLabel = '1280 pin studio';
  await evaluate(`(() => { window.__copied = null; try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { window.__copied = t; } } }); } catch {} })()`);
  await openHash('bedroom/0');
  await evaluate("document.querySelector('.hero-photo .pin').click()");
  const pinReady = await waitFor("by('pin-preview') && by('pin-download') && !by('pin-download').disabled", 9000);
  expect(pinReady, 'pin canvas did not finish drawing');
  const pin = await evaluate(`(async () => {
    const canvas = by('pin-preview');
    const layouts = [...document.querySelectorAll('.pin-layouts button')].map(b => [b.textContent, b.getAttribute('aria-pressed')]);
    const cheatData = canvas.toDataURL();
    let captured = null;
    const origClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { captured = { download: this.download, href: this.href.slice(0, 21) }; };
    by('pin-title-input').value = 'Custom Calm Bedroom';
    by('pin-title-input').dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise(r => setTimeout(r, 150));
    const editedData = canvas.toDataURL();
    by('pin-download').click();
    const dl1 = captured;
    document.querySelector('[data-pin-layout="cover"]').click();
    const coverData = canvas.toDataURL();
    HTMLAnchorElement.prototype.click = origClick;
    by('pin-copy').click();
    await new Promise(r => setTimeout(r, 40));
    const copyRes = { copied: window.__copied, desc: by('pin-desc-input').value, note: by('note').textContent };
    by('close').click();
    return { w: canvas.width, h: canvas.height, layouts, changedOnEdit: editedData !== cheatData, changedOnCover: coverData !== editedData, dl1, copyRes };
  })()`);
  expect(pin.w === 1000 && pin.h === 1500 && pin.layouts.length === 3 && pin.layouts.some(l => l[0] === 'Cheat Sheet' && l[1] === 'true'), `pin 3 layouts ${JSON.stringify(pin.layouts)}`);
  expect(pin.changedOnEdit && pin.changedOnCover && pin.dl1?.download === 'custom-calm-bedroom-cheatsheet.png', `pin edit/download ${JSON.stringify({ ce: pin.changedOnEdit, cc: pin.changedOnCover, dl1: pin.dl1 })}`);
  expect(pin.copyRes.copied === pin.copyRes.desc && pin.copyRes.note === 'Copied to clipboard', `pin copy ${JSON.stringify(pin.copyRes)}`);

  // Walkthrough pin uses walkthrough heading/slug
  await evaluate("document.querySelector('#part0 .pin').click()");
  await waitFor("by('pin-preview') && !by('pin-download').disabled", 9000);
  const walkPin = await evaluate(`(() => {
    let dl = null;
    const orig = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { dl = this.download; };
    by('pin-download').click();
    HTMLAnchorElement.prototype.click = orig;
    const title = by('pin-title-input').value;
    by('close').click();
    return { title, dl };
  })()`);
  expect(walkPin.title === 'Layer the bed' && walkPin.dl === 'layer-the-bed-cheatsheet.png', `walkthrough pin ${JSON.stringify(walkPin)}`);

  // Coloring Cover pin stays uncropped (white border margin pixels remain pure white)
  await openHash('coloring/0');
  await waitFor("document.querySelector('.paint-studio fieldset') && !document.querySelector('.paint-studio fieldset').disabled", 15000);
  await evaluate("document.querySelector('.hero-photo .pin').click()");
  await waitFor("by('pin-preview') && !by('pin-download').disabled", 9000);
  const colorCover = await evaluate(`(() => {
    document.querySelector('[data-pin-layout="cover"]').click();
    const ctx = by('pin-preview').getContext('2d');
    const px = ctx.getImageData(12, 12, 1, 1).data;
    by('close').click();
    return [px[0], px[1], px[2]];
  })()`);
  expect(colorCover[0] === 255 && colorCover[1] === 255 && colorCover[2] === 255, `coloring cover pin not pure white uncropped backdrop: ${JSON.stringify(colorCover)}`);

  // ---- Explore & bookmarks (v3) ----
  currentLabel = '1280 explore';
  await openHash('bedroom/0');
  await evaluate("document.querySelector('#mast [data-act=\"saved\"]').click()");
  await sleep(60);
  const emptySaved = await evaluate(`(() => ({ open: by('panel').open, heading: by('heading').textContent, empty: document.querySelector('#matches .dm-empty h3')?.textContent }))()`);
  expect(emptySaved.open && emptySaved.heading === 'Your bookmarks' && emptySaved.empty === 'No bookmarks yet', `saved empty ${JSON.stringify(emptySaved)}`);
  await evaluate("document.querySelector('#matches .dm-empty button').click()");
  await sleep(60);
  const exploreFlow = await evaluate(`(async () => {
    const input = by('find'), root = input.closest('.dm-explore');
    const set = v => { input.value = v; input.dispatchEvent(new Event('input', { bubbles: true })); };
    const snap = () => ({ status: root.querySelector('[role="status"]').textContent, visible: [...document.querySelectorAll('#matches .dm-explore-item')].filter(el => !el.hidden).map(el => el.querySelector('h3').textContent) });
    // Search defaults to active edition (bedroom)
    const initBedroom = snap();
    root.querySelector('[data-edition=""]').click();
    const all24 = snap();
    set('lemon');
    const lemon = snap();
    root.querySelector('[data-edition="prompts"]').click();
    const none = snap();
    document.querySelector('#matches .dm-empty button').click();
    const cleared = snap();
    by('close').click();
    return { initBedroom: initBedroom.visible.length, all24: all24.visible.length, lemon, none: none.status, cleared: cleared.visible.length };
  })()`);
  expect(exploreFlow.initBedroom === 6 && exploreFlow.all24 === 24 && exploreFlow.lemon.visible.join('|') === 'Creamy Lemon Parmesan Spaghetti' && exploreFlow.none.includes('0 stories') && exploreFlow.cleared === 24, `explore flow ${JSON.stringify(exploreFlow)}`);

  // Bookmark save/remove in v3
  await evaluate("document.querySelector('#page [data-act=\"save\"]').click()");
  await sleep(60);
  const bm = await evaluate(`(() => {
    const st = JSON.parse(localStorage.getItem('daymark-review-v3') || '{}');
    return { badge: by('saved-count').textContent, saved: st.bookmarks?.['bedroom-0'] };
  })()`);
  expect(bm.badge === '1' && bm.saved === true, `bookmark v3 ${JSON.stringify(bm)}`);

  // ---- Smart Paste-HTML Compiler (v2.0) ----
  currentLabel = '1280 draft compiler';
  await openHash('bedroom/0');
  const dirty = `<article><header><h1>Nested Article Title</h1></header><p onclick="window.__xss=9">Hello <strong>world</strong> <a href="https://example.org/safe">safe</a> <a href="javascript:window.__xss=4">js</a> <a href="data:text/html,hi">data</a> <a href="//evil.com/x">proto</a>.</p><script>window.__xss=1</script><img src="https://evil.example/pic.jpg" alt="Bad pic" onerror="window.__xss=2"><iframe src="https://evil.example"></iframe><object data="x"></object><embed src="x"><form action="/bad"></form><base href="https://evil.example"><style>body{display:none}</style><h2 style="color:red" onclick="window.__xss=3">Sub</h2><table><thead><tr><th>A</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table><figure><figcaption>Cap</figcaption></figure><ol><li>One</li><li>Two</li></ol><blockquote>Quote</blockquote></article>`;
  const draftRes = await evaluate(`(async () => {
    window.__xss = undefined;
    window.__copied = null; try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { window.__copied = t; } } }); } catch {}
    by('paste').click();
    by('drafttitle').value = '';
    by('draft').value = ${JSON.stringify(dirty)};
    document.querySelector('[data-act="preview"]').click();
    await new Promise(r => setTimeout(r, 80));
    const card = by('page').querySelector('.dm-draft');
    const safeLink = card?.querySelector('a[href="https://example.org/safe"]');
    const allLinks = [...(card?.querySelectorAll('a') || [])].filter(a => !a.closest('.toc')).map(a => ({ href: a.getAttribute('href'), rel: a.getAttribute('rel') }));
    const out = {
      insideStoryGrid: !!card?.querySelector('.story-grid'),
      h1: card?.querySelector('h1')?.textContent || '',
      hasToc: !!card?.querySelector('.toc'),
      tocListStyle: card?.querySelector('.toc ol') ? getComputedStyle(card.querySelector('.toc ol')).listStyleType : '',
      hasTable: !!card?.querySelector('table'),
      hasFigure: !!card?.querySelector('figure'),
      imgStub: !!card?.querySelector('.draft-img-stub'),
      safeLinkRel: safeLink?.getAttribute('rel') || '',
      allLinks,
      xss: window.__xss ?? null,
      badTags: card?.querySelectorAll('script,style,iframe,object,form,base,embed,img').length ?? -1,
      badAttrs: card?.querySelectorAll('[onclick],[onerror],[style],[srcdoc]').length ?? -1,
      hasExit: !!by('draft-exit'),
      hasCopyHtml: !!by('draft-copy'),
      hasCopyWp: !!by('draft-copy-wp')
    };
    by('draft-copy').click();
    await new Promise(r => setTimeout(r, 40));
    out.cleanHtml = window.__copied || '';
    by('draft-copy-wp').click();
    await new Promise(r => setTimeout(r, 40));
    out.wpBlocks = window.__copied || '';
    out.commentDashEscaped = !escapeWpCommentJson({ note: 'foo--bar' }).includes('--');
    // Toggle ads inside draft
    by('ads').click();
    out.adHidden = getComputedStyle(card.querySelector('.ad-inline')).display === 'none';
    by('ads').click();
    // Exit draft
    by('draft-exit').click();
    await new Promise(r => setTimeout(r, 40));
    out.exited = !by('page').querySelector('.dm-draft') && !!document.querySelector('.rm');
    return out;
  })()`);
  expect(draftRes.insideStoryGrid && draftRes.h1 === 'Nested Article Title' && draftRes.hasToc && draftRes.tocListStyle === 'none' && draftRes.hasTable && draftRes.hasFigure && draftRes.imgStub, `draft structure ${JSON.stringify({ ...draftRes, cleanHtml: undefined, wpBlocks: undefined })}`);
  expect(draftRes.safeLinkRel === 'noopener noreferrer nofollow' && draftRes.allLinks.length === 1 && draftRes.allLinks[0].href === 'https://example.org/safe', `draft link sanitization ${JSON.stringify(draftRes.allLinks)}`);
  expect(draftRes.xss === null && draftRes.badTags === 0 && draftRes.badAttrs === 0, `draft security ${JSON.stringify({ xss: draftRes.xss, bt: draftRes.badTags, ba: draftRes.badAttrs })}`);
  expect(draftRes.hasExit && draftRes.hasCopyHtml && draftRes.hasCopyWp && draftRes.adHidden && draftRes.exited, `draft controls ${JSON.stringify({ e: draftRes.hasExit, ch: draftRes.hasCopyHtml, cw: draftRes.hasCopyWp, ad: draftRes.adHidden, ex: draftRes.exited })}`);
  expect(draftRes.cleanHtml.includes('<h1>Nested Article Title</h1>') && !/script|javascript:|onerror=/i.test(draftRes.cleanHtml), `draft clean HTML ${draftRes.cleanHtml.slice(0, 200)}`);
  expect(draftRes.wpBlocks.includes('<!-- wp:heading') && draftRes.wpBlocks.includes('<!-- wp:table -->') && draftRes.commentDashEscaped, `draft WP Gutenberg export failed`);

  // ---- Desktop TOC and hero hotspots ----
  currentLabel = '1280 toc & hotspots';
  await openHash('prompts/0');
  const tocDesktop = await evaluate(`(async () => {
    const toc = document.querySelector('.toc');
    const out = { open: toc.open };
    toc.querySelector('summary').click();
    out.closed = toc.open;
    toc.querySelector('summary').click();
    toc.querySelector('[data-scroll="field-note"]').click();
    let last = -1, stable = 0;
    for (let i = 0; i < 80; i++) {
      await new Promise(r => setTimeout(r, 80));
      const y = window.scrollY;
      if (y > 0 && Math.abs(y - last) < 0.5) { if (++stable >= 5) break; } else stable = 0;
      last = y;
    }
    out.top = Math.round(by('field-note').getBoundingClientRect().top);
    out.mast = by('mast').offsetHeight;
    return out;
  })()`);
  expect(tocDesktop.open && !tocDesktop.closed && tocDesktop.top >= tocDesktop.mast && tocDesktop.top <= tocDesktop.mast + 36, `desktop toc ${JSON.stringify(tocDesktop)}`);

  // ---- Email Funnel -> Thank-You + Look-Inside Tripwire + Expiring Timer + Reset ----
  currentLabel = '1280 email funnel';
  await openHash('bedroom/0');
  const signup = await evaluate(`(async () => {
    const form = document.querySelector('form[data-signup="inline"]');
    const input = form.querySelector('input[type="email"]');
    input.value = 'not-an-email'; form.querySelector('button[type="submit"]').click();
    await new Promise(r => setTimeout(r, 30));
    const invalidOk = !input.checkValidity() && !form.querySelector('.signup-fields').hidden;
    input.value = 'reader@example.com'; form.querySelector('button[type="submit"]').click();
    await new Promise(r => setTimeout(r, 50));
    const f2 = document.querySelector('form[data-signup="inline"]');
    const raw = localStorage.getItem('daymark-review-v3') || '';
    const st = JSON.parse(raw);
    return {
      invalidOk,
      fieldsHidden: f2.querySelector('.signup-fields').hidden,
      successHidden: f2.querySelector('.signup-success').hidden,
      title: f2.querySelector('.signup-success b').textContent,
      body: f2.querySelector('.signup-success p').textContent,
      note: by('note').textContent,
      hasTripwire: !!f2.querySelector('.signup-tripwire') && !f2.querySelector('.signup-tripwire').classList.contains('is-expired'),
      hasClock: /\\d{2}:\\d{2}/.test(f2.querySelector('[data-tripwire-clock]')?.textContent || ''),
      endsAt: st.funnel?.bedroom?.tripwireEndsAt || 0,
      hasEmailLeak: raw.includes('reader@example.com')
    };
  })()`);
  expect(signup.invalidOk && signup.fieldsHidden && !signup.successHidden, `signup state ${JSON.stringify(signup)}`);
  expect(signup.title === 'You’re on the list.' && signup.body.includes('Nothing left this page.') && signup.note === 'Demo signup complete — nothing was sent', `signup copy/toast ${JSON.stringify(signup)}`);
  expect(signup.hasTripwire && signup.hasClock && signup.endsAt > Date.now() && !signup.hasEmailLeak, `signup tripwire/privacy ${JSON.stringify(signup)}`);

  // Verify Takeaway Artifact modal also recognizes v3 signup state (no duplicate email gate)
  const artSigned = await evaluate(`(async () => {
    document.querySelector('#page [data-artifact]').click();
    await new Promise(r => setTimeout(r, 50));
    const formHidden = by('inside').querySelector('[data-artifact-signup]')?.hidden;
    const doneVisible = !by('inside').querySelector('.artifact-optin-done')?.hidden;
    by('close').click();
    return { formHidden, doneVisible };
  })()`);
  expect(artSigned.formHidden && artSigned.doneVisible, `artifact modal did not recognize v3 signup state ${JSON.stringify(artSigned)}`);

  // Verify tripwireEndsAt does NOT reset on reload
  await send('Page.reload', { ignoreCache: true });
  await waitFor("document.readyState==='complete' && !!document.querySelector('.signup-tripwire')", 9000);
  const endsAtAfterReload = await evaluate(`JSON.parse(localStorage.getItem('daymark-review-v3')||'{}').funnel?.bedroom?.tripwireEndsAt || 0`);
  expect(endsAtAfterReload === signup.endsAt, `tripwireEndsAt reset on reload: before=${signup.endsAt} after=${endsAtAfterReload}`);

  // Expire timer permanently and reload
  await evaluate(`(() => {
    const st = JSON.parse(localStorage.getItem('daymark-review-v3') || '{}');
    st.funnel.bedroom.tripwireEndsAt = Date.now() - 1000;
    localStorage.setItem('daymark-review-v3', JSON.stringify(st));
  })()`);
  await send('Page.reload', { ignoreCache: true });
  await waitFor("document.readyState==='complete' && !!document.querySelector('#signup')", 9000);
  const expiredRes = await evaluate(`(() => {
    const tw = document.querySelector('.signup-tripwire');
    const isExpired = !!tw && tw.classList.contains('is-expired');
    document.querySelector('[data-act="reset-signup"]')?.click();
    const fieldsRestored = !document.querySelector('.signup-fields')?.hidden;
    return { isExpired, fieldsRestored };
  })()`);
  expect(expiredRes.isExpired && expiredRes.fieldsRestored, `tripwire expiry/reset ${JSON.stringify(expiredRes)}`);

  // Slide-up signup appears after scrolling past threshold & dwell, dismiss sets cooldown
  currentLabel = '1280 slide-up signup';
  await evaluate(`window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }); progress();`);
  const slideUpShown = await waitFor("by('slideup') && !by('slideup').hidden", 6000, 150);
  expect(slideUpShown, 'slide-up signup prompt did not appear after scrolling past threshold + dwell');
  const slideUpDismiss = await evaluate(`(() => {
    document.querySelector('#slideup [data-act="dismiss-slideup"]')?.click();
    const st = JSON.parse(localStorage.getItem('daymark-review-v3') || '{}');
    return { hidden: !!by('slideup')?.hidden, cooldown: Number(st.funnel?.slideUpDismissedAt || 0) > 0 };
  })()`);
  expect(slideUpDismiss.hidden && slideUpDismiss.cooldown, `slide-up dismiss ${JSON.stringify(slideUpDismiss)}`);

  // ---- Print emulation: recipe card survives print ----
  currentLabel = '1280 print';
  await openHash('recipe/0');
  await evaluate("document.querySelector('[data-food=\"mode\"]').click()");
  await sleep(100);
  await send('Emulation.setEmulatedMedia', { media: 'print' });
  await sleep(120);
  const printInfo = await evaluate(`(() => {
    const fc = document.querySelector('.fc');
    const lis = [...document.querySelectorAll('.fc-guide li')];
    return {
      media: matchMedia('print').matches,
      studio: getComputedStyle(by('studio')).display, mast: getComputedStyle(by('mast')).display, foot: getComputedStyle(by('foot')).display,
      hero: getComputedStyle(document.querySelector('.story-hero')).display,
      fc: getComputedStyle(fc).display, fcH: Math.round(fc.getBoundingClientRect().height),
      lis: lis.map(li => getComputedStyle(li).display),
      buttons: [...fc.querySelectorAll('button')].filter(b => getComputedStyle(b).display !== 'none').length,
      progress: getComputedStyle(fc.querySelector('progress')).display, ad: getComputedStyle(document.querySelector('.ad-inline')).display
    };
  })()`);
  await send('Emulation.setEmulatedMedia', { media: 'screen' });
  await sleep(100);
  expect(printInfo.media && printInfo.studio === 'none' && printInfo.mast === 'none' && printInfo.foot === 'none' && printInfo.hero === 'none' && printInfo.ad === 'none', `print chrome ${JSON.stringify(printInfo)}`);
  expect(printInfo.fc !== 'none' && printInfo.fcH > 180 && printInfo.lis.length === 4 && printInfo.lis.every(d => d === 'list-item') && printInfo.buttons === 0 && printInfo.progress === 'none', `print recipe card ${JSON.stringify(printInfo)}`);

  // ======================================================================
  // Mobile suite (390 × 844) + 320px mob-nav check
  // ======================================================================
  await freshLoad(320, 740);
  currentLabel = '320 mob-nav';
  const mob320 = await evaluate(`(async () => {
    const nav = document.querySelector('#mast .mob-nav');
    const sw = document.documentElement.scrollWidth;
    nav.querySelector('[data-act="library"]').click();
    await new Promise(r => setTimeout(r, 150));
    const homeHash = location.hash;
    document.querySelector('#mast .mob-nav [data-act="start"]').click();
    await new Promise(r => setTimeout(r, 150));
    return { sw, iw: innerWidth, homeHash, startHash: location.hash };
  })()`);
  expect(mob320.sw <= 320 && mob320.homeHash === '#bedroom/home' && mob320.startHash === '#bedroom/0', `320 mob-nav ${JSON.stringify(mob320)}`);

  await freshLoad(390, 844);
  currentLabel = '390 mob-nav';
  const mob390 = await evaluate(`(async () => {
    const nav = document.querySelector('#mast .mob-nav');
    const links = [...nav.querySelectorAll('a, button')].map(el => el.textContent.trim());
    const sw = nav.scrollWidth, cw = nav.clientWidth;
    nav.querySelector('[data-act="library"]').click();
    await new Promise(r => setTimeout(r, 150));
    const h1 = location.hash;
    document.querySelector('#mast .mob-nav a').click();
    await new Promise(r => setTimeout(r, 120));
    document.querySelector('#mast .mob-nav [data-act="start"]').click();
    await new Promise(r => setTimeout(r, 150));
    return { links, sw, cw, h1, startHash: location.hash };
  })()`);
  expect(mob390.links.join('|') === 'Home|Start here|Room ideas' && mob390.sw <= mob390.cw + 1 && mob390.h1 === '#bedroom/home' && mob390.startHash === '#bedroom/0', `390 mob-nav ${JSON.stringify(mob390)}`);

  // ---- Mobile TOC ----
  currentLabel = '390 toc';
  const tocMobile = await evaluate(`(async () => {
    const toc = document.querySelector('.toc');
    const open0 = toc.open;
    toc.querySelector('summary').click();
    const open1 = toc.open;
    toc.querySelector('[data-scroll="field-note"]').click();
    let last = -1, stable = 0;
    for (let i = 0; i < 80; i++) {
      await new Promise(r => setTimeout(r, 80));
      const y = window.scrollY;
      if (y > 0 && Math.abs(y - last) < 0.5) { if (++stable >= 5) break; } else stable = 0;
      last = y;
    }
    return { open0, open1, openAfter: toc.open, y: Math.round(scrollY), top: Math.round(by('field-note').getBoundingClientRect().top), mast: by('mast').offsetHeight };
  })()`);
  expect(!tocMobile.open0 && tocMobile.open1 && !tocMobile.openAfter && tocMobile.top >= tocMobile.mast && tocMobile.top <= tocMobile.mast + 36, `390 toc ${JSON.stringify(tocMobile)}`);

  // ---- Mobile hotspots ----
  currentLabel = '390 hotspots';
  await openHash('prompts/0');
  await openHash('bedroom/0');
  const hotMobile = await evaluate(`(async () => {
    const hot = document.querySelector('.hot');
    hot.click();
    let last = -1, stable = 0;
    for (let i = 0; i < 100; i++) {
      await new Promise(r => setTimeout(r, 80));
      const y = window.scrollY;
      if (y > 200 && Math.abs(y - last) < 0.5) { if (++stable >= 8) break; } else stable = 0;
      last = y;
    }
    return { count: document.querySelectorAll('.hot').length, y: Math.round(scrollY), top: Math.round(by('part0').getBoundingClientRect().top), mast: by('mast').offsetHeight };
  })()`);
  expect(hotMobile.count === 3 && hotMobile.top >= hotMobile.mast && hotMobile.top <= hotMobile.mast + 36, `390 hotspot ${JSON.stringify(hotMobile)}`);

  // ---- Mobile Pin Studio ----
  currentLabel = '390 pin dialog';
  await evaluate("document.querySelector('.hero-photo .pin').click()");
  await waitFor("by('panel')?.open && by('pin-preview') && !by('pin-download').disabled", 9000);
  await sleep(250);
  const pinMob = await evaluate(`(() => {
    const d = by('panel'), dr = d.getBoundingClientRect(), xr = by('close').getBoundingClientRect(), ir = by('inside');
    const fits = dr.left >= 0 && dr.right <= innerWidth && dr.bottom <= innerHeight && Math.round(xr.width) === 44 && Math.round(xr.height) === 44 && ir.scrollWidth <= ir.clientWidth + 1;
    by('close').click();
    return { fits, closed: !d.open, dr: { l: Math.round(dr.left), r: Math.round(dr.right), b: Math.round(dr.bottom), w: Math.round(dr.width), h: Math.round(dr.height) }, xr: { w: xr.width, h: xr.height }, ir: { sw: ir.scrollWidth, cw: ir.clientWidth }, iw: innerWidth, ih: innerHeight };
  })()`);
  expect(pinMob.fits && pinMob.closed, `390 pin dialog ${JSON.stringify(pinMob)}`);

  // ---- Mobile Coloring Studio ----
  currentLabel = '390 coloring studio';
  await openHash('coloring/0');
  await waitFor("document.querySelector('.paint-studio fieldset') && !document.querySelector('.paint-studio fieldset').disabled", 15000);
  const paintMob = await evaluate(`(() => {
    const root = document.querySelector('.paint-studio'), c = root.querySelector('canvas');
    const before = c.toDataURL();
    c.focus(); c.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    c.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    return { sw: document.documentElement.scrollWidth, filled: c.toDataURL() !== before };
  })()`);
  expect(paintMob.sw <= 390 && paintMob.filled, `390 coloring ${JSON.stringify(paintMob)}`);

  // ---- Outcome Navigator: ALL 6 guides reachable in ALL 4 editions + intent handoffs ----
  for (const s of sites) {
    currentLabel = `390 navigator ${s}`;
    await openHash(`${s}/home`);
    const nav = await evaluate(`(() => {
      const root = document.querySelector('.dmh-nav');
      const groups = [...root.querySelectorAll('.dmh-nav-q')];
      const counts = groups.map(g => g.querySelectorAll('[data-nav-opt]').length);
      const guides = new Set();
      const picks = [];
      for (let a = 0; a < counts[0]; a++) for (let b = 0; b < counts[1]; b++) {
        groups[0].querySelectorAll('[data-nav-opt]')[a].click();
        groups[1].querySelectorAll('[data-nav-opt]')[b].click();
        const href = root.querySelector('[data-nav-link]').getAttribute('href');
        const reason = root.querySelector('[data-nav-reason]').textContent;
        const m = href.match(/\\/(\\d+)$/);
        if (m) guides.add(Number(m[1]));
        picks.push({ a, b, href, reason });
      }
      return { guides: [...guides].sort(), picks };
    })()`);
    expect(nav.guides.join(',') === '0,1,2,3,4,5', `navigator ${s} unreachable guides: ${JSON.stringify(nav.guides)}`);
    if (s === 'prompts') {
      const macroPicks = nav.picks.filter(p => p.a === 1);
      const uniqueMacro = new Set(macroPicks.map(p => p.href + '|' + p.reason)).size;
      const badPearlOn1 = macroPicks.some(p => p.href === '#prompts/1' && /pearl glow/i.test(p.reason));
      expect(uniqueMacro >= 3 && !badPearlOn1, `prompts macro picks bad: ${JSON.stringify(macroPicks)}`);
    }
  }

  // Intent handoff test: "A small crowd" + "Dinner tonight" in recipe Navigator
  currentLabel = '390 navigator intent handoff';
  await openHash('recipe/home');
  const navHandoff = await evaluate(`(async () => {
    const groups = [...document.querySelectorAll('.dmh-nav-q')];
    groups[0].querySelectorAll('[data-nav-opt]')[1].click(); // A small crowd
    groups[1].querySelectorAll('[data-nav-opt]')[0].click(); // Dinner tonight
    document.querySelector('.dmh-nav [data-nav-link]').click();
    await new Promise(r => setTimeout(r, 140));
    const out1 = { hash: location.hash, yield: document.querySelector('.fc-tools strong')?.textContent || '' };
    return out1;
  })()`);
  expect(/^#recipe\/[0-5]$/.test(navHandoff.hash) && parseInt(navHandoff.yield, 10) > 2, `recipe navigator small-crowd intent handoff ${JSON.stringify(navHandoff)}`);

  // ---- Reviewer Mode (v2.0: 9/9 readiness, live preset switcher, dock tour bar, full handoff JSON) ----
  currentLabel = '390 reviewer mode';
  await openHash('bedroom/home');
  const rev = await evaluate(`(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    by('review-launcher').click();
    await wait(60);
    const checks = document.querySelectorAll('.review-checks li').length;
    const ok = document.querySelectorAll('.review-checks li.is-ok').length;
    const warn = [...document.querySelectorAll('.review-checks li.is-warn b')].map(b => b.textContent);
    // Live preset switcher
    document.querySelector('[data-review-preset="indigo"]').click();
    const presetIndigo = document.body.dataset.preset;
    document.querySelector('[data-review-preset="default"]').click();
    const presetCleared = document.body.dataset.preset || '';
    // Dock tour bar
    document.querySelector('[data-review-dock]').click();
    await wait(40);
    const dockOpen = !!by('review-dock') && !by('panel').open;
    document.querySelector('#review-dock [data-review-expand]').click();
    await wait(40);
    const dockClosed = !by('review-dock') && by('panel').open;
    // Capture handoff JSON export via Blob hijack
    let exported = null;
    const origCreate = URL.createObjectURL;
    const origClick = HTMLAnchorElement.prototype.click;
    URL.createObjectURL = blob => { window.__handoffBlob = blob; return 'blob:test'; };
    HTMLAnchorElement.prototype.click = function () {};
    document.querySelector('[data-review-export]').click();
    URL.createObjectURL = origCreate;
    HTMLAnchorElement.prototype.click = origClick;
    if (window.__handoffBlob) {
      exported = JSON.parse(await window.__handoffBlob.text());
    }
    by('close').click();
    return { checks, ok, warn, presetIndigo, presetCleared, dockOpen, dockClosed, keys: exported ? Object.keys(exported) : [] };
  })()`);
  expect(rev.checks === 9 && rev.ok === 9, `390 reviewer readiness ${rev.ok}/${rev.checks} warn=${JSON.stringify(rev.warn)}`);
  expect(rev.presetIndigo === 'indigo' && rev.presetCleared === '', `reviewer preset switcher ${JSON.stringify({ i: rev.presetIndigo, c: rev.presetCleared })}`);
  expect(rev.dockOpen && rev.dockClosed, `reviewer dock bar ${JSON.stringify({ o: rev.dockOpen, c: rev.dockClosed })}`);
  for (const k of ['recipes', 'roomPlans', 'navigator', 'tripwires', 'diagnostics']) {
    expect(rev.keys.includes(k), `handoff JSON missing key "${k}" (got ${rev.keys.join(',')})`);
  }

  // ---- Static self-containment checks ----
  const built = readFileSync(join(ROOT, 'Daymark.html'), 'utf8');
  expect(!/<script[^>]+\bsrc\s*=/i.test(built), 'built file contains an external script');
  expect(!/<link[^>]+rel=["']?stylesheet/i.test(built), 'built file contains a stylesheet link');
  expect(!/@import\b/i.test(built), 'built file contains @import');
  expect(!/url\(\s*['"]?https?:/i.test(built), 'built file contains a remote CSS url()');
  expect(!/<img[^>]+src=["']https?:/i.test(built), 'built file contains a remote image');
  expect((built.match(/data:image\/webp;base64,/g) || []).length === 31, 'expected 31 embedded WebP images');
  expect(built.includes("connect-src 'none'") && built.includes("default-src 'none'"), 'CSP lock missing');
}

if (FULL) {
  for (const u of externalRequests) failures.push('External network request: ' + u);
  if (failures.length) console.log('FAILURES', JSON.stringify(failures, null, 2));
  console.log(`CHECKS: ${failures.length} failure(s), ${externalRequests.length} external request(s)`);
}
console.log('ERRORS', JSON.stringify(errors.concat(consoleErrors), null, 2));
ws.close();
chrome.kill();
try { rmSync(profile, { recursive: true, force: true }); } catch {}
if (errors.length || consoleErrors.length || failures.length) process.exitCode = 1;
