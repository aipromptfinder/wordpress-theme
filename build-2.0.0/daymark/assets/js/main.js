(() => {
  'use strict';
  const one = (s, root = document) => root.querySelector(s);
  const all = s => document.querySelectorAll(s);
  const day = 86400000;
  function read(key, session = false) {
    try { return (session ? sessionStorage : localStorage).getItem(key); } catch { return null; }
  }
  function remember(key, value, session = false) {
    try { (session ? sessionStorage : localStorage).setItem(key, value); } catch {}
  }
  function expiry(key) {
    let cookie;
    try { cookie = document.cookie.split('; ').find(item => item.startsWith(key + '='))?.split('=')[1]; } catch {}
    return Math.min(...[Number(cookie), Number(read(key))].filter(n => n > 0));
  }
  function persist(key, value, days) {
    remember(key, value);
    try { document.cookie = key + '=' + value + '; Path=/; Max-Age=' + (days * 86400) + '; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : ''); } catch {}
  }
  const offer = one('#daymark-offer');
  if (offer) {
    const key = 'daymarkOffer' + offer.dataset.key;
    let end = expiry(key);
    if (!isFinite(end)) end = Date.now() + Number(offer.dataset.duration) * 60000;
    persist(key, end, 400);
    let timer;
    function tick() {
      clearTimeout(timer);
      const left = Math.ceil((end - Date.now()) / 1000);
      if (!isFinite(expiry(key)) || !(left > 0)) { offer.remove(); return; }
      one('time', offer).textContent = [Math.floor(left / 60), left % 60].map(n => String(n).padStart(2, '0')).join(':');
      offer.classList.add('daymark-active');
      timer = setTimeout(tick, 1000);
    }
    tick();
    addEventListener('pageshow', tick);
    document.addEventListener('visibilitychange', tick);
    offer.addEventListener('click', e => { if (Date.now() >= end) { e.preventDefault(); tick(); } });
  }
  async function send(box, data) {
    const {api, post, token, rest} = box.dataset;
    const headers = {'Content-Type':'application/json'};
    if (rest) headers['X-WP-Nonce'] = rest;
    const response = await fetch(api, {method:'POST', credentials:'same-origin', headers, body:JSON.stringify({post, token, ...data})});
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      if (error.code === 'daymark_rate') throw Error('Wait one minute and try again.');
      if (error.code === 'daymark_expired' || error.code === 'rest_cookie_invalid_nonce') throw Error('This page has expired. Reload it and try again.');
      throw Error();
    }
    return response.json();
  }
  all('.daymark-poll').forEach(box => {
    const buttons = box.querySelectorAll('button');
    const status = one('[role=status]', box);
    const key = 'daymarkVote' + box.dataset.key;
    async function vote(choice) {
      buttons.forEach(b => b.disabled = true);
      status.textContent = 'Loading results…';
      try {
        const {counts} = await send(box, {choice, key:box.dataset.key});
        const total = counts.reduce((a,b) => a + b, 0);
        if (!total) throw Error();
        remember(key, '1');
        buttons.forEach((b,i) => {
          const pct = Math.round(counts[i] * 100 / total);
          b.style.setProperty('--vote', pct + '%');
          one('b', b).textContent = pct + '%';
        });
        status.textContent = total + (total === 1 ? ' vote' : ' votes');
      } catch (err) {
        status.textContent = err.message || 'Unable to load. Try again.';
        buttons.forEach(b => b.disabled = false);
      }
    }
    buttons.forEach((b,i) => b.onclick = () => vote(i));
    if (read(key)) vote(-1);
  });
  all('.daymark-share').forEach(box => {
    const copy = one('[data-copy]', box);
    const share = one('[data-share]', box);
    const quote = one('blockquote', box)?.textContent || '';
    copy.onclick = async () => {
      const text = quote || copy.dataset.copy;
      try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; }
      catch { window.prompt('Copy this text', text); }
    };
    share.onclick = async () => {
      if (!navigator.share) return copy.click();
      try { await navigator.share({title:document.title,text:quote,url:share.dataset.share}); }
      catch (e) { if (e.name !== 'AbortError') copy.click(); }
    };
  });
  const article = one('#daymark-start')?.closest('article') || one('article.post');
  if (!article) return;
  const bar = one('#daymark-progress');
  const inline = one('.entry-content .daymark-signup');
  const slide = one('#daymark-slide');
  const dock = one('#daymark-dock');
  const pill = one('#daymark-pill');
  const pause = 'daymarkPause';
  const phone = matchMedia('(max-width: 768px)');
  const fb = document.body.classList.contains('is-fb-iab');
  const discover = document.body.classList.contains('is-discover');
  let blocked = expiry(pause) > Date.now() && isFinite(expiry(pause));
  let dismissed = !!read('daymarkDock', true), closed = false, intent = false, elapsed = false;
  // Avoid forcing layout during script evaluation. Initialize on the first frame.
  let last, lastTime = performance.now(), peak = 0, pending = false;
  function suppress() {
    blocked = true;
    persist(pause, Date.now() + 14 * day, 14);
    if (slide) slide.hidden = true;
  }
  all('.daymark-signup').forEach(form => {
    form.onsubmit = async e => {
      e.preventDefault();
      const status = one('[role=status]', form);
      const button = one('button', form);
      button.disabled = true;
      status.textContent = 'Saving…';
      try {
        const result = await send(form, Object.fromEntries(new FormData(form)));
        if (!result.redirect || new URL(result.redirect, location.href).origin !== location.origin) throw Error();
        suppress();
        location.assign(result.redirect);
      } catch (err) {
        status.textContent = err.message || 'Check your email or refresh to retry.';
        button.disabled = false;
      }
    };
  });
  function hide(panel) {
    if (panel === slide) suppress();
    if (panel === dock) { dismissed = true; remember('daymarkDock', '1', true); }
    if (panel === pill) closed = true;
    panel.hidden = true;
  }
  for (const panel of [slide,dock,pill]) {
    if (panel) one('.daymark-close', panel).onclick = () => hide(panel);
  }
  addEventListener('keydown', e => {
    if (e.key === 'Escape') all('.daymark-float:not([hidden])').forEach(hide);
  });
  function frame(now) {
    pending = false;
    const rect = article.getBoundingClientRect();
    const content = one('.entry-content', article);
    const bottom = content ? content.getBoundingClientRect().bottom : rect.bottom;
    const progress = Math.max(0, Math.min(1, -rect.top / Math.max(1, bottom - rect.top - innerHeight)));
    if (bar) bar.style.transform = 'scaleX(' + progress + ')';
    peak = Math.max(peak, progress);
    const up = last === undefined ? 0 : last - scrollY;
    if (peak >= .35 && up > 10 && up / Math.max(1, now - lastTime) > .7) intent = true;
    if (up < -4 || progress < .08) intent = false;
    last = scrollY; lastTime = now;
    const focused = document.activeElement;
    if (slide && slide.contains(focused) && (!discover || progress >= .6)) return;
    const free = !document.body.classList.contains('cut-busy') && !focused?.matches('input,textarea,select') && bottom > 0;
    const showDock = free && phone.matches && intent && !dismissed && dock;
    if (dock) dock.hidden = !showDock;
    const showSlide = !showDock && free && slide && inline && !blocked && elapsed && (!discover || progress >= .6) && inline.getBoundingClientRect().bottom < 0;
    if (slide) slide.hidden = !showSlide;
    if (pill) pill.hidden = !(!closed && free && phone.matches && fb && !showDock && !showSlide && progress >= .70);
  }
  function schedule() {
    if (!pending) { pending = true; requestAnimationFrame(frame); }
  }
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  document.addEventListener('daymark:cut', schedule);
  if (slide) setTimeout(() => { elapsed = true; schedule(); }, 25000);
  requestAnimationFrame(schedule);
})();
(() => {
  const panels = document.querySelectorAll('.mast details');
  panels.forEach(item => {
    item.addEventListener('toggle', () => {
      if (!item.open) return;
      panels.forEach(other => { if (other !== item) other.open = false; });
      item.querySelector('input[type=search]')?.focus();
    });
    item.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        item.open = false;
        item.querySelector('summary').focus();
      }
    });
  });
  document.addEventListener('click', e => panels.forEach(item => {
    if (!item.contains(e.target)) item.open = false;
  }));
})();
(() => {
  'use strict';
  const SAVE_KEY = 'daymarkSavedV2';
  const openBtn = document.querySelector('.dm-open');
  const dialog = document.getElementById('dm-saved-dialog');
  const badge = openBtn ? openBtn.querySelector('.dm-open-badge') : null;
  const listEl = dialog ? dialog.querySelector('ul') : null;
  const toastEl = document.getElementById('dm-toast');
  let toastTimer;

  function toast(msg) {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    toastEl.textContent = msg;
    toastTimer = setTimeout(() => { toastEl.textContent = ''; }, 2400);
  }

  function readSaves() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '[]');
      if (!Array.isArray(raw)) return [];
      return raw.filter(i => i && typeof i.id === 'string' && typeof i.title === 'string' && typeof i.url === 'string' && new URL(i.url, location.href).origin === location.origin);
    } catch { return []; }
  }

  function syncSaves() {
    const items = readSaves();
    if (openBtn) {
      openBtn.hidden = false;
      openBtn.classList.toggle('has-saves', items.length > 0);
      openBtn.setAttribute('aria-label', 'Saved guides (' + items.length + ')');
    }
    if (badge) { badge.textContent = String(items.length); badge.hidden = !items.length; }
    document.querySelectorAll('[data-dm-bookmark]').forEach(btn => {
      const on = items.some(i => i.id === btn.dataset.story);
      btn.setAttribute('aria-pressed', String(on));
      btn.textContent = on ? 'Saved ✓' : 'Bookmark';
    });
    if (dialog && listEl) {
      const empty = dialog.querySelector('.dm-list-empty');
      if (empty) empty.hidden = items.length > 0;
      listEl.replaceChildren();
      items.forEach(item => {
        const li = document.createElement('li');
        const a = document.createElement('a'); a.href = item.url; a.textContent = item.title;
        const rm = document.createElement('button'); rm.type = 'button'; rm.textContent = '×'; rm.setAttribute('aria-label', 'Remove ' + item.title);
        rm.onclick = () => { toggleSave(item); };
        li.append(a, rm); listEl.append(li);
      });
    }
  }

  function toggleSave(item) {
    const items = readSaves();
    const exists = items.some(i => i.id === item.id);
    const next = exists ? items.filter(i => i.id !== item.id) : [item, ...items].slice(0, 40);
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(next)); } catch {}
    syncSaves();
    toast(exists ? 'Bookmark removed' : 'Saved to your guides');
  }

  if (openBtn && dialog) {
    openBtn.onclick = () => { syncSaves(); dialog.showModal(); };
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  }
  document.querySelectorAll('[data-dm-bookmark]').forEach(btn => {
    btn.onclick = () => toggleSave({ id: btn.dataset.story, url: btn.dataset.storyUrl, title: btn.dataset.storyTitle });
  });
  document.querySelectorAll('[data-dm-copy-url]').forEach(btn => {
    btn.onclick = async () => {
      const url = btn.dataset.dmCopyUrl || location.href;
      try { await navigator.clipboard.writeText(url); toast('Link copied'); }
      catch { window.prompt('Copy link', url); }
    };
  });
  document.querySelectorAll('[data-print-url]').forEach(btn => {
    btn.onclick = () => {
      if (window.DaymarkUI && window.DaymarkUI.printImageUrl) window.DaymarkUI.printImageUrl(btn.dataset.printUrl);
      else window.print();
    };
  });
  addEventListener('storage', e => { if (e.key === SAVE_KEY) syncSaves(); });
  syncSaves();

  // Scroll-spy for numbered TOC (handles headings scrolled near the sticky masthead top)
  const tocLinks = [...document.querySelectorAll('.daymark-toc a[data-toc-target]')];
  if (tocLinks.length) {
    const groups = new Map();
    tocLinks.forEach(a => {
      const target = a.dataset.tocTarget;
      if (!groups.has(target)) groups.set(target, []);
      groups.get(target).push(a);
    });
    const targets = [...groups.keys()].map(id => [id, document.getElementById(id)]).filter(([, el]) => el);
    const setActive = activeId => {
      groups.forEach((els, id) => els.forEach(a => id === activeId ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    };
    if (targets.length) {
      let ticking = false, active;
      const syncSpy = () => {
        ticking = false;
        const threshold = 150;
        let current = targets[0][0];
        for (const [id, el] of targets) {
          if (el.getBoundingClientRect().top <= threshold) current = id;
        }
        if (current !== active) {
          active = current;
          setActive(current);
        }
      };
      addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(syncSpy); } }, { passive: true });
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(syncSpy, { rootMargin: '-48px 0px -55% 0px', threshold: 0 });
        targets.forEach(([, el]) => io.observe(el));
      } else {
        requestAnimationFrame(syncSpy);
      }
    }
  }

  // Lazy-load Pinterest Pin Studio only on click
  let pinPromise = null;
  function loadPinStudio() {
    if (window.DaymarkPinStudio) return Promise.resolve();
    if (pinPromise) return pinPromise;
    const assets = window.daymarkPinAssets || {};
    if (!assets.js) return Promise.reject(new Error('Pin Studio unavailable'));
    pinPromise = new Promise((resolve, reject) => {
      if (assets.css) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = assets.css;
        document.head.append(link);
      }
      const script = document.createElement('script');
      script.src = assets.js;
      script.onload = resolve;
      script.onerror = reject;
      document.body.append(script);
    });
    return pinPromise;
  }

  document.addEventListener('click', e => {
    const btn = e.target.closest('.dm-pin-studio');
    if (!btn) return;
    const meta = {
      src: btn.dataset.pinSrc,
      title: btn.dataset.pinTitle,
      summary: btn.dataset.pinSummary,
      site: btn.dataset.pinSite,
      domain: btn.dataset.pinDomain,
      category: btn.dataset.pinCategory,
      url: btn.dataset.pinUrl,
      mode: btn.dataset.pinMode
    };
    loadPinStudio().then(() => window.DaymarkPinStudio.open(meta)).catch(() => toast('Could not load Pin Studio.'));
  });
})();
