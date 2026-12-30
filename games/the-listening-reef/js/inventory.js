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
  const base={bag:[],dial:'000',diverted:false,setting:-1,reading:false,
    courseKnown:false,mounted:false,trail:[90],traced:false,program:'---',wired:false,tape:false};
  Object.assign(level.initialFacts,base);
  const items=f=>f.bag;
  const canCombine=(f,id)=>recipes.some(([a,b])=>(id===a||id===b)&&items(f).includes(a)&&items(f).includes(b));
  const canRecover=(f,has)=>f.traced&&has('echo')&&has('plan')&&f.wired&&!f.tape;
  function setProgram(f,program){
    f.program=program;
    f.wired=program===f.chart.receiverOrder;
    f.aligned=Array.from(program,n=>n!=='-');
  }
  function found(f,id){
    if(f.mounted&&['lens','chart','viewer'].includes(id))return true;
    return f.bag.includes(id)||recipes.some(([a,b,c])=>(id===a||id===b)&&f.bag.includes(c));
  }
  const added=t('Added to inventory','Додано до рюкзака');
  function take(f,id){
    if(found(f,id))return null;
    f.bag.push(id);
    return {item:id};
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
    if(f.setting<0)return {message:t('Choose the shape named in the letter.','Виберіть фігуру, згадану в листі.')};
    if(f.setting!==f.chart.valve) return {message:t('Water still spills over the locker.','Вода досі заливає схованку.')};
    f.diverted=true;
    return {message:t('The flow bends away from the locker and into the channel beside the platform. Years from now, will the latch still be clear?','Потік оминає схованку й прямує в протоку біля платформи. Чи залишиться засув вільним від коралів через кілька років?')};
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
  act['reveal-course']=({facts:f})=>{
    if(f.courseKnown||!f.bag.includes('viewer'))return null;
    f.courseKnown=true;
    return {};
  };
  const adjacent=(a,b)=>Math.abs(a%10-b%10)+Math.abs(Math.floor(a/10)-Math.floor(b/10))===1;
  at('scope','mount',(f,past)=>{
    if(!f.courseKnown||f.mounted||!f.bag.includes('viewer')) return null;
    f.mounted=true;f.bag=f.bag.filter(id=>id!=='viewer');return {};
  });
  for(let i=0;i<100;i++) at('scope','step'+i,(f,past)=>{
    if(f.traced)return null;
    const route=f.chart.route,prev=f.trail.indexOf(i);
    if(prev>=0) f.trail.length=prev+1;
    else if(adjacent(f.trail.at(-1),i))f.trail.push(i);
    else return null;
    if(i===route.at(-1)){
      if(f.trail.length!==route.length||!route.every((n,j)=>n===f.trail[j])){
        return {message:t('Route mismatch. Tap a lit dot to backtrack or the start to retry.',
          'Маршрут не збігається. Натисніть освітлену точку, щоб повернутися, або початкову, щоб почати знову.')};
      }
      f.traced=true;
      return {clues:['echo']};
    }
    return {};
  });
  // The key changes per game. Keep the picker in a fixed order independent of the key.
  for(let i=0;i<3;i++) level.symbols.forEach((symbol,n)=>{
    at('node'+i,'set'+n,f=>{
      const digit=f.chart.symbols.indexOf(symbol);
      setProgram(f,f.program.slice(0,i)+digit+f.program.slice(i+1));
      if(f.wired)return {message:t('Survey recorded.','Дослідження записано.')};
      if(!f.program.includes('-'))return {message:t('No signal. Check the three settings.','Сигналу немає. Перевірте три налаштування.')};
      return {};
    });
  });
  at('tape','recover',(f,past,has)=>{
    if(past||!canRecover(f,has)) return null;
    f.tape=true;return {clues:['map'],message:level.clues.map.title};
  });
  level.modelReady=(f,has)=>!f.finished&&f.fastObserved&&level.resolution.unlock.requiredClues.every(has);
  // Observations clear on discovery. Reusable tools stay until their last puzzle.
  level.available=(o,v,has)=>{
    if(o.destination)return true;
    const f=v.inventory,k=o.id,past=v.period==='past';
    if(f.finished)return false;
    switch(k){
      case 'photo':return !found(f,photoId(past))&&!found(f,'chart');
      case 'lock':return !found(f,'chart');
      case 'letter':
      case 'draft':return !found(f,k)&&!f.diverted;
      case 'valve':return past&&!f.diverted&&found(f,'message');
      case 'locker':return !past&&f.diverted&&!found(f,'lens');
      case 'plan':return !has('plan')||!found(f,'chart')||!f.wired;
      case 'scope':return !f.traced||!f.wired;
      case 'node0':
      case 'node1':
      case 'node2':return !f.wired;
      case 'monitor':return !past&&has('note')&&!has('passive');
      case 'tape':return !past&&canRecover(f,has);
      case 'current':return !has('flow')||(f.diverted&&!f.fastObserved);
      case 'model':return level.modelReady(f,has);
      default:return !has(k);
    }
  };
  for(const o of level.objects)if(!o.destination){
    o.pendingClue=(v,has)=>level.available(o,v,has);
    o.settled=(v,has)=>!level.available(o,v,has);
  }
  // Entrances reflect the current period's actionable objects, independent of visits.
  for(const entrance of level.objects){
    if(entrance.scene!==level.startScene||!entrance.destination)continue;
    const inside=level.objects.filter(o=>o.scene===entrance.destination&&!o.destination);
    entrance.pendingClue=(v,has)=>inside.some(o=>o.periods.includes(v.period)&&o.pendingClue(v,has));
    entrance.settled=()=>true; // Suppress the default unvisited marker when the room is clear.
  }
  level.inventory={adjacent,added,canCombine,setProgram,canRecover,keys,names,art,items,take,found,photoId,
    title:t('Inventory','Рюкзак'),
    icon:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M9 5V3h6v2M5 21V10a7 6 0 0 1 14 0v11ZM8 21v-7h8v7M8 16h8M9 10h6"/></svg>'};
})();
