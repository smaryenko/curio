(function () {
  'use strict';
  const t = (en,uk)=>({en,uk}), id='the-listening-reef';
  const prompt=t('Why does the reef seem to answer the station?','Чому здається, що риф відповідає станції?');
  const scenes={}, plates={}, objects=[], clues={}, closeups={}, actions={};
  const symbols=['○','+','◆','▲','✦','≈','■','●','×','☾'];
  // Field diagrams are journal images. Keep the lower quarter free for the card caption.
  function diagram(drawing){
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 480 480">'+
      '<defs><linearGradient id="sea" x2="0" y2="1"><stop stop-color="#153f52"/><stop offset="1" stop-color="#071424"/></linearGradient>'+
      '<pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#90d5d9" opacity=".15"/></pattern></defs>'+
      '<rect width="480" height="480" fill="url(#sea)"/><rect width="480" height="480" fill="url(#grid)"/>'+drawing+'</svg>';
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  }
  const periods=['past','present'];
  function room(key,name) {
    scenes[key]={name,parent:key==='station'?null:'station'};
    for(const period of periods) {
      const file=key+'-'+period;
      plates[file]='assets/'+file+'.jpg';
    }
  }
  room('station',t('Pelagos Observatory','Обсерваторія «Пелагос»'));
  room('gallery',t('Observation gallery','Оглядова галерея'));
  room('lab',t('Acoustic laboratory','Акустична лабораторія'));
  room('platform',t('Bell Garden · Listening platform','Сад дзвонів · Платформа'));
  function clue(key,file,modality,title,summary,text) {
    clues[key]={title,summary,text,modality,image:file?'assets/cards/'+file+'.jpg':null};
  }
  clue('note','01-waveform-board','text',t('Vale’s waveform','Графік Вейл'),t('Four steady peaks','Чотири сталі піки'),
    t('Leona Vale · I delayed the second pulse. An echo should have shifted too, yet all four peaks stayed put. In the gallery I can switch off the transmitter and leave the receiver listening.',
      'Леона Вейл · Я затримала другий імпульс. Відлуння теж мало б запізнитися, але всі чотири піки лишилися на місці. У галереї можна вимкнути передавач і залишити приймач увімкненим.'));
  clue('log','02-current-log','text',t('Okoro’s log','Журнал Окоро'),t('The tide turns','Зміна течії'),
    t('Felix Okoro · When the tide slackened, the gaps between peaks widened. As water rushed through the reef, the peaks drew closer together.',
      'Фелікс Окоро · Коли течія слабшала, проміжки між піками зростали. Що швидше вода проходила крізь риф, то ближче один до одного з’являлися піки.'));
  const planNote=t('Inés Costa · Station markings',
    'Інес Коста · Умовні позначення станції');
  clue('plan','03-array-diagram','text',t('Costa’s diagram','Схема Кости'),t('Station key','Ключ станції'),planNote);
  clue('echo',null,'interactive',t('Survey route','Маршрут дослідження'),t('Window','Вікно'),planNote);
  const fastCurrent={
    summary:t('Fast flow','Швидка течія'),
    text:t('After the diversion, water rushes through the channel beside the platform. The current is fast.',
      'Після повороту клапана вода стрімко тече протокою біля платформи. Течія стала швидкою.')
  };
  clue('flow','05-narrow-channel','environmental',t('Reef current','Течія біля рифу'),t('Normal flow','Звичайна течія'),
    t('The current beside the platform is normal.','Біля платформи вода тече зі звичайною швидкістю.'));
  const previousReading={
    summary:t('Before diversion','До зміни потоку'),
    text:t('The current was normal before the valve turned. The channel beside the platform needs another reading.',
      'До повороту клапана течія була звичайною. Варто знову оглянути протоку біля платформи.')
  };
  const bothReadings={...fastCurrent,text:t(
    'Before the valve turned, the current beside the platform was normal. After diversion, it became fast.',
    'До повороту клапана течія біля платформи була звичайною. Після повороту вона стала швидкою.')};
  clues.flow.observation=({facts:f})=>f.fastObserved?(f.normalObserved?bothReadings:fastCurrent):f.diverted?previousReading:null;
  clue('shrimp','06-moving-returns','visual',t('Shrimp echoes','Відлуння креветок'),t('Extra peaks','Додаткові піки'),
    t('Each time shrimp dart past the receiver, small peaks appear between the four steady ones. When the shrimp leave, the small peaks vanish and all four main peaks remain.',
      'Коли креветки пропливають повз приймач, між чотирма сталими піками з’являються дрібні. Коли креветки відпливають, дрібні піки зникають, а чотири основні залишаються.'));
  clue('archive',null,'visual',t('Historical scan','Архівний запис'),t('Slow water','Повільна течія'),
    t('The old scan shows three widely spaced peaks during a slow current.',
      'На старому записі за слабкої течії видно три піки з довгими паузами.'));
  clue('map','08-composite-network','interactive',t('Connected chambers','Сполучені камери'),t('One waterway','Один водний шлях'),
    t('Inside the reef, a narrow channel links three chambers. As water rushes past each opening, it can set the water inside vibrating, like air in a bottle when you blow across the neck. Could those vibrations produce the four beats?',
      'Усередині рифу вузька протока сполучає три камери. Течія повз отвори камер може змусити воду в них коливатися, як коливається повітря в пляшці, коли дмухнути над її шийкою. Може, саме ці коливання й створюють чотири удари?'));
  clue('passive',null,'interactive',t('Passive recording','Пасивний запис'),t('Transmitter off','Передавач вимкнено'),
    t('The four regular peaks from the outer reef persisted with the transmitter off. They cannot be echoes of our pulse.',
      'Чотири піки із зовнішнього краю рифу зберегли свій ритм і після вимкнення передавача. Це не відлуння нашого імпульсу.'));

  clues.passive.image='assets/equipment/cartridge.png';
  // Hotspots in the approved 480 × 270 reference framing.
  function spot(scene,key,name,x,y,w,h,destination,eras=periods,badge) {
    const pt=(a,b)=>[a*2.8,b*2.8];
    const returning=destination && destination===scenes[scene].parent;
    if(returning) badge=[34,scene==='platform'?105:196,'←'];
    objects.push({scene,id:key,name,destination,periods:eras,badge,
      settled:returning?()=>true:undefined,
      dot:badge?pt(badge[0],badge[1]):pt(x+w/2,y+h/2),
      markerRadius:badge?10*2.8:0,
      shape:[pt(x,y),pt(x+w,y),pt(x+w,y+h),pt(x,y+h)]});
    return objects[objects.length-1];
  }
  spot('station','dome',scenes.gallery.name,134,59,116,112,'gallery');
  spot('station','tube',scenes.lab.name,252,52,119,84,'lab');
  spot('station','deck',scenes.platform.name,49,76,83,104,'platform');
  spot('gallery','photo',t('Crew photograph','Фото команди'),282,170,50,31);
  spot('gallery','letter',t('Water-stained letter','Мокрий лист'),202,182,42,26,null,['present']);
  spot('lab','draft',t('Unfinished draft','Чернетка'),179,159,44,40,null,['past']);
  spot('lab','lock',t('Chart drawer','Шухляда з картою'),385,158,91,72,null,['past']);
  const current=spot('platform','current',clues.flow.title,207,117,44,42,null,['present']);
  current.seenVariant=v=>String(v.diverted);
  closeups.current={title:clues.flow.title,image:clues.flow.image,clues:['flow'],
    content:s=>({body:s.facts.diverted?fastCurrent.text:clues.flow.text}),
    mount:(body,f,dispatch)=>{
      if(f.diverted?!f.fastObserved:!f.normalObserved)dispatch('observe-current');
    }};
  actions['observe-current']=s=>{
    if(s.scene!=='platform'||s.period!=='present')return null;
    if(s.facts.diverted)s.facts.fastObserved=true;
    else s.facts.normalObserved=true;
    return {};
  };
  spot('platform','shrimp',clues.shrimp.title,315,117,74,43,null,['past']).highContrastMarker=true;
  spot('platform','valve',t('Diverter valve','Перепускний клапан'),157,160,50,50);
  spot('platform','locker',t('Reef locker','Підводна схованка'),303,163,87,91);
  const back=t('Return to Pelagos','До обсерваторії');
  spot('lab','exitLab',back,4,162,94,96,'station');
  spot('gallery','exitGallery',back,4,170,93,88,'station');
  spot('platform','exitDeck',back,2,24,88,124,'station');
  spot('lab','note',clues.note.title,131,88,68,62,null,['past']);
  spot('lab','log',clues.log.title,133,154,44,38,null,['past']);
  spot('lab','plan',clues.plan.title,71,95,57,62,null,['past']);
  spot('gallery','tape',t('Survey recorder','Архів експедиції'),44,89,68,81,null,['present']);
  spot('gallery','archive',clues.archive.title,44,89,68,81,null,['past']);
  spot('gallery','scope',t('Observation window','Оглядове вікно'),128,36,317,104);
  spot('gallery','monitor',t('Transmitter','Передавач'),264,141,54,28);
  spot('lab','model',t('Reef model','Модель рифу'),152,139,155,44,null,['present']);
  for(const [i,x,y,bx,by] of [[0,131,85,174,123],[1,214,181,243,211],[2,401,172,431,192]]){
    const node=spot('platform','node'+i,t('Receiver','Приймач'),x,y,i===1?52:67,61,null,['past'],[bx,by,'',i]);
    node.place=v=>{
      const mark=LM.levels[id].survey.symbol(v.inventory.chart,i);
      return {name:t('Receiver '+mark,'Приймач '+mark),badge:[bx,by,mark,i]};
    };
  }
  for(const key of ['note','log','plan','archive','shrimp']) {
    const c=clues[key];
    closeups[key]={title:c.title,image:c.image,clues:[key],content:()=>({body:c.text})};

  }
  closeups.plan.content=()=>({body:planNote});
  plates.team='assets/team.jpg';
  for(const name of ['valve','locker-covered','locker-exposed','polarizing-lens','map-fragment','reef-viewer'])
    plates[name]='assets/equipment/'+name+'.png';
  const required=Object.keys(clues);
  LM.levels=LM.levels||{};
  LM.levels[id]={id,symbols,diagram,title:t('The Listening Reef','Риф, що слухає'),prompt,
    story:t('Four peaks follow each pulse from Pelagos. Yesterday the station sent its pulse late, but the four peaks came right on time. What is the receiver picking up?',
      'Після кожного імпульсу «Пелагоса» на екрані з’являються чотири піки. Учора станція надіслала імпульс із запізненням, а піки з’явилися вчасно. Що вловлює приймач?'),
    scenes,objects,plates,actions,clues,closeups,cardBack:'assets/cards/back.jpg',
    periods:[{id:'past',label:t('Past','Минуле')},{id:'present',label:t('Present','Сьогодні')}],
    startScene:'station',startPeriod:'present',view:{imageSize:[1344,756],crop:[0,0,1344,756],maxZoom:5,
      tune:{
        past:{contrast:10,saturation:40,temperature:30,tint:5,sepia:25,sharpness:15},
        present:{brightness:5,contrast:5,shadows:-5,highlights:10,saturation:25,temperature:5,sharpness:15}
      }},
    initialFacts:{wired:false,aligned:[false,false,false]},
    derive:(period,f,s)=>({period,scene:s.scene,plate:s.scene+'-'+period,inventory:f,diverted:f.diverted,wired:f.wired,finished:f.finished,aligned:f.aligned.slice(),passive:period==='present'&&f.off}),
    inspect:(key,s)=>({closeup:closeups[key+'-'+s.period]?key+'-'+s.period:key}),
    hints:[],
    resolution:{inWorld:true,unlock:{requiredClues:required,requiredActions:['recreate']},
      correctCause:'resonance',acceptableEvidenceSets:[required],causes:[],
      explanation:t('The four beats continued with the transmitter off and the shrimp gone. The model reproduced them when fast water flowed through all three connected chambers. The water makes the reef resonate. As the current speeds up, the gaps between beats shrink. The apparent reply was the reef’s own rhythm.',
        'Чотири удари лунали й тоді, коли передавач мовчав, а креветки відпливли. Модель відтворила цей ритм, коли вода швидко потекла крізь усі три сполучені камери. Потік води змушує риф резонувати. Що швидша течія, то коротші паузи між ударами. За відповідь станції ми прийняли власний ритм рифу.'),
      epilogue:t('Leona Vale · “We thought we were waiting for an answer. We were learning the shape of a place.”','Леона Вейл · «Ми думали, що чекаємо на відповідь. А насправді пізнавали обриси цього місця».')}
  };
})();
