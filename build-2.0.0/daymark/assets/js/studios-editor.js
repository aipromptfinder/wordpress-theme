(() => {
  'use strict';
  const { registerBlockType } = wp.blocks;
  const { createElement: el } = wp.element;
  const { MediaUpload, MediaUploadCheck, useBlockProps } = wp.blockEditor;
  const { Button, TextControl, TextareaControl, SelectControl } = wp.components;
  const { useSelect } = wp.data;

  const box = { background: '#faf8f4', border: '1px solid #dfd8cd', borderTop: '4px solid #96482a', borderRadius: '10px', padding: '16px' };
  const head = text => el('div', { style: { font: 'bold 18px Georgia,serif', marginBottom: '12px', color: '#2c241d' } }, text);
  const fld = (props, key, label, rows = 0, extra = {}) =>
    el(rows ? TextareaControl : TextControl, {
      label, value: props.attributes[key] ?? '', ...(rows ? { rows } : {}), ...extra,
      onChange: val => props.setAttributes({ [key]: extra.type === 'number' ? Number(val) : val })
    });

  function mediaPicker(props, attrKey, label) {
    const id = props.attributes[attrKey] || 0;
    const media = useSelect(sel => id ? sel('core').getMedia(id) : null, [id]);
    const src = media?.media_details?.sizes?.medium?.source_url || media?.source_url;
    return el('div', { style: { marginBottom: '12px' } },
      src && el('img', { src, alt: '', style: { maxWidth: 200, borderRadius: 8, display: 'block', marginBottom: 8 } }),
      el(MediaUploadCheck, {}, el(MediaUpload, {
        allowedTypes: ['image'], value: id,
        onSelect: item => props.setAttributes({ [attrKey]: item.id }),
        render: ({ open }) => el(Button, { variant: 'secondary', onClick: open }, id ? 'Replace ' + label : 'Select ' + label)
      })),
      id > 0 && el(Button, { variant: 'tertiary', isDestructive: true, onClick: () => props.setAttributes({ [attrKey]: 0 }) }, 'Remove')
    );
  }

  registerBlockType('daymark/room-plan', {
    apiVersion: 3, category: 'widgets', title: 'Daymark Room Plan', icon: 'admin-home',
    description: 'Interactive palette swatches with LRV/daylight simulation, budget tracker and styling checklist.',
    attributes: {
      title: { type: 'string', default: 'Room Refresh Planner' },
      budget: { type: 'number', default: 150 },
      swatches: { type: 'string', default: '' },
      items: { type: 'string', default: '' },
      tasks: { type: 'string', default: '' }
    },
    edit(props) {
      return el('section', useBlockProps({ style: box }),
        head('Room Plan Studio'),
        fld(props, 'title', 'Planner Title'),
        fld(props, 'budget', 'Target Budget ($)', 0, { type: 'number', min: 10 }),
        fld(props, 'swatches', 'Color Swatches (one per line: Hex | Name | Role)', 4),
        fld(props, 'items', 'Shopping Items (one per line: Item | Price)', 4),
        fld(props, 'tasks', 'Styling Checklist (one step per line)', 4)
      );
    },
    save: () => null
  });

  registerBlockType('daymark/prompt-studio', {
    apiVersion: 3, category: 'widgets', title: 'Daymark Prompt Studio', icon: 'art',
    description: 'Interactive AI prompt builder with before/after wipe, aspect ratio reticle and model syntax switcher.',
    attributes: {
      title: { type: 'string', default: 'Prompt Direction Studio' },
      basePrompt: { type: 'string', default: '' },
      imageId: { type: 'number', default: 0 },
      looks: { type: 'string', default: '' },
      defaultModel: { type: 'string', default: 'universal' }
    },
    edit(props) {
      return el('section', useBlockProps({ style: { ...box, borderTopColor: '#4a3fd0' } }),
        head('Prompt Direction Studio'),
        fld(props, 'title', 'Studio Title'),
        mediaPicker(props, 'imageId', 'Original Image'),
        fld(props, 'basePrompt', 'Base Prompt', 4),
        fld(props, 'looks', 'Looks (one per line: Name | Direction | hex1 hex2 hex3 | optionalAttachmentId)', 4),
        el(SelectControl, {
          label: 'Default Model Syntax', value: props.attributes.defaultModel || 'universal',
          options: [
            { label: 'Universal', value: 'universal' },
            { label: 'Midjourney', value: 'midjourney' },
            { label: 'Flux / ChatGPT', value: 'flux' }
          ],
          onChange: v => props.setAttributes({ defaultModel: v })
        })
      );
    },
    save: () => null
  });

  registerBlockType('daymark/coloring-studio', {
    apiVersion: 3, category: 'widgets', title: 'Daymark Coloring Studio', icon: 'edit',
    description: 'Tap-to-fill interactive coloring canvas with harmony presets, PNG download and US Letter printing.',
    attributes: {
      title: { type: 'string', default: 'Interactive Coloring Studio' },
      imageId: { type: 'number', default: 0 },
      paperSize: { type: 'string', default: 'US Letter · Portrait' }
    },
    edit(props) {
      return el('section', useBlockProps({ style: { ...box, borderTopColor: '#b83065' } }),
        head('Interactive Coloring Studio'),
        fld(props, 'title', 'Studio Title'),
        fld(props, 'paperSize', 'Paper Size Label'),
        mediaPicker(props, 'imageId', 'Line-Art Image (defaults to Featured Image)')
      );
    },
    save: () => null
  });

  registerBlockType('daymark/field-note', {
    apiVersion: 3, category: 'widgets', title: 'Daymark Field Note', icon: 'lightbulb',
    description: 'Pro tip with clip-to-sheet button, bench-test ledger and symptom troubleshooter chips.',
    attributes: {
      headline: { type: 'string', default: 'Field note' },
      body: { type: 'string', default: '' },
      tip: { type: 'string', default: '' },
      specs: { type: 'string', default: '' },
      symptoms: { type: 'string', default: '' }
    },
    edit(props) {
      return el('section', useBlockProps({ style: { ...box, borderTopColor: '#1f5743' } }),
        head('Field Note & Troubleshooter'),
        fld(props, 'headline', 'Headline'),
        fld(props, 'body', 'Body', 3),
        fld(props, 'tip', 'Make It Easier Pro-Tip (clippable)', 2),
        fld(props, 'specs', 'Bench-Test Ledger (one per line: Check | Target | Condition)', 3),
        fld(props, 'symptoms', 'Symptom Fixes (one per line: Symptom | Fix)', 3)
      );
    },
    save: () => null
  });
})();
