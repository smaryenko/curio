(function(){
  'use strict';
  const level=LM.levels['the-listening-reef'], t=(en,uk)=>({en,uk});
  const names={
    photo:t('Photo · Present','Фото · Сьогодні'),oldPhoto:t('Photo · Past','Фото · Минуле'),letter:t('Water-stained letter','Мокрий лист'),
    draft:t('Unfinished draft','Чернетка'),message:t('Restored letter','Відновлений лист'),
    lens:t('Polarizing lens','Поляризаційна лінза'),chart:t('Chart fragment','Фрагмент карти'),
    cartridge:t('Reef recording','Касета із записом рифу'),
    viewer:t('Reef viewer','Оптичний прилад')
  };
  const art={oldPhoto:'assets/team.jpg',cartridge:'cartridge',draft:'draft',letter:'letter',message:'message',photo:'assets/team.jpg',lens:'polarizing-lens',chart:'map-fragment',viewer:'reef-viewer'};
  for(const id of ['cartridge','draft','letter','message','lens','chart','viewer']) art[id]='assets/equipment/'+art[id]+'.png';
  const keys=['photo','letter','draft','valve','locker','lock','scope','node0','node1','node2','tape'];
  const recipes=[['letter','draft','message'],['lens','chart','viewer']];

  const photoId=past=>past?'oldPhoto':'photo';
  const base={bag:[],dial:'000',diverted:false,setting:0,reading:false,
    mounted:false,trail:[90],traced:false,program:'',wired:false,tape:false};
  Object.assign(level.initialFacts,base);
  const items=f=>f.bag;
  const canCombine=(f,id)=>recipes.some(([a,b])=>(id===a||id===b)&&items(f).includes(a)&&items(f).includes(b));
  const canArm=(f,has)=>f.mounted&&f.traced&&has('echo')&&has('plan');
  const canRecover=(f,has)=>canArm(f,has)&&f.wired&&f.program===f.chart.receiverOrder&&!f.tape;
  function found(f,id){
    if(f.mounted&&['lens','chart','viewer'].includes(id))return true;
    return f.bag.includes(id)||recipes.some(([a,b,c])=>(id===a||id===b)&&f.bag.includes(c));
  }
  function take(f,id){
    if(!found(f,id)) f.bag.push(id);
    return {item:id,message:t('In your backpack · '+names[id].en,'У рюкзаку · '+names[id].uk)};
  }
  const act=level.actions;
  function at(key,verb,apply){
    const o=level.objects.find(x=>x.id===key);
    act[key+'-'+verb]=(s,v,ctx)=>s.scene===o.scene&&o.periods.includes(s.period)&&level.available(o,v,ctx.hasClue)?
      apply(s.facts,s.period==='past',ctx.hasClue):null;
  }
  at('photo','take',(f,past)=>take(f,photoId(past)));
  for(const id of ['letter','draft']) at(id,'take',f=>take(f,id));
  for(const a of Object.keys(names)) for(const b of Object.keys(names)){
    act['join-'+a+'-'+b]=({facts:f})=>{
      if(!items(f).includes(a)||!items(f).includes(b)||a===b) return null;
      const pair=recipes.find(([x,y])=>a===x&&b===y||a===y&&b===x);
      if(!pair) return {message:t('These pieces do not fit.','Ці предмети не поєднуються.')};
      f.bag=f.bag.filter(id=>id!==a&&id!==b);
      return take(f,pair[2]);
    };
  }
  at('valve','read',(f,past)=>{
    if(!past||f.reading||!found(f,'message')) return null;
    f.reading=true;return {};
  });
  for(let i=0;i<3;i++) at('valve','set'+i,(f,past)=>{
    if(!past||!f.reading||!found(f,'message')) return null;
    f.setting=i;return {};
  });
  at('valve','fix',(f,past)=>{
    if(!past||!f.reading||!found(f,'message')) return null;
    if(f.setting!==2) return {message:t('Water still spills over the locker.','Вода досі заливає схованку.')};
    f.diverted=true;
    return {message:t('Water now bypasses the locker. Where will the coral grow?','Вода оминає схованку. Де тепер виростуть корали?')};
  });
  at('locker','take',(f,past)=>!past&&f.diverted?take(f,'lens'):null);
  for(let i=0;i<3;i++) for(let n=0;n<10;n++) at('lock','dial'+i+'-'+n,f=>{
    f.dial=f.dial.slice(0,i)+n+f.dial.slice(i+1);
    return {};
  });
  at('lock','open',f=>{
    if(f.dial!==f.chart.code)return {message:t('The latch stays shut.','Засув не піддається.')};
    return take(f,'chart');
  });
  at('scope','mount',(f,past)=>{
    if(past||f.mounted||!f.bag.includes('viewer')) return null;
    f.mounted=true;f.bag=f.bag.filter(id=>id!=='viewer');return {};
  });
  for(let i=0;i<100;i++) at('scope','step'+i,(f,past)=>{
    if(past||!f.mounted||f.traced)return null;
    const route=f.chart.route,prev=f.trail.indexOf(i);
    if(prev>=0) f.trail.length=prev+1;
    else if(i===route[f.trail.length]) f.trail.push(i);
    else return {message:t('Off the charted course. Count each step from the last turn.','Ви відхилилися від маршруту. Рахуйте кроки від останнього повороту.')};
    if(f.trail.length===route.length){f.traced=true;return {clues:['echo']};}
    return {};
  });
  for(let i=0;i<3;i++) at('node'+i,'arm',(f,past,has)=>{
    if(!past||!canArm(f,has)||f.wired||f.aligned[i]) return null;
    const {receiverOrder:sequence,receivers}=f.chart;
    const next=f.program+receivers[i];
    if(!sequence.startsWith(next)){
      f.program='';f.aligned=[false,false,false];
      return {message:t('Signal lost. The receivers have reset. Check the route in the journal.','Сигнал утрачено. Приймачі скинуто. Звірте маршрут із журналом.')};
    }
    f.program=next;f.aligned[i]=true;f.wired=next===sequence;
    return {message:f.wired?t('Recording started. The gallery will keep the survey.','Запис розпочато. Галерея збереже дані.'):t('Signal held','Сигнал утримано')};
  });
  at('tape','recover',(f,past,has)=>{
    if(past||!canRecover(f,has)) return null;
    f.tape=true;return {clues:['map'],message:t('Chamber map saved. The model needs all nine observations and a fresh current reading.','Карту камер збережено. Моделі потрібні всі дев’ять зачіпок та оновлені дані про течію.')};
  });
  function complete(key,v){
    const f=v.inventory;
    if(key==='photo')return found(f,photoId(v.period==='past'));
    if(key.startsWith('node')) return f.wired;
    if(key==='valve') return f.diverted;
    if(key==='scope') return f.traced;
    if(key==='tape') return f.tape;
    return found(f,({locker:'lens',lock:'chart'})[key]||key);
  }
  level.modelReady=(f,has)=>!f.finished&&f.fastObserved&&level.resolution.unlock.requiredClues.every(has);
  // One predicate controls hit-testing, keyboard navigation and pulse eligibility.
  level.available=(o,v,has)=>{
    if(o.destination)return true;
    const f=v.inventory,k=o.id,past=v.period==='past';
    if(k==='current')return f.diverted?!f.fastObserved:!has('flow');
    if(k==='monitor')return !past&&has('note')&&!has('passive');
    if(k==='model')return level.modelReady(f,has);
    if(!keys.includes(k))return !has(k);
    if(complete(k,v))return false;
    if(k==='valve')return past&&found(f,'message');
    if(k==='locker')return !past&&f.diverted;
    if(k==='scope')return !past&&found(f,'viewer');
    if(k.startsWith('node'))return past&&canArm(f,has);
    if(k==='tape')return !past&&canRecover(f,has);
    return true;
  };
  for(const o of level.objects)if(!o.destination){
    o.pendingClue=(v,has)=>level.available(o,v,has);
    o.settled=(v,has)=>!level.available(o,v,has);
  }
  level.inventory={canCombine,canArm,canRecover,keys,names,art,items,take,found,photoId,
    title:t('Inventory','Рюкзак'),
    icon:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M9 5V3h6v2M5 21V10a7 6 0 0 1 14 0v11ZM8 21v-7h8v7M8 16h8M9 10h6"/></svg>'};
})();
