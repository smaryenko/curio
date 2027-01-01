// Use the same Curio shell as the timeline mysteries, with a day and city destinations.
LM.romanControls=function(t,prefs,onSettings,reset){
  const $=id=>document.getElementById(id);
  const {el}=LM.ui,T=LM.t;
  LM.ui.init({home:document.body.dataset.home});
  const stage=document.querySelector('.stage'),bar=document.querySelector('.topbar'),dock=document.querySelector('.dock');
  const canvas=$('scene');
  stage.append($('world'));
  $('canvas-slot').replaceWith(canvas);
  canvas.tabIndex=0;
  $('time').replaceWith($('rest'));
  const mapButton=$('btn-explain');
  mapButton.replaceChildren(el('span'),el('span',null,t('Map','Мапа')));
  mapButton.firstChild.innerHTML='<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/></svg>';
  const lang=el('div',{class:'lang-switch',role:'radiogroup','aria-label':T('language')});
  for(const l of LM.i18n.langs)lang.append(el('button',{role:'radio',lang:l.id,
    'aria-checked':String(LM.i18n.lang()===l.id),'aria-label':l.name,on:()=>LM.i18n.set(l.id)},l.label));
  $('btn-menu').before(lang);
  $('zoom-out').before(el('button',{class:'icon-btn',id:'fit',html:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/></svg>'}));
  for(const node of document.querySelectorAll('.icon-btn[aria-label]'))node.title=node.ariaLabel;
  const title=t('The Missing Register','Зникла книга');
  $('level-title').textContent=title;
  // Let the header, action row and dock reserve their own space as text wraps.
  const layout=el('div',{id:'rome-layout'});
  document.body.prepend(layout);
  layout.append(bar,stage,$('actions'),dock);
  const sheets=LM.ui.sheets;
  function menu(){
    const background=[stage,bar,dock,$('object-list'),document.querySelector('.zoom'),$('actions')];
    sheets.open({eyebrow:T('menu'),title,onClose(){
      for(const node of background)node.inert=false;
      $('btn-menu').focus({preventScroll:true});
    },render(body){
      body.append(el('p',{class:'muted'},t('Choose a district to travel. Inspect a location to examine its objects. Drag to pan and pinch or scroll to zoom. Select Day to rest.',
        'Обери квартал для подорожі. Оглянь місце, щоб дослідити предмети. Перетягуй сцену, змінюй масштаб коліщатком або двома пальцями. Для відпочинку натисни «День».')));
      for(const key of ['showOutlines','disablePulseMarkers']){
        const label=el('label',{class:'option'}),input=el('input',{type:'checkbox',role:'switch'});
        input.checked=!!prefs[key];
        input.onchange=()=>{
          prefs[key]=input.checked;
          LM.store.save('lm.prefs',{...LM.store.load('lm.prefs'),[key]:input.checked});
          onSettings();
        };
        label.append(el('span',null,T(key)),input);body.append(label);
      }
      const row=el('div',{class:'actions'});
      row.append(el('button',{class:'btn danger block',on:()=>{
        if(window.confirm(t('Start again? This clears your investigation, evidence and any coin earned.','Почати спочатку? Перебіг справи, докази й отриману монету буде втрачено.'))){
          sheets.dismiss();reset();
        }
      }},T('resetLevel')));
      body.append(row);
    }});
    for(const node of background)node.inert=true;
  }
  $('btn-menu').onclick=menu;

};
