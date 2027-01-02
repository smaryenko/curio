(function () {
  const id = 'the-last-transmission';
  const objects = [], clues = {}, closeups = {};
  function site(key, en, uk, box, english, ukrainian) {
    const [x,y,r,b] = box, name = {en,uk}, body = {en:english,uk:ukrainian};
    const image = 'assets/' + key + '-v3.png';
    objects.push({id:key, name, periods:['present'], dot:key==='05-window'?[535,220]:[(x+r)/2,(y+b)/2],
      shape:[[x,y],[r,y],[r,b],[x,b]]});
    closeups[key] = {title:name, image, alt:name, content:()=>({body})};
    if (key === 'log') {
      clues.log = {title:name, text:body, image, modality:'text'};

    }
  }
  site('05-window','Observation window','Ілюмінатор',[265,156,604,375],
    'A lamp on a jointed arm points at the glass. Fine scratches run along its lower edge.',
    'Лампу на шарнірі спрямовано на скло. Уздовж нижнього краю тягнуться тонкі подряпини.');
  site('04-reader','Comparison reader','Прилад порівняння',[176,407,422,660],
    'Two paper feeds share a single drive. Both recordings would advance at exactly the same rate.',
    'Дві паперові стрічки рухаються завдяки одному приводу. Обидва записи йшли б з однаковою швидкістю.');
  site('log','Flight log','Бортовий журнал',[569,393,841,525],
    'Hart · 21:00. Reference beacon 120 kHz. After Bell reported hearing himself, I ordered evacuation. Shaw cut main power at 21:12. All four aboard at 21:16. The beacon went silent. · Tracking post, 21:20. Pulses still arriving from ECHO-4.',
    'Гарт · 21:00. Маяк 120 кГц. Белл почув власний голос, і я наказала евакуюватися. Шоу вимкнув основне живлення о 21:12. О 21:16 усі четверо на борту. Маяк замовк. · Пост спостереження, 21:20. Імпульси з «ЕХО-4» досі надходять.');
  site('02-scope','Oscilloscope','Осцилограф',[835,144,995,386],
    'A faint pulse crosses the screen, pauses, then starts again.',
    'Слабкий імпульс пробігає екраном і після паузи з’являється знову.');
  site('06-deck','Tape recorder','Магнітофон',[996,180,1188,421],
    'The tape is still threaded. Someone stopped it partway through the reel.',
    'Стрічка досі заправлена. Хтось зупинив її посеред запису.');
  site('07-relay','Relay console','Пульт реле',[1190,220,1378,463],
    'A separate pair of copper leads runs down to the service hatch.',
    'Окрема пара мідних дротів спускається до технічного люка.');
  site('03-board','Service hatch','Технічний люк',[975,491,1291,754],
    'The hatch was left open. One cable bypasses the amplifier rack.',
    'Люк залишили відкритим. Один кабель оминає стійку підсилювача.');
  closeups.log.imageClass = () => 'flight-log';
  LM.levels = LM.levels || {};
  LM.levels[id] = {
    id, objects, clues, closeups, cardBack:'assets/card-back.jpg',
    title:{en:'The Last Transmission',uk:'Остання передача'},
    prompt:{en:'Why is ECHO-4 still transmitting?',uk:'Чому «ЕХО-4» досі веде передачу?'},
    story:{en:'Years ago, Arthur Bell heard his own voice coming back from space. The crew of ECHO-4 cut the power and evacuated. Tonight a tracking post picked up a repeating signal from the empty station. What did Bell hear, and why is the station still transmitting?',
      uk:'Багато років тому Артур Белл почув, як із космосу до нього повернувся власний голос. Екіпаж «ЕХО-4» вимкнув живлення й покинув станцію. Сьогодні вночі пост спостереження вловив із порожньої станції сигнал, що раз у раз повторюється. Що почув Белл і чому станція досі веде передачу?'},
    periods:[{id:'present',label:{en:'ECHO-4',uk:'ЕХО-4'}}], startPeriod:'present',
    initialFacts:{light:false, carrierSaved:false, offset:3, frequency:120, gain:5, filter:0, angle:0, slide:0, order:[], samples:0, read:0, rx:true, amp:true, tape:true, tx:true, aux:false, monitor:false, isolated:false, wheels:[0,0,0,0], done:false}, actions:{}, derive:period=>({period,plate:'station'}),
    plates:{nebula:'assets/nebula.webp?v=2',station:'assets/station-v3.png',albedo:LM.lunarcolor,height:LM.lunarheight},
    view:{imageSize:[1536,1024],crop:[-70,-80,1676,1184],maxZoom:4,tune:{
      present:{brightness:10, contrast:10, shadows:5, highlights:10, fade:0,
        saturation:20, hue:0, temperature:5, tint:0, sepia:30, sharpness:10}
    }},
    debugEffects:[['stars','Starlight'],['drift','Orbital drift'],['signal','Scope trace']],
    inspect:key=>({closeup:key}),
    hints:[],
    resolution:{unlock:{requiredClues:Object.keys(clues),requiredActions:['restore-relay']}}
  };
})();
