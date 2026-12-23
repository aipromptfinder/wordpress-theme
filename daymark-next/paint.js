/* Coloring studio — cached BFS regions, sparse persistence, HiDPI print/download & Quiet-Time Stack. */
(() => {
  const PALETTE = [
    ['Coral', '#fa655e'], ['Mango', '#ff9c33'], ['Lemon', '#ffdc48'], ['Mint', '#71d59a'],
    ['Lagoon', '#169fa3'], ['Sky', '#70b8ff'], ['Iris', '#9773dd'], ['Rose', '#fc8bc0'], ['White', '#ffffff']
  ];
  const HARMONY_PRESETS = {
    garden: { label: 'Garden', colors: ['#71d59a', '#ff9c33', '#fc8bc0', '#ffdc48', '#169fa3'] },
    berry: { label: 'Berry', colors: ['#9773dd', '#fc8bc0', '#ff9c33', '#ffdc48', '#70b8ff'] },
    moonlight: { label: 'Moonlight', colors: ['#70b8ff', '#9773dd', '#ffdc48', '#169fa3', '#fc8bc0'] }
  };
  const HEX_RX = /^#[0-9a-f]{6}$/i;
  const HI_DPI = 1500;
  const MAX_STACK = 3;
  const regionCache = new Map();
  let activeController = null;

  function sheetToIndex(sheet) {
    const m = String(sheet || '').match(/(\d+)$/);
    const n = m ? Number(m[1]) : 0;
    return Math.max(0, Math.min(5, Number.isFinite(n) ? n : 0));
  }

  function getStack() {
    if (data && data.tray && data.tray.coloring && Array.isArray(data.tray.coloring.stack)) {
      return [...new Set(data.tray.coloring.stack.map(Number).filter(i => Number.isInteger(i) && i >= 0 && i < 6))].slice(0, MAX_STACK);
    }
    return [];
  }

  function setStack(list) {
    data.tray = data.tray || {};
    data.tray.coloring = data.tray.coloring || { stack: [] };
    data.tray.coloring.stack = [...new Set(list.map(Number).filter(i => Number.isInteger(i) && i >= 0 && i < 6))].slice(0, MAX_STACK);
    if (typeof persist === 'function') persist();
  }

  function readFills(n, totalAreas) {
    const toolKey = 'coloring-' + n;
    const out = new Array(totalAreas).fill(null);
    let saved = null;
    if (typeof getToolState === 'function') saved = getToolState(toolKey, null);
    else if (data && data.tools && data.tools[toolKey] && typeof data.tools[toolKey] === 'object') saved = data.tools[toolKey];
    if (!saved || saved.v !== 1 || saved.count !== totalAreas || !saved.fills || typeof saved.fills !== 'object') {
      return out;
    }
    Object.entries(saved.fills).forEach(([k, hex]) => {
      const idx = Number(k);
      if (Number.isInteger(idx) && idx >= 0 && idx < totalAreas && typeof hex === 'string' && HEX_RX.test(hex)) {
        out[idx] = hex.toLowerCase();
      }
    });
    return out;
  }

  function saveFills(n, totalAreas, filled) {
    const toolKey = 'coloring-' + n;
    const fills = {};
    let count = 0;
    for (let i = 0; i < filled.length; i++) {
      const hex = filled[i];
      if (hex && HEX_RX.test(hex) && hex.toLowerCase() !== '#ffffff') {
        fills[String(i)] = hex.toLowerCase();
        count++;
      }
    }
    const payload = { v: 1, count: totalAreas, fills };
    if (typeof setToolState === 'function') setToolState(toolKey, payload);
    else {
      data.tools = data.tools || {};
      data.tools[toolKey] = payload;
      if (typeof persist === 'function') persist();
    }
    if (totalAreas > 0 && count >= Math.ceil(totalAreas * 0.5)) {
      data.completed = data.completed || {};
      data.completed[toolKey] = true;
      if (typeof emitToolEvent === 'function') emitToolEvent(toolKey, { completed: true });
    } else if (typeof emitToolEvent === 'function') {
      emitToolEvent(toolKey, { completed: false });
    }
  }

  function ringSvg(done, total) {
    if (typeof DM_PROGRESS_RING === 'function') return DM_PROGRESS_RING(done, total, done + ' of ' + total + ' shapes colored');
    const pct = total > 0 ? Math.min(1, done / total) : 0;
    const r = 14, circ = 2 * Math.PI * r;
    return `<svg class="dm-ring" viewBox="0 0 36 36" width="36" height="36" aria-hidden="true">
      <circle cx="18" cy="18" r="${r}" fill="none" stroke="currentColor" stroke-width="3" opacity=".18"/>
      <circle cx="18" cy="18" r="${r}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"
        stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${(circ * (1 - pct)).toFixed(2)}" transform="rotate(-90 18 18)"/>
    </svg>`;
  }

  function computeRegionMap(drawing, canvas) {
    const width = drawing.naturalWidth;
    const height = drawing.naturalHeight;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(drawing, 0, 0);
    const frame = ctx.getImageData(0, 0, width, height);
    const pixels = frame.data;
    const size = width * height;
    const regions = new Int32Array(size);
    const ink = new Uint8Array(size);
    const queue = new Uint32Array(size);
    const areas = [];
    for (let i = 0; i < size; i++) {
      ink[i] = pixels[i * 4];
      if (ink[i] < 148) regions[i] = -1;
    }
    for (let i = 0; i < size; i++) {
      if (regions[i]) continue;
      const region = areas.length + 1;
      let end = 0;
      const push = j => { if (regions[j] === 0) { regions[j] = region; queue[end++] = j; } };
      push(i);
      for (let j = 0; j < end; j++) {
        const k = queue[j];
        if (k % width) push(k - 1);
        if (k % width !== width - 1) push(k + 1);
        if (k >= width) push(k - width);
        if (k < size - width) push(k + width);
      }
      if (end < 15) {
        for (let j = 0; j < end; j++) regions[queue[j]] = -1;
        continue;
      }
      areas.push(queue.slice(0, end));
    }
    const origData = new Uint8ClampedArray(pixels);
    return { width, height, regions, ink, areas, origData };
  }

  function stackBarHtml(n) {
    const stack = getStack();
    const inStack = stack.includes(n);
    const canAdd = stack.length < MAX_STACK;
    const chips = stack.map(idx => {
      const lbl = stories.coloring[idx]?.[1] || ('Page ' + (idx + 1));
      return `<span class="paint-stack-chip">
        <a href="#coloring/${idx}">${escapeText(lbl)}</a>
        <button type="button" data-stack-del="${idx}" aria-label="Remove ${escapeText(lbl)} from stack">×</button>
      </span>`;
    }).join('');
    return `<div class="paint-stack">
      <div class="paint-stack-head">
        <span>Quiet-time stack (${stack.length}/${MAX_STACK})</span>
        <button type="button" data-paint="stack-add" ${!inStack && !canAdd ? 'disabled' : ''}>${inStack ? 'In your stack ✓' : '+ Add to quiet-time stack'}</button>
      </div>
      ${stack.length ? `<div class="paint-stack-list">${chips}</div>` : '<small>Build up to a 3-page stack to print together.</small>'}
    </div>`;
  }

  function printDataUrl(dataUrl) {
    document.querySelectorAll('body > .paint-print').forEach(node => node.remove());
    const page = document.createElement('img');
    page.className = 'paint-print';
    page.alt = 'Printable coloring page';
    let cleaned = false;
    let fallbackBound = false;
    const mq = window.matchMedia ? window.matchMedia('print') : null;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      page.remove();
      window.removeEventListener('afterprint', cleanup);
      if (mq && mq.removeEventListener) mq.removeEventListener('change', onMq);
      if (fallbackBound) {
        window.removeEventListener('pointerdown', cleanup);
        window.removeEventListener('keydown', cleanup);
      }
    };
    const onMq = e => { if (!e.matches) cleanup(); };
    page.onload = () => {
      window.addEventListener('afterprint', cleanup, { once: true });
      if (mq && mq.addEventListener) mq.addEventListener('change', onMq);
      if (typeof onRouteUnmount === 'function') onRouteUnmount(cleanup);
      window.print();
      // Attach interactive fallback only after print dialog returns (never a <500ms timer).
      fallbackBound = true;
      window.addEventListener('pointerdown', cleanup, { once: true, passive: true });
      window.addEventListener('keydown', cleanup, { once: true });
    };
    page.src = dataUrl;
    document.body.append(page);
  }

  function mountStudio(sheet) {
    const root = document.querySelector('.paint-studio[data-sheet="' + sheet + '"]');
    if (!root || root.dataset.ready) return;
    root.dataset.ready = '1';
    const n = sheetToIndex(sheet);
    const get = s => root.querySelector(s);
    const canvas = get('canvas');
    const status = get('[role="status"]');
    const drawing = new Image();

    drawing.onerror = () => { status.textContent = 'Picture unavailable. Try reloading the page.'; };
    drawing.onload = () => {
      if (!root.isConnected) return;
      let map = regionCache.get(sheet);
      if (!map) {
        try {
          map = computeRegionMap(drawing, canvas);
          regionCache.set(sheet, map);
        } catch {
          status.textContent = 'Open the standalone HTML file to color this page.';
          return;
        }
      }
      const { width, height, regions, ink, areas, origData } = map;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      const frame = ctx.createImageData(width, height);
      frame.data.set(origData);
      const pixels = frame.data;

      let selected = PALETTE[3][1];
      let eraserActive = false;
      let filled = readFills(n, areas.length);
      let history = [];
      let focus = 0;

      function paintPixels(targetPixels, targetFilled, highlight = 0) {
        areas.forEach((area, index) => {
          const hex = index + 1 === highlight ? selected : (targetFilled[index] || '#ffffff');
          const color = parseInt(hex.slice(1), 16);
          const red = color >> 16;
          const green = (color >> 8) & 255;
          const blue = color & 255;
          for (const i of area) {
            const v = ink[i] / 255;
            targetPixels[4 * i] = red * v;
            targetPixels[4 * i + 1] = green * v;
            targetPixels[4 * i + 2] = blue * v;
          }
        });
      }

      function render(highlight = 0) {
        paintPixels(pixels, filled, highlight);
        ctx.putImageData(frame, 0, 0);
        const coloredCount = filled.filter(c => c && c.toLowerCase() !== '#ffffff').length;
        const undoBtn = get('[data-paint="undo"]');
        const resetBtn = get('[data-paint="reset"]');
        if (undoBtn) undoBtn.disabled = !history.length;
        if (resetBtn) resetBtn.disabled = !coloredCount;
        const countEl = get('[data-paint-count]');
        if (countEl) countEl.textContent = coloredCount + (coloredCount === 1 ? ' shape colored' : ' shapes colored');
        const ring = get('.paint-ring-wrap');
        if (ring) ring.innerHTML = `${ringSvg(coloredCount, areas.length)}<span>${coloredCount}/${areas.length}</span>`;
      }

      function renderHiDpiDataUrl(blankOnly = false) {
        const tmp = document.createElement('canvas');
        tmp.width = width;
        tmp.height = height;
        const tctx = tmp.getContext('2d');
        const tFrame = tctx.createImageData(width, height);
        tFrame.data.set(origData);
        if (!blankOnly) paintPixels(tFrame.data, filled, 0);
        tctx.putImageData(tFrame, 0, 0);

        const out = document.createElement('canvas');
        out.width = HI_DPI;
        out.height = HI_DPI;
        const octx = out.getContext('2d');
        octx.fillStyle = '#ffffff';
        octx.fillRect(0, 0, HI_DPI, HI_DPI);
        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = 'high';
        octx.drawImage(tmp, 0, 0, HI_DPI, HI_DPI);
        return out.toDataURL('image/png');
      }

      function change(region) {
        if (!region || region < 0) {
          status.textContent = 'Tap inside a shape, away from the outline.';
          return;
        }
        const next = (eraserActive || selected.toLowerCase() === '#ffffff') ? null : selected.toLowerCase();
        if ((filled[region - 1] || null) === next) return;
        history.push(filled.slice());
        filled[region - 1] = next;
        saveFills(n, areas.length, filled);
        render();
        status.textContent = eraserActive
          ? 'Shape cleared to white. Tap another shape or pick a color.'
          : 'Color applied. Choose another shade or tap a new shape.';
      }

      function choose(hex, fromEraser = false) {
        selected = hex;
        eraserActive = fromEraser;
        root.querySelectorAll('[data-color]').forEach(b => {
          b.setAttribute('aria-pressed', String(!fromEraser && b.dataset.color.toLowerCase() === hex.toLowerCase()));
        });
        const eraserBtn = get('[data-paint="eraser"]');
        if (eraserBtn) eraserBtn.setAttribute('aria-pressed', String(fromEraser));
        const picker = get('input[type="color"]');
        if (picker && !fromEraser) picker.value = hex;
        status.textContent = fromEraser
          ? 'Eraser selected. Tap a shape to clear it to white.'
          : (PALETTE.find(c => c[1].toLowerCase() === hex.toLowerCase())?.[0] || hex) + ' selected. Tap a shape to fill it.';
      }

      function applyPreset(presetId) {
        const preset = HARMONY_PRESETS[presetId];
        if (!preset) return;
        // Identify largest region (usually outer background) so Garden/Berry stay crisp on white paper.
        let largestIdx = 0;
        let largestSize = 0;
        areas.forEach((a, i) => {
          if (a.length > largestSize) { largestSize = a.length; largestIdx = i; }
        });
        history.push(filled.slice());
        areas.forEach((_, i) => {
          if (areas.length > 3 && i === largestIdx && presetId !== 'moonlight') {
            filled[i] = null;
          } else {
            filled[i] = preset.colors[i % preset.colors.length];
          }
        });
        saveFills(n, areas.length, filled);
        render();
        root.querySelectorAll('[data-paint-preset]').forEach(b => {
          b.setAttribute('aria-pressed', String(b.dataset.paintPreset === presetId));
        });
        const peekImg = get('.paint-peek-img');
        if (peekImg && sheet === 'coloring-0') {
          peekImg.src = img(presetId === 'berry' ? 'story-detail-3' : 'story-detail-2');
        }
        status.textContent = preset.label + ' palette applied. Tap any shape to tweak, or Undo.';
      }

      activeController = {
        sheet,
        index: n,
        applyPreset,
        getData: () => ({
          sheet,
          index: n,
          coloredUrl: renderHiDpiDataUrl(false),
          blankUrl: renderHiDpiDataUrl(true),
          coloredCount: filled.filter(c => c && c.toLowerCase() !== '#ffffff').length,
          totalAreas: areas.length,
          stack: getStack()
        })
      };

      const picker = get('input[type="color"]');
      if (picker) picker.oninput = e => choose(e.target.value, false);

      const peekSlider = get('.paint-peek-slider');
      if (peekSlider) {
        peekSlider.oninput = e => {
          const wrap = get('.paint-canvas-wrap');
          if (wrap) wrap.style.setProperty('--peek-split', e.target.value + '%');
        };
      }

      root.onclick = e => {
        const del = e.target.closest('[data-stack-del]');
        if (del) {
          const idx = Number(del.dataset.stackDel);
          setStack(getStack().filter(x => x !== idx));
          const box = get('.paint-stack');
          if (box) box.outerHTML = stackBarHtml(n);
          return;
        }
        const btn = e.target.closest('button');
        if (!btn) return;
        if (btn.dataset.color) { choose(btn.dataset.color, false); return; }
        if (btn.dataset.paintPreset) { applyPreset(btn.dataset.paintPreset); return; }
        switch (btn.dataset.paint) {
          case 'eraser':
            choose('#ffffff', true);
            break;
          case 'undo':
            if (history.length) {
              filled = history.pop();
              saveFills(n, areas.length, filled);
              render();
              status.textContent = 'Last change undone.';
            }
            break;
          case 'reset':
            history.push(filled.slice());
            filled = new Array(areas.length).fill(null);
            saveFills(n, areas.length, filled);
            render();
            status.textContent = 'All clear. Undo to restore.';
            break;
          case 'peek': {
            const wrap = get('.paint-canvas-wrap');
            const bar = get('.paint-peek-bar');
            if (!wrap) break;
            const on = !wrap.classList.contains('is-peeking');
            wrap.classList.toggle('is-peeking', on);
            btn.setAttribute('aria-pressed', String(on));
            if (bar) bar.hidden = !on;
            break;
          }
          case 'stack-add': {
            const stack = getStack();
            if (!stack.includes(n) && stack.length < MAX_STACK) {
              setStack([...stack, n]);
              if (typeof notify === 'function') notify('Added to your quiet-time print stack');
            } else if (stack.includes(n)) {
              setStack(stack.filter(x => x !== n));
            }
            const box = get('.paint-stack');
            if (box) box.outerHTML = stackBarHtml(n);
            break;
          }
          case 'download': {
            render();
            const link = document.createElement('a');
            link.href = renderHiDpiDataUrl(false);
            link.download = sheet + '.png';
            link.click();
            data.completed = data.completed || {};
            data.completed['coloring-' + n] = true;
            if (typeof persist === 'function') persist();
            break;
          }
          case 'print':
            render();
            data.completed = data.completed || {};
            data.completed['coloring-' + n] = true;
            if (typeof persist === 'function') persist();
            printDataUrl(renderHiDpiDataUrl(false));
            break;
          case 'print-blank':
            printDataUrl(renderHiDpiDataUrl(true));
            break;
        }
      };

      canvas.onclick = e => {
        const r = canvas.getBoundingClientRect();
        const x = Math.max(0, Math.min(width - 1, Math.floor((e.clientX - r.left) * width / r.width)));
        const y = Math.max(0, Math.min(height - 1, Math.floor((e.clientY - r.top) * height / r.height)));
        change(regions[x + width * y]);
      };

      canvas.onkeydown = e => {
        if (e.key.startsWith('Arrow')) {
          e.preventDefault();
          const delta = ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1;
          focus = ((focus - 1 + delta + areas.length) % areas.length) + 1;
          render(focus);
          status.textContent = 'Previewing shape ' + focus + '. Press Enter to fill.';
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          change(focus || 1);
        }
      };

      canvas.onblur = () => render();
      const fs = get('fieldset');
      if (fs) fs.disabled = false;
      choose(selected, false);
      render();
    };

    drawing.src = img(sheet);
  }

  window.applyColoringPreset = function (presetId) {
    if (activeController && typeof activeController.applyPreset === 'function') {
      activeController.applyPreset(presetId);
    }
  };

  window.getColoringCanvasData = function () {
    if (activeController && activeController.sheet === key && typeof activeController.getData === 'function') {
      return activeController.getData();
    }
    const n = sheetToIndex(typeof key !== 'undefined' ? key : 'coloring-0');
    return {
      sheet: 'coloring-' + n,
      index: n,
      coloredUrl: '',
      blankUrl: img('coloring-' + n),
      coloredCount: 0,
      totalAreas: 0,
      stack: getStack()
    };
  };

  window.paintTool = function paintTool() {
    const sheet = key;
    const n = sheetToIndex(sheet);
    const hasPeek = sheet === 'coloring-0';
    requestAnimationFrame(() => mountStudio(sheet));
    return `<section class="work paint-studio" id="tool" data-sheet="${sheet}">
      <div class="paint-head">
        <div><div class="eyebrow">Coloring studio</div><h2>Make it yours</h2></div>
        <div class="paint-ring-wrap" aria-hidden="true">${ringSvg(0, 1)}<span>0/—</span></div>
      </div>
      <fieldset disabled>
        <div class="paint-grid">
          <div class="paint-canvas-wrap" style="--peek-split:50%">
            <canvas tabindex="0" width="500" height="500" aria-label="Coloring page. Tap a shape or use arrow keys to preview a shape and Enter to fill."></canvas>
            ${hasPeek ? `<div class="paint-peek-overlay" aria-hidden="true"><img class="paint-peek-img" src="${img('story-detail-2')}" alt="" width="500" height="500"></div><span class="paint-peek-line" aria-hidden="true"></span>` : ''}
            ${hasPeek ? `<div class="paint-peek-bar" hidden><span>Your canvas</span><input type="range" class="paint-peek-slider" min="0" max="100" value="50" aria-label="Compare your canvas with finished example"><span>Example</span></div>` : ''}
          </div>
          <div class="paint-controls">
            <div class="paint-colors" role="group" aria-label="Choose a color">
              ${PALETTE.map(([name, hex]) => `<button type="button" aria-label="${name}" title="${name}" data-color="${hex}" style="--paint:${hex}"></button>`).join('')}
              <input type="color" aria-label="Custom color" title="Mix your own color" value="#71d59a">
            </div>
            <div class="paint-tools-row">
              <button type="button" data-paint="eraser" aria-pressed="false">Eraser</button>
              <b data-paint-count aria-live="polite">0 shapes colored</b>
            </div>
            <div class="paint-presets" role="group" aria-label="Color harmony presets">
              ${Object.entries(HARMONY_PRESETS).map(([pid, p]) => `<button type="button" data-paint-preset="${pid}" aria-pressed="false">${p.label}</button>`).join('')}
            </div>
            <p role="status">Preparing your picture…</p>
            <div class="paint-actions">
              <button type="button" data-paint="undo">↶ Undo</button>
              <button type="button" data-paint="reset">Start over</button>
              ${hasPeek ? '<button type="button" data-paint="peek" aria-pressed="false">Peek example</button>' : ''}
            </div>
          </div>
        </div>
        <div class="actions">
          <button type="button" class="btn" data-paint="print">Print page</button>
          <button type="button" class="outline" data-paint="print-blank">Print blank page</button>
          <button type="button" class="outline" data-paint="download">Download PNG</button>
        </div>
        ${stackBarHtml(n)}
        <div class="artifact-cta">
          <button type="button" class="outline" data-artifact="coloring">Take the printable pack with me</button>
          <small>Preview, copy or print your colored version beside a fresh blank outline.</small>
        </div>
      </fieldset>
      <p class="mini">For a blank outline anytime, tap “Print blank page”. For US Letter paper, choose portrait and fit to page. Your colors save automatically in this browser.</p>
    </section>`;
  };
})();
