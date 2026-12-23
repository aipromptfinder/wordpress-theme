const root = document.querySelector('.field');
for (const input of root.querySelectorAll('.pair input')) {
  input.oninput = () => input.parentElement.style.setProperty('--split', input.value + '%');
}
for (const tool of root.querySelectorAll('.tool')) {
  tool.hidden = false;
  const [minus, plus] = tool.querySelectorAll('button');
  let width = 84;
  function resize(change) {
    width = Math.max(48, Math.min(144, width + change));
    tool.querySelector('b').textContent = width + ' in';
    const size = width <= 60 ? '5 × 7' : width <= 84 ? '6 × 9' : width <= 108 ? '8 × 10' : width <= 132 ? '9 × 12' : '10 × 14';
    tool.querySelector('output').textContent = size + ' ft';
    minus.disabled = width === 48;
    plus.disabled = width === 144;
  }
  minus.onclick = () => resize(-6);
  plus.onclick = () => resize(6);
  resize(0);
}
const board = root.querySelector('#board');
if (board) setupBoard();

function setupBoard() {
  const images = new Map();
  const tray = board.querySelector('.tray');
  const canvas = board.querySelector('canvas');
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  const download = board.querySelector('.cta');
  const status = board.querySelector('.note');
  const link = root.querySelector('[data-saved]');
  const storage = 'daymark:board:' + root.dataset.story;
  let saved = [], revision = 0, timer;
  for (const frame of root.querySelectorAll('.photo[data-id]')) {
    const img = frame.querySelector('img');
    if (!img || new URL(img.src).origin !== location.origin) continue;
    const key = frame.dataset.id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.pick = key;
    btn.setAttribute('aria-label', 'Select photo: ' + (img.alt || key));
    if (!images.has(key)) {
      images.set(key,img.src);
      const item = btn.cloneNode();
      const thumb = img.cloneNode();
      thumb.loading = 'lazy';
      thumb.removeAttribute('fetchpriority');
      thumb.sizes = '100px';
      item.append(thumb);
      tray.append(item);
    }
    if (!frame.classList.contains('pair')) {
      btn.className = 'heart';
      btn.textContent = '\u2661';
      btn.setAttribute('aria-pressed','false');
      frame.append(btn);
    }
  }
  if (!images.size || !ctx) return;
  board.hidden = link.hidden = false;
  try {
    saved = JSON.parse(localStorage.getItem(storage) || '[]').filter(k=>images.has(k)).slice(0,3);
  } catch {}
  const buttons = root.querySelectorAll('[data-pick]');
  function notify(message) {
    clearTimeout(timer);
    const toast = root.querySelector('.notice');
    toast.textContent = message;
    timer = setTimeout(()=>toast.textContent='',2200);
  }
  function draw(img,x,y,w,h) {
    const scale = Math.max(w/img.width,h/img.height);
    const a = w/scale, b = h/scale;
    ctx.drawImage(img,(img.width-a)/2,(img.height-b)/2,a,b,x,y,w,h);
  }
  async function refresh() {
    const rev = ++revision;
    link.querySelector('span').textContent = saved.length;
    buttons.forEach(btn=>{
      const active = saved.includes(btn.dataset.pick);
      btn.setAttribute('aria-pressed',active);
      if (btn.classList.contains('heart')) btn.textContent = active ? '♥' : '♡';
    });
    status.textContent = saved.length ? saved.length+' of 3 selected. Tap again to remove.' : 'Sample board · Choose a photo to personalize it.';
    download.disabled = true;
    const list = saved.length ? saved : Array.from(images.keys()).slice(0,3);
    try {
      const imgs = await Promise.all(list.map(async key=>{
        const img = new Image();
        img.src = images.get(key);
        await img.decode();
        return img;
      }));
      if (rev !== revision) return;
      ctx.fillStyle='#fcf8f1';
      ctx.fillRect(0,0,1000,1500);
      ctx.fillStyle='#592036';
      ctx.textAlign='center';
      ctx.font='italic 52px Georgia';
      ctx.fillText(board.dataset.site,500,83,930);
      draw(imgs[0],36,130,928,imgs.length===1?1070:680);
      if(imgs[1]) draw(imgs[1],36,822,imgs.length===2?928:458,378);
      if(imgs[2]) draw(imgs[2],506,822,458,378);
      for(let j=0;j<5;j++){
        const p=ctx.getImageData(110+190*j,430+66*j,1,1).data;
        ctx.fillStyle='rgb('+p.slice(0,3).join(',')+')';
        ctx.fillRect(36+188*j,1214,176,60);
      }
      ctx.fillStyle='#592036';
      ctx.font='56px Georgia';
      ctx.fillText(root.querySelector('h1').textContent,500,1375,930);
      ctx.font='28px Georgia';
      ctx.fillText('THE FIELD GUIDE',500,1444);
      download.disabled=false;
    } catch {
      if (rev === revision) status.textContent='A photo could not load. Choose a different photo.';
    }
  }
  buttons.forEach(btn=>btn.onclick=()=>{
    const key=btn.dataset.pick;
    if(saved.includes(key)){
      saved=saved.filter(k=>k!==key);
      notify('Removed from your board');
    } else if(saved.length===3){
      notify('Board full · Deselect one photo first');
      board.scrollIntoView();
      return;
    } else {
      saved.push(key);
      notify('Saved to your board · '+saved.length+' of 3');
    }
    try {localStorage.setItem(storage,JSON.stringify(saved));} catch {}
    refresh();
  });
  download.onclick=()=>canvas.toBlob(blob=>{
    if (!blob) return notify('Image export failed. Try again.');
    const a=document.createElement('a');
    a.download='moodboard-'+root.dataset.story+'.png';
    a.href=URL.createObjectURL(blob);
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  });
  if (saved.length || !('IntersectionObserver' in window)) refresh();
  else {
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){observer.disconnect();refresh();}
    },{rootMargin:'500px'});
    observer.observe(board);
  }
}
if ('IntersectionObserver' in window) {
  const active = new Set();
  const observer = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if(entry.isIntersecting) active.add(entry.target);
      else active.delete(entry.target);
    }
    document.body.classList.toggle('cut-busy',active.size>0);
    document.dispatchEvent(new Event('daymark:cut'));
  });
  root.querySelectorAll('.tool,.pair,#board').forEach(el=>observer.observe(el));
}
