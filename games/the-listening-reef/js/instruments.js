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
  // A top-layer list stays anchored without changing the sheet dimensions.
  level.dropdown=function(parent,label,labels,value,change){
    const trigger=element(parent,'button','reef-select');
    trigger.type='button';
    trigger.setAttribute('aria-haspopup','listbox');
    let menu;
    function update(){
      trigger.textContent=labels[value];
      trigger.setAttribute('aria-label',label+' · '+labels[value]);
      trigger.setAttribute('aria-expanded',String(!!menu));
    }
    function close(){
      if(!menu)return;
      const old=menu;
      menu=null;
      old.cleanup();
      old.remove();
      update();
    }
    function pick(i){
      value=i;
      close();
      update();
      trigger.focus({preventScroll:true});
      change(i);
    }
    function open(){
      document.querySelector('.reef-options')?.dismiss();
      const topLayer=!!HTMLElement.prototype.showPopover;
      menu=element(topLayer?parent:document.body,'div','reef-options');
      if(topLayer)menu.popover='manual';
      menu.dismiss=close;
      menu.setAttribute('role','listbox');
      const events=new AbortController();
      const listen=(target,type,fn)=>target.addEventListener(type,fn,{capture:true,signal:events.signal});
      const sheet=trigger.closest('.sheet');
      const observer=new MutationObserver(()=>{
        if(!trigger.isConnected||!sheet.classList.contains('open'))close();
      });
      observer.observe(sheet,{attributes:true,attributeFilter:['class'],childList:true,subtree:true});
      menu.cleanup=()=>{events.abort();observer.disconnect();};
      function position(){
        const r=trigger.getBoundingClientRect();
        const above=r.top-14,below=innerHeight-r.bottom-14;
        const up=below<Math.min(menu.scrollHeight+2,252)&&above>below;
        const width=Math.min(innerWidth-16,Math.max(r.width,170));
        Object.assign(menu.style,{
          width:width+'px',left:Math.max(8,Math.min(innerWidth-width-8,r.left))+'px',
          top:up?'auto':r.bottom+6+'px',bottom:up?innerHeight-r.top+6+'px':'auto',
          maxHeight:Math.min(252,up?above:below)+'px'
        });
      }
      listen(window,'resize',position);
      listen(document,'scroll',e=>{if(!menu.contains(e.target))position();});
      const outside=e=>{if(!menu.contains(e.target)&&!trigger.contains(e.target))close();};
      listen(document,'pointerdown',outside);
      listen(document,'focusin',outside);
      menu.setAttribute('aria-label',label);
      labels.forEach((text,i)=>{
        const option=element(menu,'button','reef-option');
        option.textContent=text;
        option.type='button';
        option.setAttribute('role','option');
        option.setAttribute('aria-selected',String(i===value));
        option.tabIndex=i===value?0:-1;
        option.onclick=()=>pick(i);
        option.onkeydown=e=>{
          const moves={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1};
          if(e.key==='Escape'){
            e.preventDefault();e.stopPropagation();close();trigger.focus();
          }else if(moves[e.key]){
            e.preventDefault();
            menu.children[(i+moves[e.key]+labels.length)%labels.length].focus();
          }else if(labels.includes(e.key)){
            e.preventDefault();pick(labels.indexOf(e.key));
          }
        };
      });
      if(topLayer)menu.showPopover();
      update();
      position();
      const selected=menu.children[value];
      menu.scrollTop=selected.offsetTop-(menu.clientHeight-selected.offsetHeight)/2;
      selected.focus({preventScroll:true});
    }
    trigger.onclick=()=>menu?close():open();
    trigger.onkeydown=e=>{
      if(labels.includes(e.key)){e.preventDefault();pick(labels.indexOf(e.key));}
      else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!menu)open();}
    };
    update();
    return trigger;
  };
  const cellCenter=n=>(n-.5)*72;
  function signal(x,peaks,extras=[]){
    let value=0;
    for(const n of peaks){
      const dx=x-cellCenter(n);
      const height=extras.includes(n) ? .45 : 1;
      value+=height*Math.exp(-dx*dx/88)*Math.cos(dx*.26);
    }
    return value;
  }
  const scan=Array.from({length:721},(_,x)=>
    (24+x*432/720).toFixed(1)+','+(219-96*signal(x,level.sonar.archive.wave)).toFixed(1));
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
      if(current&&p.extras?.length)frame.setAttribute('aria-label',frame.getAttribute('aria-label')+T({en:'. Small peaks in cells ',uk:'. Дрібні піки у клітинках '})+p.extras.join(', '));
      const canvas=element(frame,'canvas','reef-trace');
      const lead=p.timing?144:0;
      canvas.width=720+lead;canvas.height=98;
      canvas.setAttribute('aria-hidden','true');
      const c=canvas.getContext('2d');
      const extras=current?p.extras||[]:[];
      const color=current&&p.model?colors.model:colors.reef;
      if(p.timing){
        scale.remove();
        frame.classList.add('timing');
        c.strokeStyle='#244656';
        for(let x=72;x<canvas.width;x+=72)c.strokeRect(x,0,1,98);
      }
      function line(start,end,ink,read){
        c.shadowColor=ink;c.shadowBlur=4;c.strokeStyle=ink;c.lineWidth=3;c.beginPath();
        for(let x=start;x<=end;x++)c.lineTo(x,68-49*read(x));
        c.stroke();
      }
      if(lead)line(0,lead,colors.station,x=>signal(x,[current?1:2]));
      // Keep interference unclassified during the matching puzzle.
      const ink=x=>extras.includes(1+Math.floor((x-lead)/72))?colors.shrimp:color;
      const read=x=>signal(x-lead,peaks,extras);
      let start=lead;
      for(let x=lead+72;x<canvas.width;x+=72){
        if(ink(x)!==ink(start)){line(start,x,ink(start),read);start=x;}
      }
      line(start,canvas.width,ink(start),read);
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
  level.showRecording=(body,f)=>scope(body,{wave:f.chart.rhythm,caption:level.clues.passive.title});
  const t=(en,uk)=>({en,uk});
  const colors={reef:'#63f4de',station:'#ffca73',shrimp:'#ff897c',model:'#f5f8ff'};
  function legend(parent,entries){
    const row=element(parent,'div','reef-legend');
    for(const [key,label] of entries){
      const entry=element(row,'span',null,label);
      entry.style.color=colors[key];
    }
  }
  function timing(body,f){
    legend(body,[['station',t('Station pulse','Імпульс станції')],['reef',t('Received peaks','Прийняті піки')]]);
    scope(body,{wave:f.chart.rhythm,ref:f.chart.rhythm,timing:true,
      caption:t('First transmission','Перша передача'),refCaption:t('Delayed transmission','Передача із затримкою')});
    element(body,'p',null,level.clues.note.text);
  }
  function wildlife(body,f){
    legend(body,[['reef',t('Reef signal','Сигнал рифу')],['shrimp',t('Extra peaks','Додаткові піки')]]);
    scope(body,level.sonar.signals(f.chart).shrimp);
    element(body,'p',null,level.clues.shrimp.text);
  }
  function currents(body,f,has){
    const both=has('archive')&&has('passive');
    const chart={...level.sonar.archive,caption:t('Past · Slow current','Минуле · Слабка течія')};
    if(both){
      chart.ref=f.chart.rhythm;
      chart.refCaption=t('Present · Transmitter off','Сьогодні · Передавач вимкнено');
    }
    scope(body,chart);
    element(body,'p',null,!both?level.clues.archive.text:has('log')?
      t('The same time span holds three peaks in the old scan and four today. Okoro saw the gaps shrink as water sped up.',
        'За однаковий час на старому записі видно три піки, а сьогодні — чотири. Окоро помітив, що зі зростанням швидкості течії паузи скорочуються.'):
      t('The peaks are closer together today. What changed since the old scan?',
        'Сьогодні піки ближчі один до одного. Що змінилося від часу старого запису?'));
  }
  function evidence(body,f,has){
    const details=element(body,'details','reef-route');
    element(details,'summary',null,t('Review the evidence','Переглянути докази'));
    if(has('note'))timing(details,f);
    if(has('passive'))element(details,'p',null,level.clues.passive.text);
    if(has('shrimp'))wildlife(details,f);
    if(has('archive'))currents(details,f,has);
    else if(has('passive'))level.showRecording(details,f);
    if(has('log')&&!(has('archive')&&has('passive')))element(details,'p',null,level.clues.log.text);
    if(has('flow'))element(details,'p',null,level.clues.flow.observation({facts:f})?.text||level.clues.flow.text);
    if(has('map'))element(details,'p',null,level.clues.map.text);
    return details;
  }
  level.recordingReview=(body,f,has)=>{
    if(['note','passive','shrimp','archive','log','flow','map'].some(has))evidence(body,f,has);
  };
  for(const [key,question,mount] of [
    ['note',t('Does the signal follow the station pulse?','Чи залежить сигнал від імпульсу станції?'),timing],
    ['shrimp',t('Could shrimp produce the four beats?','Чи можуть креветки створювати ці чотири удари?'),wildlife],
    ['archive',t('How far apart were the peaks at low flow?','Якими були паузи між піками за слабкої течії?'),currents]
  ]){
    const panel=level.closeups[key];
    panel.image=null;
    panel.content=()=>({body:question});
    panel.mount=(body,f,dispatch,has)=>mount(body,f,has);
  }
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
        let reviewing=false;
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
          if(p.model){
            const review=evidence(form,f,has);
            review.open=reviewing;
            review.ontoggle=()=>{reviewing=review.open;};
            model(form,p.model);
            legend(form,[['model',t('Simulation','Симуляція')],['reef',t('Recording','Запис')],['shrimp',t('Shrimp','Креветки')]]);
          }
          function choose(id){
            const result=dispatch(id);
            render(result,id);
          }
          if(p.cartridge){
            if(key==='monitor'&&has('archive'))currents(form,f,has);
            else level.showRecording(form,f);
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
            const row=element(form,'div','reef-evidence');
            element(row,'span',null,cue);
            const select=level.dropdown(row,T(cue),choices.map(c=>T(c.label)),value,i=>choose(choices[i].id));
            select.dataset.action=choices[value].id;
          }
          const row=element(form,'div','reef-row');
          for(const c of p.buttons)if(c.label&&(!p.fields||c.id==='model-test'))button(row,c);
          if(focus){
            root.tabIndex=-1;
            const target=form.querySelector('[data-action="'+focus+'"]')||root;
            target.focus({preventScroll:true});
            if(saving||focus==='model-test')(p.cartridge?target:feedback).scrollIntoView({block:'nearest'});
          }
        }
        render();
      }};
    level.closeups[key+'-'+period]=closeup;
  }
})();
