/* Pinterest Pin Studio — live Cheat Sheet layout, editable copy/watermark, theme fonts & Web Share L2. */
function pinStudio(n, pinCtx = {}) {
  const [brand, , category] = sites[site];

  // Auto-resolve walkthrough metadata when invoked from a walkthrough photo button.
  let matchedPart = null;
  if ((!pinCtx.heading || !pinCtx.summary) && typeof WALKTHROUGHS !== 'undefined' && WALKTHROUGHS[site]?.parts) {
    matchedPart = WALKTHROUGHS[site].parts.find(p => p[0] === n) || null;
  }

  const initialHeadline = pinCtx.heading || (matchedPart ? matchedPart[1] : title(site, id));
  const initialSummary = pinCtx.summary || (matchedPart ? matchedPart[2] : (typeof deck === 'function' ? deck(site, id) : (story ? story[2] : '')));
  const initialDescription = [initialHeadline, initialSummary, brand].filter(Boolean).join(' — ');
  const initialDomain = 'yoursite.com';

  modal('Create a Pin', `
    <div class="pin-studio">
      <canvas id="pin-preview" width="1000" height="1500" role="img"
        aria-label="${escapeText(initialHeadline)} by ${escapeText(brand)}"></canvas>
      <div class="pin-tools">
        <div class="pin-size">2:3 · 1000 × 1500 px</div>
        <div class="pin-layouts" role="group" aria-label="Choose layout">
          <button type="button" data-pin-layout="editorial" aria-pressed="false">Editorial</button>
          <button type="button" data-pin-layout="cover" aria-pressed="false">Cover</button>
          <button type="button" data-pin-layout="cheatsheet" aria-pressed="true">Cheat Sheet</button>
        </div>
        <label class="pin-field"><span>Headline</span><input type="text" id="pin-title-input" maxlength="90" value="${escapeText(initialHeadline)}"></label>
        <label class="pin-field"><span>Description</span><textarea id="pin-desc-input" rows="2" maxlength="260">${escapeText(initialDescription)}</textarea></label>
        <label class="pin-field"><span>Domain watermark</span><input type="text" id="pin-domain-input" maxlength="40" placeholder="yoursite.com" value="${escapeText(initialDomain)}"></label>
        <div class="pin-actions-primary">
          <button type="button" id="pin-download" disabled>Download PNG</button>
          <button type="button" id="pin-share" disabled>Share Pin</button>
        </div>
        <div class="pin-actions-secondary">
          <button type="button" id="pin-copy">Copy description</button>
          <button type="button" id="pin-copy-link">Copy page link</button>
        </div>
        <a href="https://www.pinterest.com/pin-creation-tool/" target="_blank" rel="noopener noreferrer">Open Pinterest Create ↗</a>
        <p>Choose the downloaded PNG on Pinterest and paste your description. Nothing is uploaded here.</p>
      </div>
    </div>`);

  const canvas = by('pin-preview');
  const ctx = canvas.getContext('2d');
  const download = by('pin-download');
  const shareBtn = by('pin-share');
  const titleInput = by('pin-title-input');
  const descInput = by('pin-desc-input');
  const domainInput = by('pin-domain-input');
  const layouts = canvas.parentElement.querySelectorAll('.pin-layouts button');
  const theme = getComputedStyle(canvas);
  const paper = theme.getPropertyValue('--paper').trim() || '#fffdf8';
  const soft = theme.getPropertyValue('--soft').trim() || '#f4ede1';
  const ink = theme.getPropertyValue('--ink').trim() || '#1f1a16';
  const accent = theme.getPropertyValue('--accent').trim() || '#8b5a3c';
  const displayFont = theme.getPropertyValue('--display').trim() || 'Georgia, serif';
  const uiFont = theme.getPropertyValue('--ui').trim() || 'system-ui, sans-serif';

  let layout = 'cheatsheet';
  let drawTimer = null;
  const photo = new Image();

  function slugFilename() {
    const clean = (titleInput.value || n)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 46) || 'daymark-pin';
    return clean + '-' + layout + '.png';
  }

  function wrapLines(text, maxWidth, font) {
    ctx.font = font;
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    for (const word of words) {
      const next = line ? line + ' ' + word : word;
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawTitleBlock(headlineText, centerY, maxWidth, startSize, maxHeight, color) {
    let size = startSize;
    let lines = [headlineText];
    for (; size >= 34; size -= 2) {
      lines = wrapLines(headlineText, maxWidth, `${size}px ${displayFont}`);
      if (lines.length * size * 1.06 <= maxHeight) break;
    }
    for (let w = maxWidth - 20; w > 380; w -= 20) {
      const balanced = wrapLines(headlineText, w, `${size}px ${displayFont}`);
      if (balanced.length > lines.length) break;
      lines = balanced;
    }
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((line, i) => ctx.fillText(line, 500, centerY + (i - (lines.length - 1) / 2) * size * 1.05, maxWidth));
  }

  function drawCoverPhoto(dx, dy, dw, dh) {
    const scale = Math.max(dw / photo.naturalWidth, dh / photo.naturalHeight);
    const w = photo.naturalWidth * scale;
    const h = photo.naturalHeight * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(dx, dy, dw, dh);
    ctx.clip();
    ctx.drawImage(photo, dx + (dw - w) / 2, dy + (dh - h) / 2, w, h);
    ctx.restore();
  }

  function drawContainPhoto(dx, dy, dw, dh, pad = 28) {
    const iw = dw - pad * 2;
    const ih = dh - pad * 2;
    const scale = Math.min(iw / photo.naturalWidth, ih / photo.naturalHeight);
    const w = photo.naturalWidth * scale;
    const h = photo.naturalHeight * scale;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(dx, dy, dw, dh);
    ctx.drawImage(photo, dx + (dw - w) / 2, dy + (dh - h) / 2, w, h);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
  }

  function drawFooterWatermark() {
    const domain = (domainInput.value || '').trim();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (layout === 'cover' && site !== 'coloring') {
      ctx.fillStyle = '#ffffff';
      ctx.font = `italic 38px ${displayFont}`;
      ctx.fillText(brand, 500, domain ? 1404 : 1428);
      if (domain) {
        ctx.fillStyle = 'rgba(255,255,255,.78)';
        ctx.font = `600 22px ${uiFont}`;
        ctx.fillText(domain, 500, 1452);
      }
    } else {
      ctx.fillStyle = accent;
      ctx.font = `italic 38px ${displayFont}`;
      ctx.fillText(brand, 500, domain ? 1404 : 1428);
      if (domain) {
        ctx.fillStyle = ink;
        ctx.globalAlpha = 0.56;
        ctx.font = `600 22px ${uiFont}`;
        ctx.fillText(domain, 500, 1452);
        ctx.globalAlpha = 1;
      }
    }
  }

  function drawEditorial(headlineText) {
    if (site === 'coloring') {
      drawContainPhoto(0, 0, 1000, 1000, 38);
      ctx.strokeStyle = 'rgba(0,0,0,.08)';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 999, 1000, 1);
    } else {
      drawCoverPhoto(0, 0, 1000, 1000);
    }
    ctx.fillStyle = paper;
    ctx.fillRect(0, 1000, 1000, 500);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const y = 1068;
    ctx.fillStyle = accent;
    ctx.font = `700 24px ${uiFont}`;
    const label = category.toUpperCase();
    ctx.fillText(label, 500, y);
    const gap = ctx.measureText(label).width / 2 + 28;
    ctx.fillRect(500 - gap - 74, y, 74, 2);
    ctx.fillRect(500 + gap, y, 74, 2);
    drawTitleBlock(headlineText, 1236, 872, 92, 250, ink);
    drawFooterWatermark();
  }

  function drawCover(headlineText) {
    if (site === 'coloring') {
      // Never crop line art or bury black ink under dark gradients.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 1000, 1500);
      drawContainPhoto(40, 170, 920, 920, 20);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 8;
      roundRect(40, 170, 920, 920, 24);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = accent;
      ctx.font = `700 24px ${uiFont}`;
      ctx.fillText('FREE PRINTABLE · ' + category.toUpperCase(), 500, 96);
      drawTitleBlock(headlineText, 1245, 860, 74, 210, ink);
      drawFooterWatermark();
      return;
    }
    drawCoverPhoto(0, 0, 1000, 1500);
    const shade = ctx.createLinearGradient(0, 460, 0, 1500);
    shade.addColorStop(0, 'transparent');
    shade.addColorStop(0.38, 'rgba(15,12,10,.69)');
    shade.addColorStop(1, 'rgba(15,12,10,.92)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 460, 1000, 1040);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 24px ${uiFont}`;
    const label = category.toUpperCase();
    ctx.fillText(label, 500, 828);
    const gap = ctx.measureText(label).width / 2 + 28;
    ctx.fillRect(500 - gap - 74, 828, 74, 2);
    ctx.fillRect(500 + gap, 828, 74, 2);
    drawTitleBlock(headlineText, 1106, 872, 104, 410, '#ffffff');
    drawFooterWatermark();
  }

  function drawCheatSheet(headlineText) {
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, 1000, 1500);

    if (site === 'bedroom' && typeof roomSheet === 'function') {
      const r = roomSheet(id);
      drawCoverPhoto(0, 0, 1000, 560);
      // Budget ribbon
      ctx.fillStyle = accent;
      roundRect(60, 526, 880, 68, 34);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 25px ${uiFont}`;
      ctx.fillText((r.summary || ('Budget ' + r.usd(r.budget))).toUpperCase(), 500, 560);

      drawTitleBlock(headlineText, 668, 860, 60, 130, ink);

      // 4 named hex swatches
      r.colorMeta.forEach((sw, i) => {
        const x = 60 + i * 225;
        ctx.fillStyle = soft;
        roundRect(x, 760, 205, 196, 16);
        ctx.fill();
        ctx.fillStyle = sw.hex;
        roundRect(x + 14, 774, 177, 108, 10);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillStyle = ink;
        ctx.font = `700 18px ${uiFont}`;
        ctx.fillText(sw.name, x + 102, 906, 185);
        ctx.fillStyle = accent;
        ctx.font = `600 17px monospace`;
        ctx.fillText(sw.hex, x + 102, 934);
      });

      // 3 styling tasks
      ctx.textAlign = 'left';
      ctx.fillStyle = accent;
      ctx.font = `700 20px ${uiFont}`;
      ctx.fillText('QUICK REFRESH CHECKLIST', 70, 1018);
      r.tasks.slice(0, 3).forEach((task, i) => {
        const y = 1076 + i * 86;
        ctx.fillStyle = soft;
        roundRect(60, y - 28, 880, 68, 12);
        ctx.fill();
        ctx.fillStyle = r.state['task' + i] ? accent : ink;
        ctx.font = `700 24px ${uiFont}`;
        ctx.fillText(r.state['task' + i] ? '✓' : '□', 88, y + 7);
        ctx.fillStyle = ink;
        ctx.font = `500 24px ${uiFont}`;
        ctx.fillText(task, 132, y + 7, 780);
      });
    } else if (site === 'recipe' && typeof window.foodArtifact === 'function') {
      const r = window.foodArtifact(id);
      drawCoverPhoto(0, 0, 1000, 560);
      ctx.fillStyle = accent;
      roundRect(60, 526, 880, 68, 34);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 25px ${uiFont}`;
      ctx.fillText(`${r.total} MIN · SCALED FOR ${r.yieldLabel.toUpperCase()} · ${r.system.toUpperCase()}`, 500, 560);

      drawTitleBlock(headlineText, 668, 860, 60, 125, ink);

      ctx.fillStyle = soft;
      roundRect(60, 760, 880, 540, 20);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = accent;
      ctx.font = `700 22px ${uiFont}`;
      ctx.fillText('QUICK-SHOP INGREDIENTS', 500, 814);

      const list = r.ingredients.slice(0, 8);
      list.forEach((ing, i) => {
        const col = i < 4 ? 0 : 1;
        const row = i % 4;
        const x = col === 0 ? 96 : 520;
        const y = 890 + row * 94;
        ctx.textAlign = 'left';
        ctx.fillStyle = accent;
        ctx.font = `700 23px ${uiFont}`;
        ctx.fillText(ing.value, x, y, 390);
        ctx.fillStyle = ink;
        ctx.font = `500 23px ${uiFont}`;
        ctx.fillText(ing.name, x, y + 32, 390);
      });
    } else if (site === 'prompts' && typeof window.getPromptData === 'function') {
      const pData = window.getPromptData()[id];
      const st = pData?.currentState || { look: 0, frame: 0, model: 'universal', direction: '' };
      const activeLook = st.look > 0 ? pData.looks[st.look - 1] : null;
      const dots = activeLook ? activeLook.palette.split(' ').map(h => '#' + h) : [accent, '#7474af', '#ffcc86'];
      const frameLbl = pData?.frames?.[st.frame]?.name || 'Original';
      drawCoverPhoto(0, 0, 1000, 640);

      // Ratio & palette bar
      ctx.fillStyle = soft;
      roundRect(60, 604, 880, 78, 39);
      ctx.fill();
      dots.forEach((hex, i) => {
        ctx.beginPath();
        ctx.fillStyle = hex;
        ctx.arc(118 + i * 44, 643, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3;
        ctx.stroke();
      });
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = accent;
      ctx.font = `700 23px ${uiFont}`;
      ctx.fillText((frameLbl + ' · ' + st.model).toUpperCase(), 900, 643);

      drawTitleBlock(headlineText, 780, 860, 62, 145, ink);

      const snippet = (st.direction || st.composed || initialSummary).slice(0, 190);
      ctx.fillStyle = soft;
      roundRect(60, 895, 880, 410, 20);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = accent;
      ctx.font = `700 21px ${uiFont}`;
      ctx.fillText(activeLook ? ('DIRECTION: ' + activeLook.name.toUpperCase()) : 'KEY PROMPT DIRECTION', 500, 956);
      const lines = wrapLines(snippet, 780, `27px ${uiFont}`).slice(0, 6);
      ctx.fillStyle = ink;
      lines.forEach((ln, i) => ctx.fillText(ln, 500, 1030 + i * 42, 780));
    } else {
      // Coloring live canvas Cheat Sheet
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 1000, 1500);
      ctx.fillStyle = accent;
      roundRect(170, 56, 660, 54, 27);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 22px ${uiFont}`;
      ctx.fillText('FREE PRINTABLE · US LETTER', 500, 83);

      ctx.strokeStyle = 'rgba(0,0,0,.12)';
      ctx.lineWidth = 3;
      roundRect(64, 142, 872, 872, 24);
      ctx.stroke();
      drawContainPhoto(68, 146, 864, 864, 24);

      const cStyle = typeof COLORING_COPY !== 'undefined' && COLORING_COPY[id] ? COLORING_COPY[id].style : 'Bold outlines';
      ctx.fillStyle = accent;
      ctx.font = `700 21px ${uiFont}`;
      ctx.fillText(cStyle.toUpperCase(), 500, 1072);
      drawTitleBlock(headlineText, 1216, 860, 74, 210, ink);
    }

    drawFooterWatermark();
  }

  function draw() {
    if (!photo.naturalWidth) return;
    const headlineText = (titleInput.value || initialHeadline).trim();
    if (layout === 'editorial') drawEditorial(headlineText);
    else if (layout === 'cover') drawCover(headlineText);
    else drawCheatSheet(headlineText);
    download.disabled = false;
    if (shareBtn) shareBtn.disabled = false;
  }

  function scheduleDraw() {
    clearTimeout(drawTimer);
    drawTimer = setTimeout(draw, 80);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = filename;
    link.href = url;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  layouts.forEach(button => {
    button.onclick = () => {
      layout = button.dataset.pinLayout;
      layouts.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      draw();
    };
  });

  titleInput.addEventListener('input', scheduleDraw);
  domainInput.addEventListener('input', scheduleDraw);

  by('pin-copy').onclick = () => copy(descInput.value);
  by('pin-copy-link').onclick = () => copy(location.href);

  download.onclick = () => {
    const link = document.createElement('a');
    link.download = slugFilename();
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  shareBtn.onclick = () => {
    const filename = slugFilename();
    canvas.toBlob(async blob => {
      if (!blob) return;
      try {
        const file = new File([blob], filename, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: titleInput.value || initialHeadline,
            text: descInput.value || initialDescription
          });
          return;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
      downloadBlob(blob, filename);
      if (typeof notify === 'function') notify('Pin PNG downloaded for sharing');
    }, 'image/png');
  };

  photo.onload = draw;
  photo.onerror = () => { download.textContent = 'Photo unavailable'; };

  // Prefer live colored canvas data when creating a pin for the active coloring sheet.
  if (site === 'coloring' && n === key && typeof window.getColoringCanvasData === 'function') {
    const cData = window.getColoringCanvasData();
    photo.src = cData && cData.coloredUrl ? cData.coloredUrl : img(n);
  } else {
    photo.src = img(n);
  }
}
