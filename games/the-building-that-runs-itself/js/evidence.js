(function(){
  'use strict';
  const L=LM.levels['the-building-that-runs-itself'],{t,art,clues,closeups,objects}=L;
  L.arrows=['↑','→','↓','←'];
  L.gearNames=[t('Small','Мала'),t('Medium','Середня'),t('Large','Велика')];
  L.spin=L.arrows;
  const list=a=>a.join('  ·  ');
  const arrows=a=>list(a.map(i=>L.arrows[i]));
  const ports=['A','B','C'],returns=['X','Y','Z'];
  const byKey=k=>objects.find(o=>o.id===k);
  L.ports=[ports,returns];
  L.petalKey=p=>arrows(p.petals);
  function clue(key,src,modality,read){
    const o=byKey(key),title=o?.name||t('Strange engraving','Дивне гравіювання');
    clues[key]={title,image:art(src),modality,source:o?.scene||'entrance',period:'present',
      observation:s=>({text:read(s.facts.plan)})};
    if(o)closeups[key]={title,clues:[key],content:s=>({body:read(s.facts.plan)})};
  }
  L.dialRoom=(plan,i)=>L.scenes[L.machineRooms[plan.circuits[i]]].name;
  L.loadText=(states,lang)=>list(states.map((value,i)=>L.machines[i][lang]+' '+value));
  clue('marks','manual','visual',p=>t('Target machine levels for relay release · '+L.loadText(p.demand,'en'),
    'Цільові показники машин для розблокування реле · '+L.loadText(p.demand,'uk')));
  clue('order','entrance','visual',()=>t('Calibration log · Each machine has its own starting reading. One click advances its gauge by one. After 9 the dial resets to its starting level.',
    'Журнал калібрування · Кожна машина має свій початковий показник. Один крок додає одиницю. Після 9 показник повертається до початкового рівня.'));
  clue('supply','greenhouse','text',p=>{
    const a=ports[p.pipe.inlet],b=returns[p.pipe.outlet];
    return t('Seedling circuit · Feed '+a+' returns through '+b+'.',
      'Контур розсади · Подача '+a+', повернення '+b+'.');
  });
  clue('drive','utilities','environmental',p=>t('A stamp on the trolley axle reads “Crank index '+L.spin[p.direction]+'”.',
    'На осі візка штамп «Положення ручки '+L.spin[p.direction]+'».'));
  clue('sizes','energy','visual',p=>{
    const sizes=lang=>list(p.sizes.map(n=>L.gearNames[n][lang]));
    return t('Spare drive · From the crank to the catch, the gears run '+sizes('en')+'.',
      'Запасний привід · Від ручки до засуву шестерні йдуть так: '+sizes('uk')+'.');
  });
  clue('plants','entrance','text',()=>t('Roots wind around three fresh brass tags. Each reads “One change, one catch”.',
    'Коріння обплело три нові латунні бирки. На кожній написано «Одна зміна, один засув».'));
  clue('calendar','greenhouse','visual',()=>t('Last inspection before closure. The inspector signed off at dusk.',
    'Останній огляд перед закриттям. Інспектор підписав акт у сутінках.'));
  closeups.calendar.image=art('greenhouse');
  clue('alignment','core','visual',p=>{
    const key=lang=>list(L.quarters.map((k,i)=>L.inventory.names[k][lang]+' '+L.arrows[p.alignment[i]]));
    return t('Starter calibration · '+key('en')+'.',
      'Калібрування · '+key('uk')+'.');
  });
  clue('engraving','center-socket','interactive',p=>t('Petal tips from the top, clockwise · '+arrows(p.petals)+'.',
    'Вістря пелюсток згори за годинниковою стрілкою · '+arrows(p.petals)+'.'));
  function record(key,lines){
    // Keep the original discovery key even when the restart changes the description.
    byKey(key).seenVariant=()=>'0';
    closeups[key]={title:byKey(key).name,content:s=>({body:lines[s.facts.stage]||lines[0]})};
  }
  record('model',[t('A miniature of the Hearth under glass. Every window is dark.','Макет Вогнища під склом. Усі вікна темні.'),
    t('Four amber windows glow in the miniature.','У макеті світяться чотири бурштинові вікна.'),
    t('A warm light fills every floor.','Тепле світло заливає кожен поверх.')]);
  record('charter',[t('Closure record · Funding ended. All residents checked out, including director Mara Venn. Each department secured its own quarter of the starter.',
    'Акт закриття · Фінансування припинено. Усі виїхали, зокрема директорка Мара Венн. Кожен відділ сховав свою чверть механізму.'),
    t('Local restart complete. No delivery orders. The center of the starter keeps slipping.','Місцевий запуск завершено. Замовлень немає. Центр механізму прокручується.'),
    t('New order · One supper. Welcome home.','Нове замовлення · Одна вечеря. Ласкаво просимо додому.')]);
  record('home',[t('Folded towels, clean sheets, places set. There is no food on the plates.','Складені рушники, чиста постіль, накритий стіл. Тарілки порожні.'),
    t('The kitchen lights are on. No supplies have arrived.','На кухні горить світло. Продукти ще не привезли.'),
    t('Bread and hot soup. Someone could sit down here tonight.','Хліб і гарячий суп. Сьогодні тут хтось зможе повечеряти.')]);
  record('monitor',[t('Each department has a local controller. Only the scheduler can send orders between them.','У кожному відділі свій контролер. Тільки планувальник передає замовлення між ними.'),
    t('Four amber lamps. All drives are running locally. No signal from the director’s relay.','Чотири жовті вогники. Приводи працюють окремо. Сигналу з реле директорки немає.'),
    t('Dispatch restored · Harvest collected, kitchen supplied, supper served.','Зв’язок відновлено · Урожай зібрано, продукти доставлено, вечерю подано.')]);
  record('cylinder',[t('The cylinder is silent.','Циліндр мовчить.'),
    t('The core is still dark.','Ядро досі темне.'),
    L.resolution.epilogue]);
  L.contextHints=(s,has)=>{
    const f=s.facts,p=f.plan;
    if(f.stage===2)return [L.resolution.epilogue];
    if(f.stage===1){
      if(!f.revealed)return [t('Which part never started?','Яка частина не запустилася?'),t('Inspect the center cap of the atrium starter.','Огляньте центральну кришку механізму в атріумі.')];
      if(!f.found.includes('pendant'))return [t('Look for five people.','Шукайте п’ятьох людей.'),t('Turn the office photo over. Match the tips clockwise from the top.','Переверніть фото в диспетчерській. Зіставте вістря згори за годинниковою стрілкою.'),arrows(p.petals)];
      return [t('Fit Mara’s pendant in the atrium.','Вставте кулон Мари в атріумі.')];
    }
    const left=L.quarters.filter(k=>!f.found.includes(k));
    const key=left.find(k=>byKey(k).scene===s.scene)||left[0];
    if(!key)return [t('Check the lectern beside the core.','Огляньте стенд поруч з ядром.'),t('Fit the quarters in the atrium and turn their pointers.','Вставте деталі в атріумі й поверніть покажчики.'),clues.alignment.observation(s).text];
    const missing=L.needs[key].filter(k=>!has(k));
    const location=k=>L.scenes[byKey(k).scene].name;
    const hint=[location(key),byKey(key).name];
    for(const k of missing)hint.push(location(k),byKey(k).name);
    if(!missing.length){
      if(key==='water'){
        hint.push(clues.supply.observation(s).text);
        const chain=p.pipe.path.map(i=>String.fromCharCode(65+i%5)+(1+Math.floor(i/5))).join(' → ');
        hint.push(t('Columns A–E, rows 1–5. '+chain,'Стовпці A–E, рядки 1–5. '+chain));
      }else if(key==='power'){
        const answer=lang=>list(p.power.map((n,i)=>L.dialRoom(p,i)[lang]+' +'+n));
        hint.push(t('Start the test. Inspect the blue irrigation pipe, the robot arm joint and the red pump valve.',
          'Запустіть перевірку. Огляньте синю трубу поливу, шарнір руки робота та червоний вентиль насоса.'),
          t('Subtract each starting reading from its target. From 2 to 8 takes six clicks.',
          'Відніміть початковий показник від цільового. Від 2 до 8 потрібно шість кроків.'),
          t(answer('en'),answer('uk')));
      }
      else if(key==='repair')hint.push(clues.sizes.observation(s).text,L.spin[p.direction]);
      else hint.push(...p.life.filter(i=>!f.changes.includes(i)).map(i=>L.details[i].name));
    }
    return hint;
  };
})();
