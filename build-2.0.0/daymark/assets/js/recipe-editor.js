(() => {
  'use strict';
  const { registerBlockType, createBlock } = wp.blocks;
  const { createElement: el } = wp.element;
  const { InnerBlocks, MediaUpload, MediaUploadCheck, useBlockProps } = wp.blockEditor;
  const { Button, TextControl, TextareaControl, Notice } = wp.components;
  const { useSelect, useDispatch } = wp.data;
  const recipe = 'daymark/recipe', ingredients = 'daymark/ingredients', step = 'daymark/step';
  const wine = '#721d30';
  const panel = { background: '#fffaf5', color: '#35201e', padding: '18px', border: '1px solid #ead9d3', borderRadius: '10px' };
  const row = { display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' };
  const heading = title => el('div', { style: { color: wine, font: 'bold 24px Georgia,serif', marginBottom: '14px' } }, title);
  const button = (text, onClick, disabled = false) => el(Button, { variant: 'secondary', onClick, disabled }, text);
  const strings = (...keys) => Object.fromEntries(keys.map(key => [key, {type: 'string'}]));
  const field = ({ attributes, setAttributes }, key, label, rows = 0, options = {}) =>
    el(rows ? TextareaControl : TextControl, {
      label, value: attributes[key] || '', ...(rows ? { rows } : {}), ...options,
      onChange: value => setAttributes({ [key]: value })
    });
  const common = { apiVersion: 3, category: 'widgets', supports: { html: false, multiple: false } };
  registerBlockType(recipe, {
    ...common, title: 'Daymark Recipe', icon: 'food',
    description: 'Build a recipe with ingredients, timed preparation and step photos.',
    attributes: strings('summary', 'prep', 'cook', 'servings', 'cuisine', 'course', 'equipment', 'swaps', 'storage', 'nutrition'),
    edit(props) {
      const { clientId } = props;
      const { replaceInnerBlocks } = useDispatch('core/block-editor');
      const { children, featured } = useSelect(select => ({
        children: select('core/block-editor').getBlocks(clientId),
        featured: select('core/editor')?.getEditedPostAttribute('featured_media')
      }), [clientId]);
      const steps = children.filter(child => child.name === step);
      const template = wp.element.useMemo(() => [
        [ingredients], ...Array.from({ length: Math.max(1, steps.length) }, () => [step])
      ], [steps.length]);
      const incomplete = !featured || !children.some(child => child.name === ingredients && child.attributes.lines?.trim())
        || !steps.length || steps.some(child => !child.attributes.instruction?.trim());
      // Keep ingredients first. Only the explicit controls below edit the locked child list.
      return el('section', useBlockProps({ style: { ...panel, borderTop: '5px solid ' + wine } }),
        heading('Recipe card'),
        incomplete && el(Notice, { status: 'warning', isDismissible: false },
          'For recipe search results, set a featured photo, list ingredients and complete each step.'),
        field(props, 'summary', 'Short description', 3),
        el('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(125px,1fr))', gap: 12 } },
          field(props, 'prep', 'Prep (minutes)', 0, { type: 'number', min: 0, step: 1 }),
          field(props, 'cook', 'Cook (minutes)', 0, { type: 'number', min: 0, step: 1 }),
          field(props, 'servings', 'Servings', 0, { type: 'number', min: 1, step: 1 }),
          field(props, 'course', 'Course'), field(props, 'cuisine', 'Cuisine')),
        el('details', { style: { marginBottom: 16 } },
          el('summary', { style: { cursor: 'pointer' } }, 'Optional cooking notes'),
          field(props, 'equipment', 'Equipment (one item per line)', 3),
          field(props, 'swaps', 'Ingredient substitutions', 3),
          field(props, 'storage', 'Storage and reheating', 3),
          field(props, 'nutrition', 'Nutrition per serving (verified values only)', 3)),
        el(InnerBlocks, { template, templateLock: 'all', allowedBlocks: [ingredients, step], renderAppender: false }),
        el(Button, { variant: 'primary', style: { background: wine },
          onClick: () => replaceInnerBlocks(clientId, [...children, createBlock(step)], false)
        }, '+ Add step')
      );
    },
    save: () => el(InnerBlocks.Content)
  });
  registerBlockType(ingredients, {
    ...common, title: 'Recipe Ingredients', parent: [recipe], icon: 'editor-ul',
    attributes: strings('lines'),
    edit(props) {
      return el('div', useBlockProps({ style: panel }), heading('Ingredients'),
        field(props, 'lines', 'One ingredient per line, including the quantity', 6));
    },
    save: () => null
  });
  registerBlockType(step, {
    ...common, title: 'Recipe Step', parent: [recipe], icon: 'format-image', supports: { html: false },
    attributes: { ...strings('label', 'instruction'), image: { type: 'number' } },
    edit(props) {
      const { clientId, attributes: { image }, setAttributes } = props;
      const { replaceInnerBlocks } = useDispatch('core/block-editor');
      const { parent, siblings, media } = useSelect(select => {
        const editor = select('core/block-editor');
        const parent = editor.getBlockRootClientId(clientId);
        return { parent, siblings: editor.getBlocks(parent), media: image ? select('core').getMedia(image) : null };
      }, [clientId, image]);
      const index = siblings.findIndex(child => child.clientId === clientId);
      const move = delta => {
        const next = siblings.slice();
        next.splice(index, 1);
        if (delta) next.splice(index + delta, 0, siblings[index]);
        replaceInnerBlocks(parent, next, false);
      };
      const src = media?.media_details?.sizes?.medium?.source_url || media?.source_url;
      return el('div', useBlockProps({ style: panel }), heading('Step ' + String(index).padStart(2, '0')),
        src && el('img', { src, alt: media.alt_text || '', style: { width: '100%', maxHeight: 240, objectFit: 'cover', borderRadius: 8 } }),
        el('div', { style: { ...row, marginBottom: 14 } },
          el(MediaUploadCheck, {}, el(MediaUpload, { allowedTypes: ['image'], value: image,
            onSelect: item => setAttributes({ image: item.id }),
            render: ({ open }) => button(image ? 'Replace photo' : 'Add step photo', open)
          })),
          image > 0 && button('Remove photo', () => setAttributes({ image: 0 }))),
        field(props, 'label', 'Short step title'),
        field(props, 'instruction', 'Instructions', 4),
        el('div', { style: row },
          button('Move up', () => move(-1), index <= 1),
          button('Move down', () => move(1), index >= siblings.length - 1),
          button('Remove step', () => move(0), siblings.length <= 2))
      );
    },
    save: () => null
  });
})();
