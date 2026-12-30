(function(){
  'use strict';
  const id='the-building-that-runs-itself', t=(en,uk)=>({en,uk});
  const scenes={},objects=[],plates={},clues={},actions={},closeups={};
  const overview=[0,0,1122,1402], room=[0,0,1448,1086];
  const art=name=>'assets/'+name+'.webp';
  const quarters=['power','water','repair','life'];
  const names={
    power:t('Energy','Енергія'),water:t('Water','Вода'),repair:t('Repair','Ремонт'),
    life:t('Life','Життя'),pendant:t('Mara’s pendant','Кулон Мари')
  };
  function spot(scene,id,name,x,y,w,h,extra={}){
    const o={scene,id,name,periods:['present'],dot:[x+w/2,y+h/2],
      shape:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],...extra};
    objects.push(o);
    return o;
  }
  scenes.building={name:t('The Hearth','Вогнище')};
  const phases=['building','building-partial','building-awake'];
  phases.forEach(key=>plates[key]=art(key));
  function addRoom(key,name,x,y,w,h){
    scenes[key]={name,parent:'building'};
    plates[key]=art(key);
    spot('building','visit-'+key,name,x,y,w,h,{destination:key,tracksRoom:true});
    spot(key,'back-'+key,t('All floors','Усі поверхи'),0,0,164,146,
      {destination:'building',settled:()=>true});
  }
  addRoom('greenhouse',t('Greenhouse','Оранжерея'),70,55,990,282);
  addRoom('control',t('Control room','Диспетчерська'),40,567,505,248);
  addRoom('core',t('Central core','Центральне ядро'),638,567,445,248);
  addRoom('entrance',t('Operations atrium','Технічний атріум'),40,829,505,255);
  addRoom('workshop',t('Workshop','Майстерня'),638,829,445,255);
  addRoom('utilities',t('Water plant','Водна станція'),32,1102,505,214);
  addRoom('energy',t('Energy station','Енергостанція'),638,1102,450,214);
  spot('building','home',t('Living quarters','Житловий поверх'),46,355,1030,192);
  spot('entrance','main',t('Four-part starter','Пусковий механізм'),530,672,392,224,
    {dot:[726,758],pendingClue:v=>v.stage<2});
  spot('entrance','order',t('Circuit register','Реєстр електрокіл'),242,406,202,170,
    {dot:[328,508],shape:[[242,406],[444,510],[444,552],[242,576]]});
  spot('entrance','plants',t('Root tank','Резервуар для коріння'),515,390,198,200);
  spot('entrance','model',t('Scale model','Макет'),723,417,200,234);
  spot('entrance','charter',t('Handover slip','Акт передачі'),218,596,118,92,{dot:[288,652]});
  // Place test inspections before the larger equipment targets for hit testing.
  const machineRooms=['greenhouse','workshop','utilities'];
  const machines=[t('Irrigation','Полив'),t('Robot arm','Рука робота'),t('Pump','Насос')];
  [[890,283],[717,348],[947,509]].forEach(([x,y],id)=>{
    const key='reading-'+id,title=machines[id];
    spot(machineRooms[id],key,title,x-75,y-49,150,98,{
      highContrastMarker:true,
      when:v=>v.f.testing&&!v.stage,
      settled:v=>v.f.found.includes('power'),
      seenVariant:v=>'adjustment-'+v.f.adjustments[v.f.plan.circuits.indexOf(id)]
    });
    closeups[key]={title,mount:(_body,_facts,dispatch)=>dispatch('measure'+id),content:s=>{
      const value=level.reading(s.facts,id);
      return {body:t('Current reading · '+value+' / 9','Поточний показник · '+value+' / 9')};
    }};
  });
  spot('greenhouse','supply',t('Irrigation manifold','Розподільник води'),737,335,252,159);
  spot('workshop','marks',t('Service manual','Сервісна інструкція'),1060,380,184,130,{dot:[1152,444]});
  spot('utilities','drive',t('Trolley drive','Привід візка'),152,650,365,192);
  spot('energy','sizes',t('Gearbox','Редуктор'),955,244,326,231);
  spot('control','calendar',t('Greenhouse photograph','Світлина оранжереї'),1136,300,146,209);
  spot('control','photo',t('Staff photograph','Фото команди'),889,510,246,182,
    {pendingClue:v=>!v.f.found.includes('pendant'),settled:v=>v.f.found.includes('pendant')});
  spot('control','monitor',t('Dispatch desk','Пульт керування'),249,250,806,205);
  spot('core','alignment',t('Relay diagram','Схема реле'),181,622,302,186,
    {dot:[326,704],shape:[[181,654],[365,622],[483,762],[290,808]]});
  spot('core','cylinder',t('Scheduler','Планувальник'),485,120,495,588);
  function lock(scene,key,name,...rect){
    const unsolved=v=>!v.f.found.includes(key);
    spot(scene,key,name,...rect,{when:unsolved,pendingClue:unsolved});
  }
  lock('energy','power',t('Test circuits','Тестові кола'),120,490,267,374);
  lock('utilities','water',t('Pressure lock','Гідрозамок'),940,489,402,275);
  lock('workshop','repair',t('Machinist’s drawer','Шухляда механіка'),807,646,466,286);
  lock('greenhouse','life',t('Seed cabinet','Шафа насіння'),719,670,484,252);
  const title=t('The Building That Runs Itself','Будинок, що працює сам');
  const prompt=t('Who is keeping the Hearth ready?','Хто підтримує «Вогнище» в готовності?');
  const explanation=t('Nobody stayed behind. When the Hearth lost its funding, Mara left the local controllers tending the crops and beds. The four departments could restart their machines, but only her pendant could reconnect the scheduler. Now a harvest becomes a delivery, and a delivery becomes a meal. The house has been preparing for anyone who needs shelter.',
    'Тут ніхто не залишився. Коли «Вогнище» втратило фінансування, Мара доручила місцевим контролерам доглядати рослини й готувати кімнати. Чотири відділи могли запустити машини, але лише кулон Мари під’єднував планувальник. Тепер візок везе врожай на кухню, а на столі з’являється обід. Будинок готувався прийняти кожного, кому потрібен прихисток.');
  const epilogue=t('Mara Venn · “Keep the place ready. If they come back, let them find a home.”',
    'Мара Венн · «Тримайте все напоготові. Якщо вони повернуться, нехай знайдуть тут дім».');
  LM.levels=LM.levels||{};
  const level=LM.levels[id]={id,title,prompt,t,art,machines,machineRooms,quarters,phases,scenes,objects,plates,clues,actions,closeups,
    story:t('The Hearth once sheltered an entire research team. Years after the last residents left, you find fresh greens on the roof and clean sheets upstairs. Yet the delivery trolley stands empty. In the atrium, four brass pieces are missing from the starter. Who has been looking after this place?',
      'Колись у «Вогнищі» жила ціла команда науковців. Минуло багато років після їхнього від’їзду, а на даху росте свіжа зелень і нагорі чиста постіль. Та візок для доставки порожній. У пусковому механізмі атріуму бракує чотирьох латунних деталей. Хто доглядав за будинком?'),
    startScene:'building',startPeriod:'present',periods:[{id:'present',label:t('Present','Сьогодні')}],
    view:{imageSize:overview.slice(2),crop:overview,maxZoom:5,tune:{present:{tilt:-100}}},
    derive:(period,f,s)=>({period,scene:s.scene,f,stage:f.stage,
      crop:s.scene==='building'?overview:room,plate:s.scene==='building'?phases[f.stage]:s.scene}),
    objective(s,v){
      if(v.scene!=='building')return scenes[v.scene].name;
      if(v.stage===1)return t('The machines run. Why is the trolley empty?','Машини працюють. Чому візок порожній?');
      return v.stage===2?t('Welcome home','Ласкаво просимо додому'):prompt;
    },
    inspect:(key,s)=>({closeup:key,title:closeups[key]?.title}),
    cardBack:'assets/cards/back.jpg',hints:[],
    inventory:{names,items:f=>f.bag,title:t('Backpack','Рюкзак'),added:t('Added to backpack','Додано до рюкзака'),
      icon:'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M9 5V3h6v2M5 21V10a7 6 0 0 1 14 0v11ZM8 21v-7h8v7M8 16h8M9 10h6"/></svg>'},
    resolution:{inWorld:true,unlock:{requiredClues:['engraving'],requiredActions:['restore']},
      correctCause:'shelter',acceptableEvidenceSets:[['engraving']],causes:[],explanation,epilogue}
  };
})();
