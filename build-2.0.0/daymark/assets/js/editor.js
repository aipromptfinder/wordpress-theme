(() => {
  let previous, serial = 0;
  function check() {
    const box = document.querySelector('#daymark-width');
    if (!box) return;
    const editor = wp.data.select('core/editor');
    const id = Number(editor?.getEditedPostAttribute?.('featured_media') ?? document.querySelector('#_thumbnail_id')?.value ?? 0);
    const recipe = wp.data.select('core/block-editor')?.getBlocks()?.some(b => b.name === 'daymark/recipe');
    const state = id + ':' + recipe;
    if (state === previous && box.dataset.checked) return;
    previous = state;
    box.dataset.checked = '1';
    const seq = ++serial;
    function show(width) {
      if (seq !== serial) return;
      box.textContent = (width >= 1200 ? '✓ ' : 'Warning: ') + width + 'px wide · minimum 1200px';
      box.style.color = width >= 1200 ? '#126538' : '#a32b16';
      const schema = document.querySelector('#daymark-schema');
      if (recipe && schema?.dataset.active === '1') {
        schema.textContent = 'Recipe + Person requires a title, featured image, ingredients and instructions in a single top-level recipe.';
        return;
      }
      if (schema?.dataset.active === '1') schema.textContent = 'Article + Person, published and modified dates. ' + (width >= 1200 ? 'High-resolution image ready.' : 'High-resolution image missing.');
    }
    if (id <= 0) return show(0);
    const media = wp.media.attachment(id);
    if (media.get('width')) show(media.get('width'));
    else media.fetch().then(() => show(media.get('width') || 0), () => show(0));
  }
  wp.data.subscribe(check);
  setInterval(check, 1500);
  check();
})();
