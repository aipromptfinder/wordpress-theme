(() => {
  const {controls, looks, sliders, fontPairs, tokens, defaults} = window.daymarkDesign;
  const api = wp.customize;
  const root = document.documentElement;
  const set = (name, value) => {
    root.style.setProperty('--theme-' + name, name === 'link' && !value ? 'var(--action)' : value);
    if (name === 'weight') root.style.setProperty('--display-weight', String(value));
    if (name === 'accent' || name === 'paper' || name === 'ink' || name === 'display') root.style.setProperty('--' + name, value);
    if (name === 'secondary') root.style.setProperty('--accent-2', value);
    if (name === 'surface') root.style.setProperty('--soft', value);
    if (name === 'radius') {
      const n = parseFloat(value) || 0;
      root.style.setProperty('--hero-radius', Math.max(8, n + 4) + 'px');
      root.style.setProperty('--card-radius', Math.max(4, n) + 'px');
      root.style.setProperty('--radius-lg', Math.max(12, n + 8) + 'px');
    }
  };
  const applyLookDefaults = name => {
    if (!looks[name]) return;
    Object.entries(defaults[name]).forEach(([key,v]) => {
      if (api('dm_' + key)) api('dm_' + key).set(v);
    });
  };
  api('dm_look', setting => setting.bind(name => {
    if (!looks[name]) return;
    const [,accent,secondary,paper,surface,display,radius] = looks[name];
    if (controls) {
      applyLookDefaults(name);
    } else {
      const {ink,link,weight,scale} = defaults[name];
      const pairKey = api('dm_font_pair') ? api('dm_font_pair').get() : 'preset';
      const activeDisplay = (fontPairs[pairKey] && fontPairs[pairKey][1]) || display;
      Object.entries({accent,secondary,paper,surface,display:activeDisplay,radius:radius+'px',ink,link,weight:String(weight),scale:String(scale)}).forEach(([key,v]) => set(key,v));
      for (const [key, value] of Object.entries(tokens[name])) root.style.setProperty('--' + key, value);
      root.style.setProperty('--focus', accent);
      if (document.body) {
        [...document.body.classList].filter(c => c.startsWith('dm-preset-')).forEach(c => document.body.classList.remove(c));
        document.body.classList.add('dm-preset-' + name);
      }
    }
  }));
  if (controls) {
    const rgb = value => {
      if (!/^#([a-f0-9]{3}|[a-f0-9]{6})$/i.test(value)) return null;
      const hex = value.length === 4 ? value.slice(1).replace(/./g, '$&$&') : value.slice(1);
      return hex.match(/../g).map(channel => parseInt(channel, 16));
    };
    const luminance = channels => channels.reduce((sum, value, i) => {
      const c = value / 255;
      return sum + [.2126, .7152, .0722][i] * (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
    }, 0);
    const contrast = () => {
      const get = key => rgb(api('dm_' + key)?.get());
      const background = get('paper');
      if (!background) return;
      const base = luminance(background);
      // The default link uses --action, an 88% sRGB accent mix with #111.
      const link = get('link') || get('accent')?.map(c => .88 * c + .12 * 17);
      for (const [key, color] of [['ink', get('ink')], ['link', link]]) {
        const notes = api('dm_' + key)?.notifications;
        if (!notes) continue;
        notes.remove('dm_contrast');
        if (!color) continue;
        const ink = luminance(color);
        const ratio = (Math.max(base, ink) + .05) / (Math.min(base, ink) + .05);
        if (ratio < 4.5) notes.add(new api.Notification('dm_contrast', {
          type: 'warning', message: 'Low contrast against page background (' + ratio.toFixed(2) + ' to 1). Aim for at least 4.5 to 1 for normal text.'
        }));
      }
    };
    api.bind('ready', () => {
      for (const key of ['ink', 'link', 'paper', 'accent']) api('dm_' + key, setting => setting.bind(contrast));
      contrast();
    });
    api.section('dm_style', section => {
      section.expanded.bind(() => {
        const list = section.contentContainer && section.contentContainer[0];
        if (!list || list.querySelector('.dm-reset-look-btn')) return;
        const li = document.createElement('li');
        li.className = 'customize-control dm-reset-look-wrap';
        li.style.marginTop = '8px';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'button button-secondary dm-reset-look-btn';
        btn.textContent = 'Reset colors, type & radius to Look defaults';
        btn.addEventListener('click', () => applyLookDefaults(api('dm_look').get()));
        li.appendChild(btn);
        list.appendChild(li);
      });
    });
    return;
  }
  api('dm_font_pair', setting => setting.bind(pairKey => {
    const lookName = api('dm_look') ? api('dm_look').get() : 'neutral';
    const lookDisplay = (looks[lookName] && looks[lookName][5]) || 'var(--theme-font)';
    set('display', (fontPairs[pairKey] && fontPairs[pairKey][1]) || lookDisplay);
  }));
  for (const key of ['accent','secondary','paper','ink','link',...Object.keys(sliders)]) {
    api('dm_' + key, setting => setting.bind(v => {
      set(key, v + (sliders[key]?.[5] || ''));
      if (key === 'accent') root.style.setProperty('--focus', v);
    }));
  }
})();
