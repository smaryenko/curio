(function(){
  'use strict';
  const level=LM.levels['the-listening-reef'], T=LM.t;
  function element(parent,tag,cls,label){
    const e=document.createElement(tag);
    if(cls) e.className=cls;
    if(label) e.textContent=T(label);
    parent.appendChild(e);
    return e;
  }
  const cellCenter=n=>(n-.5)*72;
  function signal(x,peaks,withShrimp=false){
    let value=0;
    for(const n of peaks){
      const dx=x-cellCenter(n);
      const height=withShrimp&&n%2===1 ? .45 : 1;
      value+=height*Math.exp(-dx*dx/88)*Math.cos(dx*.26);
    }
    return value;
  }
  const scan=Array.from({length:721},(_,x)=>
    (24+x*432/720).toFixed(1)+','+(219-96*signal(x,level.sonar.records.archive.wave)).toFixed(1));
  level.clues.archive.image=level.diagram('<polyline points="'+scan.join(' ')+'" fill="none" stroke="#63f4de" stroke-width="5" stroke-linejoin="round"/>');
  function scope(parent,p,choose){
    function strip(label,peaks,current){
      const row=element(parent,'div','reef-strip');
      element(row,'div','reef-caption',label);
      const frame=element(row,'div','reef-screen');
      const picks=current?null:p.picks;
      const scale=element(frame,'div','reef-scale');
      for(let n=1;n<=10;n++){
        const pick=picks?.find(point=>point.n===n);
        if(!pick){
          const label=element(scale,'span');
          label.textContent=n;
          label.setAttribute('aria-hidden','true');
          continue;
        }
        const b=element(scale,'button','reef-pick');
        b.textContent=n;
        b.type='button';b.dataset.action=pick.id;
        b.setAttribute('aria-pressed',String(pick.selected));
        b.setAttribute('aria-label',T({en:'Peak in cell '+n,uk:'Пік у клітинці '+n}));
        b.onclick=()=>choose(pick.id);
      }
      if(!picks){
        frame.setAttribute('role','img');
        const cells=peaks.join(', ');
        frame.setAttribute('aria-label',T({en:cells?'Peaks in cells '+cells:'No peaks',uk:cells?'Піки у клітинках '+cells:'Піків немає'}));
      }
      const canvas=element(frame,'canvas','reef-trace');
      canvas.width=720;canvas.height=98;
      canvas.setAttribute('aria-hidden','true');
      const c=canvas.getContext('2d');
      c.shadowColor='#36cdb8';c.shadowBlur=5;
      c.strokeStyle='#63f4de';c.lineWidth=3;c.beginPath();
      const withShrimp=current&&(p===level.sonar.records.shrimp||p.model?.swarm);
      for(let x=0;x<=720;x++){
        c.lineTo(x,68-49*signal(x,peaks,withShrimp));
      }
      c.stroke();
    }
    strip(p.caption,p.wave,true);
    if(p.ref) strip(p.refCaption,p.ref,false);
  }
  function model(parent,m){
    const box=element(parent,'div','reef-model');
    const img=element(box,'img');
    img.src=level.clues.map.image;img.alt=T(level.clues.map.title);
    if(m.flow){
      box.classList.toggle('fast',m.flow===2);
      for(const [i,[x,y]] of [[24,67],[60,29],[79,69]].entries()){
        if((i&&!m.open)||(i===2&&m.partial)) break;
        const ring=element(box,'i');
        ring.style.left=x+'%';ring.style.top=y+'%';
        ring.style.animationDelay=(m.flow===2?.32:.68)*i+'s';
      }
    }
    if(m.swarm) element(box,'span','reef-flicker');
  }
  level.showRecording=body=>scope(body,{wave:level.sonar.rhythm,caption:level.clues.passive.title});
  level.closeups.shrimp.mount=body=>scope(body,level.sonar.records.shrimp);
  level.closeups.archive.mount=body=>scope(body,level.sonar.records.archive);
  for(const key of level.sonar.names) for(const period of ['past','present']){
    const obj=level.objects.find(o=>o.id===key);
    const closeup={title:obj.name,content:()=>({}),
      mount(body,f,dispatch,has){
        const root=element(body,'section','reef-console');
        const status=element(root,'div','reef-status');
        status.setAttribute('aria-live','polite');
        const form=element(root,'div');
        const feedback=element(root,'div','reef-feedback');
        feedback.setAttribute('role','status');
        function render(result,focus){
          const p=level.sonar.panel(key,period==='past',f,has);
          const saving=focus==='monitor-save';
          status.textContent=T(saving?p.info:result?.message||p.info);
          feedback.textContent='';
          if(focus==='model-test'&&result?.message){
            feedback.classList.add('retry');
            feedback.textContent=T(result.message);
            status.textContent=T(p.info);
          }
          if(p.picks){
            const count=p.picks.filter(x=>x.selected).length;
            feedback.classList.toggle('retry',saving);
            feedback.textContent=saving?T(result?.message||{
              en:'Recording unavailable. Reopen the transmitter.',
              uk:'Запис недоступний. Відкрийте передавач ще раз.'
            }):T({en:'Selected peaks · ',uk:'Вибрано піків · '})+count;
          }
          form.replaceChildren();
          if(p.ending){
            status.textContent=T('solved');
            const img=element(form,'img','closeup-img');
            img.src='assets/cavity.jpg';img.alt=T(level.clues.map.title);
            element(form,'p',null,level.resolution.explanation);
            element(form,'p','reef-caption',level.resolution.epilogue);
            return;
          }
          if(p.model) model(form,p.model);
          function choose(id){
            const result=dispatch(id);
            if(result?.item)return LM.ui.sheets.close();
            render(result,id);
          }
          if(p.cartridge){
            level.showRecording(form);
            const img=element(form,'img','bag-art');
            img.src=level.inventory.art.cartridge;img.alt=T(level.inventory.names.cartridge);
          }
          if(p.wave) scope(form,p,choose);
          function button(group,c,selected){
            const b=element(group,'button','btn',c.label);
            b.type='button';b.dataset.action=c.id;
            if(selected!==undefined) b.setAttribute('aria-pressed',String(selected));
            b.onclick=()=>choose(c.id);
          }
          for(const {cue,value,choices} of p.fields||[]){
            const row=element(form,'label','reef-evidence');
            element(row,'span',null,cue);
            const select=element(row,'select');
            for(const choice of choices)select.add(new Option(T(choice.label),choice.id));
            select.value=select.dataset.action=choices[value].id;
            select.onchange=()=>choose(select.value);
          }
          const row=element(form,'div','reef-row');
          for(const c of p.buttons)if(c.label&&(!p.fields||c.id==='model-test'))button(row,c);
          if(focus){
            root.tabIndex=-1;
            const next=saving&&p.cartridge?'monitor-take':focus;
            const target=form.querySelector('[data-action="'+next+'"]')||root;
            target.focus({preventScroll:true});
            if(saving||focus==='model-test')(p.cartridge?target:feedback).scrollIntoView({block:'nearest'});
          }
        }
        render();
      }};
    level.closeups[key+'-'+period]=closeup;
  }
})();
