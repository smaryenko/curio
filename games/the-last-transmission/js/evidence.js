(function () {
  const level = LM.levels['the-last-transmission'];
  const {actions, clues, closeups} = level;
  const pair = (en,uk)=>({en,uk});
  // Preview saves used object IDs as evidence. Keep the actual log and remove
  // inspection-only cards. Previously opened instruments get a fresh marker.
  level.migrate = (_, ids) => {
    for(let i=ids.length-1;i>=0;i--) if(!Object.hasOwn(clues,ids[i]) || ids.indexOf(ids[i])!==i) ids.splice(i,1);
  };
  function instrument(key, id, en, uk) {
    const panel=closeups[key];
    panel.content=()=>({});
    panel.imageClass=()=> 'instrument';
    panel.evidence=id;
    clues[id]={title:panel.title, image:panel.image, text:pair(en,uk), modality:'interactive'};
  }
  instrument('02-scope','pattern',
    'The same groups of peaks repeat after each long pause.',
    'Після кожної довгої паузи повторюються ті самі групи піків.');
  instrument('03-board','feedback',
    'The recorder feeds back into the amplifier. The transmitter can send the crew’s own voices back out.',
    'Сигнал із магнітофона повертається до підсилювача. Передавач може повторно передавати голоси екіпажу.');
  instrument('04-reader','source',
    'The pulse train was already arriving before our first broadcast. Only the later strip carries voices. The carrier is 4 kHz above the beacon.',
    'Імпульси надходили ще до першої передачі станції. Голоси є лише на пізнішій стрічці. Частота на 4 кГц вища за маяк.');
  instrument('05-window','key',
    'Receiver → auxiliary relay → monitor. Bypass the amplifier and disconnect the recorder. 1 ○ circle, 2 △ triangle, 3 □ square, 4 ◇ diamond.',
    'Приймач → допоміжне реле → монітор. Оминіть підсилювач і від’єднайте магнітофон. 1 ○ коло, 2 △ трикутник, 3 □ квадрат, 4 ◇ ромб.');
  instrument('06-deck','archive',
    'Arthur wanted the array shut down. Miriam deliberately left the signal on a separate low-power relay.',
    'Артур вимагав вимкнути антенну систему. Міріам навмисно залишила сигнал на окремому малопотужному реле.');
  const required=Object.keys(clues);
  closeups.log.clues=['log'];
  clues.log.text=pair('All four left. Only the main bus was disconnected. The reference beacon ran at 120 kHz.',
    'Усі четверо відлетіли. Відключено лише основну шину. Частота маяка — 120 кГц.');
  closeups['05-window'].imageClass=()=> 'instrument observation-window';
  const relay=closeups['07-relay'];
  relay.imageClass=()=> 'instrument';
  relay.content=()=>({});
  level.ready=has=>required.every(has);
  level.objects.find(o=>o.id==='07-relay').seenVariant=(_,has)=>level.ready(has)?'ready':'sealed';
  level.resolution={
    inWorld:true, unlock:{requiredClues:required,requiredActions:['restore-relay']},
    correctCause:'preserved',acceptableEvidenceSets:[required],causes:[],
    explanation:pair('Miriam kept the external signal alive on auxiliary power. The crew’s voices came from feedback. The original source is still unknown.',
      'Міріам зберегла зовнішній сигнал на резервному живленні. Голоси екіпажу виникли через зворотний зв’язок. Джерело сигналу досі невідоме.')
  };
  level.objective=(s,_,has)=>s.facts.done?pair('Transmission recovered','Передачу відновлено'):
    level.ready(has)?pair('The relay console has power.','Пульт реле отримав живлення.'):level.prompt;
  level.hints=[
    pair('Compare Hart’s shutdown time with the remote report. Which power source did Shaw actually disconnect?',
      'Порівняйте час вимкнення в журналі Гарт зі звітом. Яке живлення відключив Шоу?'),
    pair('The track numbers match the groups of peaks on the oscilloscope.',
      'Номери доріжок відповідають кількості піків у групах на осцилографі.'),
    pair('The service bench simulates the old array. Change one switch at a time. Can a voice survive without the receiver?',
      'Стенд імітує стару систему. Змінюйте один перемикач за раз. Чи залишиться голос без приймача?'),
    pair('Match the paper timing marks. A difference filter cancels anything present on both strips.',
      'Сумістіть часові мітки. Фільтр різниці прибирає все спільне для обох стрічок.'),
    pair('Add the strip offset in kHz to the beacon frequency. Excess gain flattens peaks.',
      'Додайте зсув у кГц на стрічці до частоти маяка. Надмірне підсилення зрізає піки.'),
    pair('On the glass, match the broken registration marks. Count peaks after the long gap and translate each count using the etching.',
      'Сумістіть розірвані мітки на склі. Порахуйте піки після довгої паузи й перекладіть числа за позначками.')
  ];
  level.pulses=[3,1,4,2];
  // Fixed trigger after the long gap. Both screens use the same sweep.
  level.waveform=Array.from({length:151},(_,x)=>{
    const local=x%37-8, count=level.pulses[Math.floor(x/37)] || 0;
    return local>=0 && local<count*6 ? Math.sin(local*Math.PI/3) : 0;
  });
  // Stable speaker indices preserve existing saved reels and audio associations.
  level.trackNumbers=[3,4,2,1]; // Bell, Cole, Shaw, Hart
  level.inSync=f=>level.pulses.every((n,k)=>level.trackNumbers[f.order[k]]===n);
  level.output=f=>({pulse:f.tx&&f.rx, voice:f.tx&&f.tape&&f.amp, strong:f.tx&&f.amp});
  level.tuning=f=>({error:Math.abs(f.frequency-124), clipped:f.gain>3, faint:f.gain<3});
  level.aligned=f=>f.light&&f.angle===2&&f.slide===3;
  const award=(id,ok)=>ok?{clues:[id]}:{miss:true};
  for(const field of ['rx','amp','tx','tape','light','aux','monitor','isolated'])
    actions[field]=({facts:f})=>{f[field]=!f[field];return {};};
  level.ranges={frequency:[116,130],gain:[1,6],offset:[-4,4],filter:[0,2],angle:[0,4],slide:[0,5]};
  for(const [field,[min,max]] of Object.entries(level.ranges))
    for(let i=min;i<=max;i++) actions[field+i]=({facts:f})=>{f[field]=i;return {};};
  actions.diagnose=({facts:f})=>{
    const out=level.output(f);
    const sample=out.voice&&!out.pulse?1:out.pulse&&out.strong&&!out.voice?2:0;
    f.samples|=sample;
    return {sample,clues:f.samples===3?['feedback']:[]};
  };
  actions.develop=({facts:f})=>award('key',level.aligned(f));
  actions.compare=({facts:f})=>award('source',f.offset===0&&f.filter===2);
  actions.capture=({facts:f})=>{
    const t=level.tuning(f);
    return award('pattern',!t.error&&!t.clipped&&!t.faint);
  };
  for(let i=0;i<4;i++){
    actions['read'+i]=({facts:f})=>{f.read|=1<<i;return {};};
    actions['splice'+i]=({facts:f})=>{
      if(!f.order.includes(i)) f.order.push(i);
      if(f.order.length<level.pulses.length) return {};
      return award('archive',level.inSync(f));
    };
    actions['wheel'+i]=({facts:f})=>{f.wheels[i]=(f.wheels[i]+1)%4;return {};};
  }
  actions.undo=({facts:f})=>{f.order.pop();return {};};
  actions.restore=({facts:f},_,{hasClue})=>{
    if(!level.ready(hasClue)||!f.aux||!f.monitor||!f.isolated) return {routeFault:true};
    if(!level.pulses.every((n,i)=>f.wheels[i]===n-1)) return {codeFault:true};
    f.done=true;
    return {record:'restore-relay',resolution:'preserved'};
  };
})();
