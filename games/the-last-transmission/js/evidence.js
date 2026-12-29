(function () {
  const level = LM.levels['the-last-transmission'];
  const {actions, clues, closeups} = level;
  const pair = (en,uk)=>({en,uk});
  // Preview saves used object IDs as evidence. Keep the actual log and remove
  // inspection-only cards. Previously opened instruments get a fresh marker.
  level.migrate = (f, ids) => {
    f.carrierSaved=!!f.carrierSaved||ids.includes('source');
    for(let i=ids.length-1;i>=0;i--) if(!Object.hasOwn(clues,ids[i]) || ids.indexOf(ids[i])!==i) ids.splice(i,1);
  };
  function instrument(key, id, en, uk) {
    const panel=closeups[key];
    panel.content=()=>({});
    panel.imageClass=()=> 'instrument';
    panel.evidence=id;
    clues[id]={title:panel.title, image:panel.image, text:pair(en,uk), modality:'interactive'};
  }
  level.pulses=[3,1,4,2];
  const cycle=level.pulses.join(' → ');
  instrument('02-scope','pattern',
    'After the long pause, the peaks form four groups. Every cycle repeats the same counts · '+cycle,
    'Після довгої паузи піки збираються в чотири групи. У кожному циклі їхня кількість однакова · '+cycle);
  instrument('03-board','feedback',
    'Even with the receiver off, Bell’s voice came through. The tape fed his words back into the amplifier. Disconnecting the tape left the pulse intact.',
    'Навіть із вимкненим приймачем голос Белла залишився. Магнітофон повертав його слова до підсилювача. Коли від’єднали магнітофон, імпульси не зникли.');
  instrument('04-reader','source',
    'The same pulses were arriving before ECHO-4 began transmitting. The voices appear only later. The incoming frequency is 4 kHz above the beacon frequency.',
    'Ті самі імпульси надходили ще до першої передачі «ЕХО-4». Голоси з’явилися пізніше. Частота вхідного сигналу на 4 кГц вища за частоту маяка.');
  instrument('05-window','key',
    'Cole’s engraving · RX — AUX — MON. Below it, four marks in a single row. 1 ○ circle, 2 △ triangle, 3 □ square, 4 ◇ diamond.',
    'Гравіювання Коул · RX — AUX — MON. Під ним чотири позначки в ряд. 1 ○ коло, 2 △ трикутник, 3 □ квадрат, 4 ◇ ромб.');
  instrument('06-deck','archive',
    'Hart ordered the main bus shut down. At Miriam’s request, Shaw left the spare battery connected to the relay. Why save that one circuit?',
    'Гарт наказала вимкнути основну шину. На прохання Міріам Шоу залишив резервну батарею під’єднаною до реле. Чому саме це коло?');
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
    explanation:pair('The pulses reached ECHO-4 before its first broadcast. Bell heard his own voice because the recorder fed it back through the amplifier. When Shaw cut main power, the beacon fell silent. He left the relay on its own battery at Miriam’s request. It has been passing the original pattern on ever since. Its source is still unknown.',
      'Імпульси надходили на «ЕХО-4» ще до першої передачі станції. Белл почув себе, бо магнітофон повертав його голос до підсилювача. Коли Шоу вимкнув основне живлення, маяк замовк. На прохання Міріам він залишив реле на окремій батареї. Відтоді воно передає далі початкову послідовність імпульсів. Її джерело досі невідоме.')
  };
  level.objective=(s,_,has)=>s.facts.done?pair('Transmission recovered','Передачу відновлено'):
    level.ready(has)?pair('The monitoring channel can now be restored.','Тепер можна відновити канал прослуховування.'):level.prompt;
  level.glyphs=['○','△','□','◇'];
  const address=level.pulses.map(n=>level.glyphs[n-1]).join(' → ');
  level.contextHints=({facts:f},has)=>{
    if(f.done)return [level.resolution.explanation];
    if(!has('log'))return [
      pair('Did every circuit go dark when the crew left?','Чи всі прилади вимкнулися після відльоту екіпажу?'),
      pair('Compare the last two entries in the orange flight log. Note the beacon frequency.','Зіставте останні записи в помаранчевому журналі. Зверніть увагу на частоту маяка.')];
    if(!has('source'))return [
      pair('Compare the paper strips before and after the first broadcast. Line up the notches.','Зіставте стрічки до і після першої передачі. Сумістіть риски.'),
      f.carrierSaved?pair('Set the offset to zero. Save the Difference to isolate what appeared later.','Встановіть зсув на нуль. Збережіть «Різницю», щоб виділити те, що з’явилося пізніше.'):
        pair('Set the offset to zero. Save the Common frequency first.','Встановіть зсув на нуль. Виберіть «Спільне» й збережіть частоту.')];
    if(!has('pattern'))return [
      pair('The reader gives an offset from the beacon in the flight log.','Прилад порівняння показує зсув відносно частоти маяка з журналу.'),
      pair('Tune to 120 + 4 kHz, set gain to 3 and freeze the cycle.','Виставте 120 + 4 кГц і підсилення 3. Запишіть цикл.')];
    if(!has('archive'))return [
      pair('Cole used a repeating key for the reel. Look at the saved cycle.','Коул вибрала для стрічки ключ, що повторюється. Погляньте на записаний цикл.'),
      pair('Splice the track numbers in this order · '+cycle,'Склейте доріжки в такому порядку · '+cycle)];
    if(!has('feedback'))return [
      pair('Can Bell’s voice survive without the receiver? Can the pulses survive without the tape?','Чи залишиться голос Белла без приймача? А імпульси без магнітофона?'),
      f.samples&1?pair('Keep RX, AMP and TX on. Switch REC off and store the pulse.','Увімкніть RX, AMP і TX. Вимкніть REC і збережіть імпульс.'):
        pair('Keep REC, AMP and TX on. Switch RX off and store the voice.','Увімкніть REC, AMP і TX. Вимкніть RX і збережіть голос.')];
    if(!has('key'))return [
      pair('Look for scratches where the lamp points.','Пошукайте подряпини там, куди спрямовано лампу.'),
      pair('Light the window. Set tilt to 2 and height to 3, then copy the engraving.','Освітіть скло. Виставте нахил 2 і висоту 3. Зніміть відбиток.')];
    if(!f.aux||!f.monitor||!f.isolated)return [
      pair('Follow the engraving. Which circuit could bring Bell’s voice back?','Звіртеся з гравіюванням. Яке коло могло б знову повернути голос Белла?'),
      pair('Use auxiliary power, direct monitoring and an isolated tape.','Виберіть допоміжне реле, прямий монітор і від’єднайте стрічку.')];
    return [pair('The engraving gives each peak count a shape. Start after the long pause.','На склі кожній кількості піків відповідає фігура. Почніть після довгої паузи.'),
      pair('Channel address · '+address,'Адреса каналу · '+address)];
  };
  // Equal short gaps between groups leave one unambiguous long pause per cycle.
  level.waveform=Array(151).fill(0);
  let sampleStart=15;
  for(const count of level.pulses){
    for(let i=0;i<count*6;i++)level.waveform[sampleStart+i]=Math.sin(i*Math.PI/3);
    sampleStart+=count*6+12;
  }
  // Stable speaker indices preserve existing saved reels.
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
  actions.compare=({facts:f})=>{
    if(f.offset!==0)return {miss:'offset'};
    if(f.filter===1){f.carrierSaved=true;return {carrier:true};}
    if(!f.carrierSaved)return {miss:'common'};
    if(f.filter!==2)return {miss:'difference'};
    return award('source',true);
  };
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
