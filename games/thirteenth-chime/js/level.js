(function () {
  'use strict';
  const t = (en, uk) => ({ en, uk });
  const image = id => 'assets/' + id + '.jpg';
  const card = id => image('cards/' + id);
  const log = 'maintenance-log', plan = 'engineer-blueprint', note = 'accumulator-note';
  const drop = 'midnight-pressure-drop', lit = 'present-lit-lamps', cam = 'thirteenth-tooth';
  const steam = 'vent-steam-release', config = 'regulator-configuration', rise = 'post-change-gauge';
  const cause = 'midnight-ventilation-power-diversion';
  const clues = {};
  function clue(id, modality, title, summary, text, document) {
    clues[id] = { modality, title, summary, text, document, image: card(id) };
  }
  clue(log, 'text', t('Night log','Нічний журнал'), t('Midnight, every night','Щоночі опівночі'),
    t('The auxiliary bell and a scheduled ventilation cycle appear together in every midnight entry.',
      'У кожному записі за північ згадано додатковий дзвін і планове провітрювання.'), log);
  clue(plan, 'text', t('Voss’s blueprint','Креслення Фосса'), t('One main, two branches','Одна магістраль, дві гілки'),
    t('One steam main powers both the lighting generator and the ventilation turbine. A dashed line links the tank to the turbine.',
      'Одна парова магістраль живить генератор освітлення й вентиляційну турбіну. Пунктир з’єднує бак із турбіною.'), plan);
  clue(note, 'text', t('A pencilled note','Записка олівцем'), t('An unfinished job','Незавершена робота'),
    t('Voss wanted the warning to survive. He finished a steam tank just before the workshop closed.',
      'Фосс хотів зберегти попереджувальний дзвін. Перед закриттям майстерні він устиг виготовити бак для пари.'), note);
  clue(drop, 'environmental', t('The low mark','Низька позначка'), t('A fall at midnight','Падіння опівночі'),
    t('The red telltale on the street main records a sharp loss of pressure at midnight.',
      'Червона контрольна стрілка зафіксувала різке падіння тиску у вуличній мережі опівночі.'));
  clue(lit, 'environmental', t('Steady lights','Рівне світло'), t('Thirteen, still bright','Тринадцять, а світло є'),
    t('With the steam tank connected, the bell rang and steam rose, yet the lamps stayed lit.',
      'Після під’єднання бака пролунав дзвін і пішла пара, а ліхтарі не згасли.'));
  clue(cam, 'visual', t('A thirteenth tooth','Тринадцятий зубець'), t('A second hammer','Другий молоточок'),
    t('A dark cam bolted onto the wheel lifts an extra hammer just after the twelfth strike.',
      'Темний кулачок на колесі піднімає додатковий молоточок після дванадцятого удару.'));
  clue(steam, 'environmental', t('Steam at the grate','Пара над решіткою'), t('A sudden plume','Раптова хмара'),
    t('Warm steam pours out of the street vent just after the extra strike.',
      'Відразу після додаткового удару з решітки на площі виходить тепла пара.'));
  clue(config, 'interactive', t('The selector','Перемикач'), t('Two positions','Два положення'),
    t('In the Past the regulator could feed the turbine from the common main or the steam tank.',
      'У минулому регулятор дозволяв живити турбіну від магістралі або бака.'));
  clue(rise, 'environmental', t('Tank pressure','Тиск у баку'), t('The needle rises','Стрілка піднімається'),
    t('The tank gauge rises when the turbine runs on the steam tank.',
      'Коли турбіна працює від бака, стрілка на баку піднімається.'));

  const closeups = {};
  function document(id, style, lines) {
    closeups[id] = { title: clues[id].title, document: true, style, clues: [id], content: () => ({ lines }) };
  }
  document(log, 'ledger', [
    t('October · Night shift','Жовтень · Нічна зміна'),
    t('12 · 00:00   Auxiliary bell. Ventilation cycle engaged as scheduled. Ducts clear by 00:01. Cycle complete.',
      '12 · 00:00   Додатковий дзвін. Вентиляцію запущено за графіком. О 00:01 канали чисті. Цикл завершено.'),
    t('13 · 00:00   Auxiliary bell. Ventilation engaged. Pressure low on the common line. Cycle complete.',
      '13 · 00:00   Додатковий дзвін. Вентиляцію запущено. Низький тиск у магістралі. Цикл завершено.'),
    t('14 · 00:00   Auxiliary bell. Ventilation engaged. Pressure low on the common line. Cycle complete. Tank still disconnected.',
      '14 · 00:00   Додатковий дзвін. Вентиляцію запущено. Низький тиск у магістралі. Цикл завершено. Бак досі не під’єднано.'),
    t('15 · Workshop closing at month end. Leave the clock cam in place. The bell must still sound.',
      '15 · Наприкінці місяця майстерню закривають. Не знімати кулачок годинника. Дзвін має лунати й надалі.')
  ]);
  document(note, 'letter', [
    t('Another complaint about the darkness. They want me to remove the little hammer. But how will the night shift know to stand clear of the grates when the ducts are flushed?',
      'Знову скарга на темряву. Просять зняти малий молоточок. А як тоді нічна зміна знатиме, коли відійти від решіток перед продуванням каналів?'),
    t('The tank is finally ready. Tomorrow they lock the workshop for good. If only I had one more day.',
      'Бак нарешті готовий. Завтра майстерню зачинять назавжди. Якби ж мені ще один день…'),
    t('— E. Voss','— Е. Фосс')
  ]);
  document(plan, 'blueprint', [t('Industrial Quarter · Night Ventilation · E. Voss','Промисловий квартал · Нічна вентиляція · Е. Фосс'), clues[plan].text]);
  closeups[plan].diagram = { src: image('blueprint'), alt: clues[plan].text, labels: [
    [12,35,t('Steam generator','Паровий генератор')], [38.3,44,t('Common main','Спільна магістраль')],
    [85.8,20.4,t('Street lighting','Вуличне освітлення')], [44.3,80,t('Ventilation turbine','Турбіна вентиляції')],
    [88,50,t('Steam tank','Паровий бак')], [75.6,71.5,t('Proposed link','Проєкт з’єднання')]
  ] };
  // The tower and the underground lever drive the same cycle. Players can
  // watch the square without racing back upstairs before the strike.
  function clockActions(s) {
    return s.phase === 'idle' ? [{ id:'wind-clock', label:t('Run the clock to midnight','Перевести годинник на опівніч') }] : [];
  }
  closeups.clockwork = { instant:true, title: clues[cam].title, image: image('closeup-clockwork'), alt: clues[cam].text,
    clues: [cam], content: s => ({ body: clues[cam].text, actions:clockActions(s) }) };

  const objects = [];
  // Centers and half-extents in 1240 × 832 source pixels. Extra lamp polygons share one inspection.
  function object(scene, id, name, x, y, w, h, extra) {
    const shape = [[x-w,y-h],[x+w,y-h],[x+w,y+h],[x-w,y+h]];
    objects.push({ id, scene, name, periods: ['past','present'], dot: [x,y], shape, ...extra });
  }
  const square = (...args) => object('square', ...args);
  const chamber = (...args) => object('chamber', ...args);
  // Include the run number so repeat tests restore discovery markers.
  const timed = {
    watch:true,
    seenVariant: (v, has, s) => (v.routed ? 'tank' : 'main') + (s.phase === 'vent' ? '-vent-' + s.run : '')
  };
  square('clock-face', t('Tower clock','Баштовий годинник'), 655,245,65,112, { seenVariant:(v,has)=>has(cam)?'read':'' });
  square('blueprint-board', clues[plan].title, 555,394,53,36, { seenVariant:(v,has)=>has(plan)?'read':'' });
  square('workshop-desk', t('Workshop desk','Стіл у майстерні'), 514,470,85,43, { seenVariant:(v,has)=>Number(has(log))+Number(has(note)) });
  square('street-gauge', t('Street gauge','Вуличний манометр'), 862,510,52,79,{...timed,pendingClue:(v,has)=>v.blackoutSeen&&!has(drop)});
  square('street-vent', t('Street vent','Вентиляційна решітка'), 716,654,53,36,{
    ...timed, pendingClue:(v,has)=>v.active && !has(steam),
    place:v=>v.active ? {dot:[716,654],shape:[[667,534],[752,534],[775,682],[667,682]]} : null
  });
  square('hatch', t('↓ Control chamber','↓ Машинна зала'), 730,450,68,35, { destination: 'chamber' });
  const lamp = t('Street lamps','Вуличні ліхтарі');
  square('street-lamps',lamp,619,558,47,83,{ ...timed, areas: [
    [[225,310],[310,310],[310,548],[225,548]], [[916,320],[1002,320],[1002,552],[916,552]]
  ] });
  chamber('regulator', t('Supply regulator','Регулятор подачі'), 631,431,119,99, { seenVariant:v=>v.phase === 'idle' ? '' : 'busy' });
  chamber('test-lever', t('Test lever','Важіль перевірки'), 461,562,56,110);
  chamber('accumulator', t('Steam reservoir','Паровий бак'), 914,379,93,145,{...timed,pendingClue:(v,has)=>v.active && v.routed && !has(rise)});
  chamber('pipe-route', t('Supply pipe','Труба подачі'), 468,346,180,44);
  chamber('turbine', t('Ventilation turbine','Турбіна вентиляції'), 335,490,72,86);
  chamber('ladder', t('↑ Return to square','↑ На площу'), 780,142,91,102,{ destination:'square' });

  function lowPressure(s) {
    return s.phase === 'vent' && !s.facts.ventilationSupplyRerouted;
  }
  function derive(period, facts, s) {
    const routed = facts.ventilationSupplyRerouted;
    const active = s.phase === 'vent';
    return { period, routed, active, blackoutSeen:facts.blackoutSeen, run:s.run, scene:s.scene, phase:s.phase,
      pressureLow:lowPressure(s), lampsDark: active && !routed, supply:routed ? 'accumulator' : 'shared',
      plate:s.scene === 'square' ? 'square-' + period : 'chamber-' + period + (routed ? '-after' : '-before') };
  }
  function gauge(s) {
    return lowPressure(s)
      ? t('The black needle plunges as the lamps go out. The red pointer marks the low.','Коли гаснуть ліхтарі, чорна стрілка падає. Червона позначає мінімум.')
      : t('The black needle is high. A second, red pointer still records the midnight low.','Чорна стрілка високо. Друга, червона, досі показує опівнічний мінімум.');
  }
  closeups.gauge = { instant:true, clues:[drop], title:clues[drop].title, image:image('closeup-street-gauge'),
    imageClass:s => lowPressure(s) ? 'gauge low' : 'gauge', alt:clues[drop].text, content:s => ({ body:gauge(s) }) };
  // The red minimum pointer is meaningful only after an actual pressure drop.
  closeups.baseline={
    title:t('Street gauge','Вуличний манометр'),
    content:s=>({body:s.facts.blackoutSeen?gauge(s):t(
      'The needle is steady. This gauge measures the steam pressure that drives the street lighting generator. A red pointer remembers the lowest pressure.',
      'Стрілка нерухома. Манометр показує тиск пари, яка приводить у рух генератор вуличного освітлення. Червона стрілка запам’ятовує найнижчий тиск.')}),
    mount:(body,f,dispatch,has)=>{if(f.blackoutSeen&&!has(drop))dispatch('read-gauge');}
  };
  const informed = has => has(plan) || has(note);
  const common = t('Common supply','Спільна магістраль'), tank = t('Steam tank','Паровий бак');
  function inspect(id,s) {
    const v = s.view, past = s.period === 'past';
    const title = objects.find(o => o.id === id).name;
    const info = (body, clues=[], actions=[]) => ({ title, body, clues, actions });
    switch (id) {
      case 'clock-face': return { title, closeup:'clockwork',
        body:t('Two hammers hang above a single dial. One is much smaller.','Над циферблатом висять два молоточки. Один значно менший.') };
      case 'workshop-desk': return { title, clues:[log,note], documents:[log,note], body:past ? t('Fresh ink glistens on the last page.','На останній сторінці блищить свіже чорнило.') :
        t('A folded note lies inside the dusty shift book.','У запиленому журналі змін лежить складена записка.') };
      case 'blueprint-board': return { title, closeup:plan,
        body:t('A brass tack holds a drawing of the underground pipes.','Латунна кнопка тримає схему підземних труб.') };
      case 'street-gauge': return {title,closeup:s.facts.blackoutSeen?'gauge':'baseline'};
      case 'street-vent': return v.active ? info(clues[steam].text,[steam]) :
        info(t('Warm air leaks through the grate. What comes through at midnight?', 'Крізь решітку просочується тепле повітря. Що буде опівночі?'));
      case 'street-lamps':
        if (v.lampsDark) return info(t('All three lamps went dark together.','Усі три ліхтарі згасли водночас.'));
        if (!past && v.routed && s.observed) return info(clues[lit].text,[lit]);
        return info(t('All three lamps are burning. Watch them when the bell strikes thirteen.', 'Усі три ліхтарі світять. Простежте за ними під час тринадцятого удару.'));
      case 'regulator': {
        const pos = v.routed ? tank : common;
        if (!past) return info(t('The regulator has rusted in place at “'+pos.en+'”. It last moved when the workshop was still open.',
          'Регулятор заіржавів у положенні «'+pos.uk+'». Востаннє його повертали, коли майстерня ще працювала.'));
        if (!v.routed&&!s.facts.blackoutSeen) return info(t('Two steam supplies. Before changing the setting, I need to see what the original circuit does at midnight.',
          'Два джерела пари. Перш ніж щось змінювати, варто побачити, як працює початкова схема опівночі.'),[config]);
        if (!informed(s.hasClue)) return info(t('COMMON SUPPLY or STEAM TANK. Check the workshop records before changing the feed.',
          'МАГІСТРАЛЬ чи ПАРОВИЙ БАК. Перед перемиканням перегляньте документи майстерні.'),[config]);
        if (s.phase !== 'idle') return info(t('The safety catch releases when the cycle ends.','Запобіжник відпустить після завершення циклу.'),[config]);
        return info(t('Current position: '+pos.en,'Поточне положення — '+pos.uk),[config],[
          v.routed ? {id:'restore',label:t('Set to common supply','Перемкнути на магістраль')} :
            {id:'reroute',label:t('Set to steam tank','Перемкнути на бак')}]);
      }
      case 'test-lever': return s.phase === 'idle' ? info(t('Replay midnight. You can climb back to the square while the cycle runs.',
        'Повторіть північ. Поки триває цикл, можна піднятися на площу.'),[],[{id:'test',label:t('Pull the lever','Потягнути важіль')}]) :
        info(t('Cycle running. The lever resets in a few seconds.','Цикл триває. За кілька секунд важіль повернеться.'));
      case 'accumulator': return v.routed && v.active ? info(clues[rise].text,[rise]) :
        info(v.routed ? t('The tank is connected. Try the lever.','Бак під’єднано. Спробуйте важіль.') : t('This copper tank stores steam under pressure. A capped pipe runs from it toward the turbine.','У цьому мідному баку можна зберігати пару під тиском. Від нього до турбіни тягнеться труба із заглушкою.'));
      case 'pipe-route': return info(v.routed ? t('The line runs from the tank to the turbine.','Лінія йде від бака до турбіни.') :
        t('The turbine draws from the pipe leading up to the square.','Турбіна живиться від труби, що веде на площу.'));
      case 'turbine': return info(v.active ? t('The impeller is spinning. Hot air rushes up the duct.','Крильчатка обертається. Гаряче повітря прямує вгору.') :
        t('The blades are still. A shaft runs up to the clock.','Лопаті нерухомі. Вал веде до годинника.'));
      default: return info(title);
    }
  }

  // Phase changes are controller timers. Period changes cancel all pending phases.
  function start(s) {
    if (s.phase !== 'idle') return;
    s.phase = 'count';
    s.run = ++s.facts.cycles;
    return { message:t('Midnight · Twelve strokes…','Північ · Дванадцять ударів…'),
      schedule:[{after:6600,action:'strike'},{after:7450,action:'vent'},{after:20000,action:'settle'}] };
  }
  function select(routed) {
    return (s,v,ctx) => {
      if (s.period !== 'past' || s.scene !== 'chamber' || s.phase !== 'idle' || (routed&&!s.facts.blackoutSeen) || !informed(ctx.hasClue) || v.routed === routed) return;
      s.facts.ventilationSupplyRerouted = routed;
      return { record:routed ? 'reroute-ventilation-supply' : 'restore-common-supply',
        message:routed ? t('Steam tank connected. Will the lamps stay on in the present?','Бак під’єднано. Чи горітимуть ліхтарі в сьогоденні?') :
          t('Common supply restored.','Подачу з магістралі відновлено.') };
    };
  }
  const actions = {
    'read-gauge':s=>s.scene==='square'&&s.facts.blackoutSeen?{clues:[drop]}:null,
    'wind-clock':s => s.scene === 'square' ? start(s) : null,
    test:s => s.scene === 'chamber' ? start(s) : null,
    reroute:select(true), restore:select(false),
    strike(s) {
      s.phase = 'strike';
      return {message:t('XIII · A smaller hammer strikes.','XIII · Удар меншого молоточка.')};
    },
    vent(s,v) {
      s.phase = 'vent';
      if (!v.routed) s.facts.blackoutSeen = true;
      s.observed = v.routed && s.facts.blackoutSeen && s.period === 'present';
      return { clues:s.observed ? [lit] : [],
        message:v.routed ? t('Same bell. Same steam. This time the lamps stay on.','Той самий дзвін і пара. Цього разу ліхтарі не гаснуть.') :
          t('The pressure drops. All three lamps go dark.','Тиск падає. Усі три ліхтарі гаснуть.') };
    },
    settle(s) { s.phase = 'idle'; return {message:t('The valve closes. The lever resets.','Клапан закривається. Важіль знову готовий.')} }
  };
  function answer(id,label,summary,text,feedback) { return {id,label,summary,text,feedback,image:card(id)}; }
  const prompt = t('Why does the clock strike thirteen and the square go dark?', 'Чому годинник б’є тринадцять разів, а площа поринає в темряву?');
  const explanation = t('The thirteenth strike warned the night shift to step away from the grates before the steam vented. The turbine drew so much steam from the shared main that pressure fell and the lighting generator stalled. Voss built a separate tank, but the workshop closed before he could connect it. You finished his work. The bell still rings, steam still rises, and the square stays bright.',
    'Тринадцятий удар попереджав нічну зміну, що час відійти від решіток перед викидом пари. Коли запускалася турбіна, вона забирала стільки пари зі спільної магістралі, що тиск падав і генератор освітлення зупинявся. Фосс виготовив окремий бак, але майстерню закрили, перш ніж він устиг його під’єднати. Ви завершили його роботу. Дзвін лунає, над решіткою здіймається пара, а площа залишається освітленою.');
  function objective(s,v,has,solved) {
    if(solved)return null;
    if(!v.blackoutSeen)return v.routed?t('How did the original circuit behave at midnight?', 'Як працювала початкова схема опівночі?'):prompt;
    if(has(lit))return t('Why does the bell still strike thirteen when the lamps stay on?', 'Чому після ремонту світло вже не гасне, а тринадцятий удар залишився?');
    if(v.routed)return t('Does Voss’s repair still work decades later?', 'Чи працює задум Фосса через десятки років?');
    if(has(plan)&&has(log))return t('Can the square keep both its warning and its lights?', 'Як зберегти і попередження, і світло на площі?');
    return t('What else changed when the lamps went out?', 'Що ще змінилося, коли згасли ліхтарі?');
  }
  function contextHints(s,has){
    const f=s.facts;
    if(!f.blackoutSeen){
      if(f.ventilationSupplyRerouted)return [t('Recreate the original circuit first.','Спершу відтворіть початкову схему.'),t('In the past, return the regulator to the main and run midnight.','У минулому перемкніть регулятор на магістраль і відтворіть північ.')];
      return [t('What happens just after the twelfth stroke?', 'Що відбувається одразу після дванадцятого удару?'),
        t('Run the tower clock to midnight or pull the chamber lever. Stay in the same period until the lamps go dark.', 'Переведіть годинник на опівніч або потягніть важіль у машинній залі. Дочекайтеся темряви, не змінюючи епоху.')];
    }
    if(has(drop)&&has(log)&&has(plan)&&has(lit))return [t('Explain the warning and the blackout separately.', 'Поясніть окремо попередження і причину темряви.'),t('Choose Explain. Use the log, blueprint and a pressure or lighting observation.', 'Виберіть «Пояснити». Додайте журнал, креслення та спостереження за тиском або світлом.')];
    if(!has(drop))return [t('One instrument remembers the lowest pressure.', 'Один із приладів запам’ятовує найнижчий тиск.'),t('Inspect the street gauge on the right of the square.', 'Огляньте манометр праворуч на площі.')];
    if(!has(log))return [t('Was the extra strike intentional?', 'Чи був додатковий удар навмисним?'),t('Read the night log and folded note at the workshop desk.', 'Прочитайте нічний журнал і записку на столі в майстерні.')];
    if(!has(plan))return [t('What do the lamps and turbine share?', 'Що спільного в ліхтарів і турбіни?'),t('Follow the branches on the plan above the desk.', 'Простежте розгалуження труб на кресленні над столом.')];
    if(!f.ventilationSupplyRerouted)return [t('What did Voss leave unfinished?', 'Що Фосс не встиг завершити?'),t('Enter the hatch beside the tower. In the past, wait for the cycle to stop and switch the regulator to the tank.', 'Спустіться в люк біля вежі. У минулому дочекайтеся кінця циклу й перемкніть регулятор на бак.')];
    return [t('Compare the same moment after the repair.', 'Порівняйте ту саму мить після ремонту.'),t('In the present, run midnight again with the clock or lever.', 'У сьогоденні знову відтворіть північ за допомогою годинника або важеля.')];
  }
  const resolution = {
    question:prompt, unlock:{requiredClues:[drop,log,plan,lit],requiredActions:[]},
    correctCause:cause, maxEvidence:3, acceptableEvidenceSets:[[log,plan,drop],[log,plan,lit]], hintAfterWrong:2,
    evidenceFeedback:t('Pick the night log and the blueprint. Add either the low pressure reading or the lamps that stayed on.',
      'Виберіть нічний журнал і креслення. Додайте низький тиск або ліхтарі, що не згасли.'),
    explanation,
    causes:[
      answer(cause,t('A warning bell','Попередження'),t('The turbine lowers steam pressure.','Турбіна знижує тиск пари.'),
        t('The bell warns of ventilation. The turbine leaves too little steam pressure for the lighting generator.','Дзвін попереджає про вентиляцію. Через запуск турбіни генератору освітлення бракує тиску пари.')),
      answer('clock-fault',t('A faulty clock','Поломка'),t('A gear slips.','Шестерня прослизає.'),
        t('A worn wheel strikes twice and trips the lighting switch.','Зношене колесо б’є двічі й вимикає освітлення.'),
        t('The night log records the same extra strike at the start of every scheduled ventilation cycle.','У журналі додатковий дзвін щоночі збігається з початком планового провітрювання.')),
      answer('gas-shortage',t('Gas shortage','Брак газу'),t('The reserve runs dry.','Запас вичерпано.'),
        t('The bell sounds a low fuel alarm as the last gas burns away.','Дзвін сигналізує, що догорають останні запаси газу.'),
        t('Pressure recovers between cycles without a refill.','Між циклами тиск відновлюється без дозаправки.')),
      answer('lamplighter-mischief',t('A prank','Витівка'),t('The lamplighter returns.','Повернення ліхтарника.'),
        t('Someone rings the bell and cuts the lights by hand.','Хтось дзвонить і вимикає світло вручну.'),
        t('The square is empty. Changing the pipe route alone changes the outcome.','Площа порожня. Досить перемкнути подачу, щоб змінити результат.'))
    ]
  };
  const plates = {scenery:'assets/scenery.webp?v=2'};
  for (const period of ['past','present']) {
    for (const key of ['square-'+period,'chamber-'+period+'-before','chamber-'+period+'-after']) plates[key] = image(key);
  }
  LM.levels = LM.levels || {};
  LM.levels['thirteenth-chime'] = {
    id:'thirteenth-chime', title:t('The Thirteenth Chime','Тринадцятий удар'), prompt,
    story:t('Steam once powered this district, even the generator for the street lamps. The last workshop closed decades ago. The tower clock still keeps perfect time, with one exception. At midnight it strikes twelve, pauses, then strikes once more. On that last stroke, every street lamp goes dark.',
      'Колись у цьому кварталі на парі працював навіть генератор вуличного освітлення. Останню майстерню закрили десятки років тому. Баштовий годинник досі йде точно, та є одна дивина. Опівночі він б’є дванадцять разів, на мить замовкає, а тоді лунає ще один удар. І в ту ж мить на площі гаснуть усі ліхтарі.'),
    periods:[{id:'past',label:t('Past','Минуле')},{id:'present',label:t('Present','Сьогодні')}],
    startPeriod:'present', startScene:'square',
    scenes:{square:{name:t('Clock Tower Square','Площа годинникової вежі')}, chamber:{parent:'square',name:t('Control chamber · ↑ Back to square','Машинна зала · ↑ На площу')}},
    initialFacts:{ventilationSupplyRerouted:false,cycles:0,blackoutSeen:false}, transient:{phase:'idle',observed:false,run:0},
    view:{sceneryAnchor:0.04, backgroundRGB:'22,21,21', imageSize:[1240,832],crop:[30,0,1180,832],maxZoom:3.5,
      tune: {
        past: { saturation: 10, temperature: 23, vignette: 10, sharpness: 35 },
        present: { brightness: 5, contrast: 7, shadows: 8, highlights: 18, saturation: 10, sepia: 20, sharpness: 35 }
      },
      grade:s=>s.period === 'present' ? {cool:{color:'#becff7',strength:.13}} : null
    },
    objective,plates,objects,clues,cardBack:card('back'),closeups,actions,inspect,derive,resolution,
    migrate(f,ids,progress){
      if(progress.solved){f.blackoutSeen=true;return;}
      if(f.blackoutSeen)return;
      // Old saves could record a minimum before any cycle. Keep documents and settings.
      const stale=ids.indexOf(drop);
      if(stale>=0)ids.splice(stale,1);
    },
    contextHints,hints:[]
  };
})();
