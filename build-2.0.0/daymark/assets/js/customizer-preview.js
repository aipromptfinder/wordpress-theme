(() => {
  const {controls, looks, sliders} = window.daymarkDesign;
  const api = wp.customize;
  const root = document.documentElement;
  const inkMap = {linen:'#2c241d',berry:'#2c1b18',indigo:'#15152c',playful:'#27213f',news:'#132343'};
  const mutedMap = {linen:'#6c6055',berry:'#745d55',indigo:'#5a5975',playful:'#625b76'};
  const weightMap = {linen:'400',berry:'400',indigo:'700',playful:'700'};
  const accentInkMap = {linen:'#fff9f0',berry:'#fffaf4',indigo:'#ffffff',playful:'#ffffff'};
  const accent3Map = {linen:'#c2874a',berry:'#3e6a51',indigo:'#1fa594',playful:'#ffc43d'};
  const set = (name, value) => {
    root.style.setProperty('--theme-' + name, value);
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
  api('dm_look', setting => setting.bind(name => {
    if (!looks[name]) return;
    const [,accent,secondary,paper,surface,display,radius] = looks[name];
    if (controls) {
      Object.entries({accent,paper,radius}).forEach(([key,v]) => api('dm_' + key).set(v));
    } else {
      const ink = inkMap[name] || '#181d26';
      const muted = mutedMap[name] || `color-mix(in srgb,${ink} 68%,${paper})`;
      Object.entries({accent,secondary,paper,surface,display,radius:radius+'px',ink}).forEach(([key,v]) => set(key,v));
      root.style.setProperty('--muted', muted);
      root.style.setProperty('--display-weight', weightMap[name] || '700');
      root.style.setProperty('--accent-ink', accentInkMap[name] || '#ffffff');
      root.style.setProperty('--accent-3', accent3Map[name] || '#c2874a');
      root.style.setProperty('--focus', accent);
      root.style.setProperty('--line', `color-mix(in srgb,${ink} 14%,transparent)`);
      root.style.setProperty('--rule', `color-mix(in srgb,${ink} 22%,transparent)`);
      if (document.body) {
        [...document.body.classList].filter(c => c.startsWith('dm-preset-')).forEach(c => document.body.classList.remove(c));
        document.body.classList.add('dm-preset-' + name);
      }
    }
  }));
  if (controls) return;
  for (const key of ['accent','paper',...Object.keys(sliders)]) {
    api('dm_' + key, setting => setting.bind(v => {
      set(key, v + (sliders[key]?.[5] || ''));
      if (key === 'accent') root.style.setProperty('--focus', v);
    }));
  }
})();
