/* Fast Command & Discovery Palette (⌘K / Ctrl+K / Masthead search & bookmarks).
   Renders all 24 card DOM nodes ONCE on open and filters via `hidden` (zero base64 re-serialization per keystroke). */

function exploreSearch() { openExplorer(false); }
function exploreSaved() { openExplorer(true); }

function openExplorer(saved) {
  const editions = [site, ...SITE_KEYS.filter(s => s !== site)];
  const normalize = text => String(text || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const catalog = editions.flatMap(s => stories[s].map((row, n) => ({
    s,
    n,
    bookmark: s + '-' + n,
    text: normalize([title(s, n), ...row, sites[s][0], sites[s][2]].join(' '))
  })));

  // Search defaults to active edition for single-site credibility; Bookmarks defaults to 'All'.
  let edition = saved ? '' : site;
  let selectedIdx = -1;

  const actionsHtml = !saved ? `<div class="dm-cmd-actions" role="group" aria-label="Quick actions">
    ${!home ? `<button type="button" data-cmd="tool">Jump to tool</button>
    <button type="button" data-cmd="artifact">Takeaway sheet</button>
    <button type="button" data-cmd="pin">Create 2:3 Pin</button>` : ''}
    <button type="button" data-cmd="ads">${adsOff ? 'Show ads' : 'Hide ads'}</button>
    <button type="button" data-cmd="review">Open Reviewer</button>
    <button type="button" data-cmd="paste">Paste HTML</button>
  </div>` : '';

  modal(saved ? 'Your bookmarks' : 'Find a story', `
    <div class="dm-explore">
      <input id="find" type="search" aria-label="${saved ? 'Search bookmarks' : 'Search stories'}"
        placeholder="${saved ? 'Search saved bookmarks…' : 'Search guides or run a quick action (↑/↓, Enter)…'}" autocomplete="off">
      ${actionsHtml}
      <div class="chips" role="group" aria-label="Filter by edition">
        ${['', ...editions].map(s => `<button type="button" data-edition="${s}">${s ? escapeText(sites[s][0]) : (saved ? 'All' : 'All editions')}</button>`).join('')}
      </div>
      <p role="status"></p>
      <div id="matches">
        <div class="gallery dm-explore-gallery"></div>
        <div class="dm-empty" hidden></div>
      </div>
    </div>`);

  const input = by('find');
  const root = input.closest('.dm-explore');
  const gallery = root.querySelector('.dm-explore-gallery');
  const emptyBox = root.querySelector('.dm-empty');
  const status = root.querySelector('[role=status]');
  const chips = root.querySelectorAll('[data-edition]');

  // Build all 24 card nodes ONCE so typing never re-clones base64 image URIs.
  const entries = catalog.map(item => {
    const wrapper = document.createElement('div');
    wrapper.className = 'dm-explore-item';
    wrapper.dataset.bookmark = item.bookmark;
    wrapper.dataset.edition = item.s;

    const tile = document.createElement('a');
    tile.className = 'tile';
    tile.href = path(item.s, item.n);

    const photo = document.createElement('img');
    photo.loading = 'lazy';
    photo.width = 500;
    photo.height = 500;
    photo.decoding = 'async';
    photo.src = img(item.s + '-' + item.n);
    photo.alt = '';
    photo.setAttribute('data-pin-nopin', 'true');

    const label = document.createElement('small');
    label.textContent = sites[item.s][0] + ' · ' + stories[item.s][item.n][0];

    const h3 = document.createElement('h3');
    h3.textContent = title(item.s, item.n);

    tile.append(photo, label, h3);
    if (data.completed?.[item.bookmark]) {
      const done = document.createElement('span');
      done.className = 'tile-done';
      done.textContent = '✓ Done';
      tile.append(done);
    }

    wrapper.append(tile);

    let removeBtn = null;
    if (saved) {
      removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'dm-remove';
      removeBtn.textContent = 'Remove';
      removeBtn.setAttribute('aria-label', 'Remove ' + title(item.s, item.n) + ' from bookmarks');
      removeBtn.onclick = () => {
        delete data.bookmarks[item.bookmark];
        persist();
        updateSavedBadge();
        if (item.bookmark === key) {
          document.querySelectorAll('#page [data-act="save"]').forEach(btn => {
            btn.textContent = 'Bookmark';
            btn.setAttribute('aria-pressed', 'false');
          });
        }
        refresh();
        const remaining = entries.filter(entry => !entry.el.hidden && entry.removeBtn);
        if (remaining.length) remaining[0].removeBtn.focus();
        else input.focus();
      };
      wrapper.append(removeBtn);
    }

    gallery.append(wrapper);
    return { ...item, el: wrapper, tile, removeBtn };
  });

  function visibleEntries() {
    return entries.filter(entry => !entry.el.hidden);
  }

  function updateSelection(nextIdx) {
    const visible = visibleEntries();
    entries.forEach(entry => entry.el.classList.remove('is-selected'));
    if (!visible.length || nextIdx < 0) {
      selectedIdx = -1;
      return;
    }
    selectedIdx = (nextIdx + visible.length) % visible.length;
    const chosen = visible[selectedIdx];
    chosen.el.classList.add('is-selected');
    chosen.el.scrollIntoView({ block: 'nearest' });
  }

  function refresh() {
    const terms = normalize(input.value).split(' ').filter(Boolean);
    let availableCount = 0;
    let matchCount = 0;

    for (const entry of entries) {
      const isAvail = !saved || !!data.bookmarks[entry.bookmark];
      if (isAvail) availableCount++;
      const matches = isAvail &&
        (!edition || entry.s === edition) &&
        terms.every(term => entry.text.includes(term));
      entry.el.hidden = !matches;
      if (matches) matchCount++;
    }

    chips.forEach(button => {
      const selected = button.dataset.edition === edition;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });

    const noun = saved ? 'bookmark' : 'story';
    status.textContent = matchCount + ' ' +
      (matchCount === 1 ? noun : saved ? 'bookmarks' : 'stories') +
      (edition ? ' in ' + sites[edition][0] : ' across all editions');

    gallery.hidden = matchCount === 0;
    emptyBox.hidden = matchCount > 0;
    if (matchCount === 0) {
      emptyBox.innerHTML = availableCount
        ? '<h3>No matches</h3><p>Try a shorter search or browse all editions.</p><button type="button" class="outline">Clear search and filters</button>'
        : '<h3>No bookmarks yet</h3><p>Choose Bookmark on a story to keep it here on this device.</p><button type="button" class="outline">Browse stories</button>';
      emptyBox.querySelector('button').onclick = () => {
        if (!availableCount) return exploreSearch();
        edition = '';
        input.value = '';
        refresh();
        input.focus();
      };
    }
    selectedIdx = -1;
    entries.forEach(entry => entry.el.classList.remove('is-selected'));
  }

  chips.forEach(button => {
    button.onclick = () => {
      edition = button.dataset.edition;
      refresh();
    };
  });

  root.querySelectorAll('[data-cmd]').forEach(btn => {
    btn.onclick = () => {
      const cmd = btn.dataset.cmd;
      if (cmd === 'tool') {
        by('panel').close();
        requestAnimationFrame(() => scrollToId('tool'));
      } else if (cmd === 'artifact') {
        if (typeof window.openToolArtifact === 'function') window.openToolArtifact();
        else if (typeof openArtifact === 'function') openArtifact();
      } else if (cmd === 'pin') {
        pinStudio(site + '-' + id);
      } else if (cmd === 'ads') {
        by('ads').click();
        btn.textContent = adsOff ? 'Show ads' : 'Hide ads';
      } else if (cmd === 'review') {
        if (typeof openReview === 'function') openReview(typeof reviewStopForCurrentScreen === 'function' ? reviewStopForCurrentScreen() : 0);
      } else if (cmd === 'paste') {
        by('paste').click();
      }
    };
  });

  input.oninput = refresh;
  input.onkeydown = e => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      updateSelection(selectedIdx + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      updateSelection(selectedIdx <= 0 ? visibleEntries().length - 1 : selectedIdx - 1);
    } else if (e.key === 'Enter') {
      const visible = visibleEntries();
      if (selectedIdx >= 0 && visible[selectedIdx]) {
        e.preventDefault();
        visible[selectedIdx].tile.click();
      }
    }
  };

  refresh();
  by('panel').scrollTop = 0;
  input.focus();
}

window.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    const active = document.activeElement;
    const typing = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT' || active.isContentEditable);
    if (typing && active.id !== 'find') return;
    e.preventDefault();
    exploreSearch();
  }
});
