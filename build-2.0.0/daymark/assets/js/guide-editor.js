(() => {
  const panel=document.querySelector('#dm-builder');
  if (!panel) return;
  const inputs=panel.querySelectorAll('[data-key]');
  const media=panel.querySelectorAll('[data-media]');
  const [copy,output]=panel.querySelectorAll('textarea');
  const rug=panel.querySelector('input[type=checkbox]');
  const status=panel.querySelector('[role=status]');
  function update() {
    const attrs={};
    for (const input of inputs) {
      const value=input.value.trim().replace(/["<>\[\]]/g,'');
      if (value) attrs[input.dataset.key]=value;
    }
    for (const btn of media) if(btn.dataset.id) attrs[btn.dataset.media]=btn.dataset.id;
    if(rug.checked) attrs.tool='rug';
    const valid=/^[1-9]\d*$/.test(attrs.n) && attrs.title && attrs.label && attrs.image && copy.value.trim();
    output.value=valid?'[daymark_step '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+']'+copy.value.trim()+'[/daymark_step]':'';
    status.textContent=valid?'':'Add a number, label, heading, main photo and text.';
  }
  for (const btn of media) {
    btn.dataset.caption=btn.textContent;
    btn.onclick=()=>{
      if(btn.dataset.id){delete btn.dataset.id;btn.textContent=btn.dataset.caption;update();return;}
      const picker=wp.media({title:btn.dataset.caption,library:{type:'image'},multiple:false});
      picker.on('select',()=>{
        const item=picker.state().get('selection').first().toJSON();
        btn.dataset.id=item.id;
        btn.textContent=btn.dataset.caption+' · '+item.filename+' ×';
        update();
      });
      picker.open();
    };
  }
  panel.oninput=update;
  panel.querySelector('[data-copy-step]').onclick=async()=>{
    update();
    if(!output.value)return;
    output.select();
    try{await navigator.clipboard.writeText(output.value);status.textContent='Copied. Paste into the post.';}
    catch{status.textContent='Press Ctrl+C or Command+C to copy.';}
  };
  panel.querySelector('[data-next]').onclick=()=>{
    for(const input of inputs)input.value=input.dataset.key==='n'?Number(input.value)+1:'';
    for(const btn of media){delete btn.dataset.id;btn.textContent=btn.dataset.caption;}
    rug.checked=false;copy.value=output.value=status.textContent='';
  };
})();