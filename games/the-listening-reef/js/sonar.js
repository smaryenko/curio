(function(){
  'use strict';
  const level=LM.levels['the-listening-reef'];
  const t=(en,uk)=>({en,uk});
  const names=['model','monitor'];
  const slow=[2,6,10];
  const archive={wave:slow,caption:t('Slow current','Слабка течія')};
  function signals({rhythm,noise}){
    const trace=extra=>[...rhythm,...extra].sort((a,b)=>a-b);
    const extras=[rhythm[0]+1,rhythm[2]+1];
    return {rhythm,earlier:trace(noise.slice(0,2)),sample:trace(noise.slice(2)),
      shrimp:{wave:trace(extras),extras,ref:rhythm,
        caption:t('Shrimp passing','Креветки пропливають поруч'),refCaption:t('After they leave','Креветки відпливли')}};
  }
  Object.assign(level.initialFacts,{off:false,recorded:false,peaks:[],peakCells:false,inserted:false,flow:0,open:false,partial:false,swarm:true,dense:false,finished:false});
  level.legacySave=f=>!!f&&('scans' in f||'aim' in f||'cable' in f);
  level.migrate=(f,clues,progress)=>{
    const oldGrid=!f.chart;
    if(oldGrid)f.chart=level.survey.create(null,true);
    if(!f.chart.rhythm)Object.assign(f.chart,level.surveyDefaults());
    const {sample}=signals(f.chart);
    if(level.legacySave(f)){
      // Original scan IDs described different evidence. Keep notes and the passive sample.
      if(progress.solved||clues.includes('map')){
        Object.assign(f,{bag:['photo','message','viewer'],turned:true,reading:true,diverted:true,setting:2,
          mounted:true,traced:true,trail:f.chart.route.slice(),wired:true,aligned:[true,true,true],program:f.chart.receiverOrder,tape:true});
        for(const id of ['flow','life','echo','map']) if(!clues.includes(id)) clues.push(id);
      }else{
        for(const id of ['flow','life','echo']){
          const i=clues.indexOf(id);
          if(i>=0) clues.splice(i,1);
        }
        f.wired=false;f.aligned=[false,false,false];
      }
      delete f.scans;delete f.aim;delete f.cable;
    }
    // Older saves credited the current at the locker and the chart at the drawer.
    if(f.normalObserved===undefined)f.normalObserved=clues.includes('flow')&&!f.fastObserved&&(!f.diverted||f.fastObserved===false);
    if(f.fastObserved===undefined) f.fastObserved=f.diverted&&clues.includes('flow');
    const chart=clues.indexOf('life');
    if(chart>=0)clues.splice(chart,1);
    if(f.turned&&f.bag.includes('photo')&&!f.bag.includes('oldPhoto'))f.bag.push('oldPhoto');
    delete f.turned;
    f.dial=String(f.dial).replace(/[^0-9]/g,'').slice(0,3).padEnd(3,'0');

    // Reconcile physical items with durable discoveries before exposing actions.
    // A partially entered receiver sequence never substitutes for Costa’s key.
    const {route,receiverOrder,receivers}=f.chart;
    f.tape=clues.includes('map');
    if(f.tape&&!clues.includes('echo'))clues.push('echo');
    f.traced=clues.includes('echo');
    if(f.traced){
      f.mounted=true;
      f.trail=route.slice();
    }
    if(f.mounted){
      f.courseKnown=true;
      f.bag=f.bag.filter(id=>!['chart','lens','viewer'].includes(id));
      if(!f.traced){
        const previous=f.trail;
        f.trail=[route[0]];
        // Preserve valid moves even when the player has taken a wrong turn.
        if(!oldGrid)for(const n of previous.slice(1)){
          if(!Number.isInteger(n)||n<0||n>99||f.trail.includes(n)||!level.inventory.adjacent(f.trail.at(-1),n))break;
          f.trail.push(n);
        }
      }
    }else f.trail=[route[0]];
    const entered=String(f.program).replace(/[ABC]/g,ch=>receivers['ABC'.indexOf(ch)]);
    f.program=f.tape?receiverOrder:f.traced&&receiverOrder.startsWith(entered)?entered:'';
    f.wired=f.program===receiverOrder;
    f.aligned=Array.from(receivers,id=>f.program.includes(id));
    f.reading=f.reading&&f.bag.includes('message');
    if(f.mounted||level.inventory.found(f,'lens'))f.diverted=true;
    f.fastObserved=!!(f.fastObserved&&f.diverted&&clues.includes('flow'));

    // Only a collected recording can occupy the model. Older saves allowed
    // early installation, so return the cartridge until the map is loaded.
    // A previous version saved a valid recording before a separate pickup.
    if(f.recorded&&f.off&&clues.includes('note')&&f.peakCells&&matchesRecording(f)&&!clues.includes('passive'))clues.push('passive');
    const collected=clues.includes('passive');
    f.inserted=collected&&(progress.solved||(f.inserted&&f.fastObserved&&level.resolution.unlock.requiredClues.every(id=>clues.includes(id))));
    if(f.inserted||!collected)f.bag=f.bag.filter(id=>id!=='cartridge');
    else if(!f.bag.includes('cartridge'))f.bag.push('cartridge');
    f.off=collected||(f.off&&clues.includes('note'));
    // Earlier saves stored indices in the six-peak list. Preserve choices by
    // position, moving the former out-of-range interference peak to cell 1.
    if(!f.peakCells){
      const oldCells=[2,4,6,7,8,1];
      f.peaks=f.peaks.map(i=>oldCells[i]);
      f.peakCells=true;
    }
    f.peaks=sample.filter(n=>f.peaks.includes(n));
    f.recorded=collected||(f.recorded&&matchesRecording(f));
    f.finished=!!progress.solved;
    if(progress.solved){
      if(!progress.actions.includes('recreate')) progress.actions.push('recreate');
    }
  };
  function matchesRecording({peaks,chart}){
    return peaks.length===chart.rhythm.length&&chart.rhythm.every(n=>peaks.includes(n));
  }
  function panel(key,past,f,h){
    const {rhythm,earlier,sample,shrimp}=signals(f.chart);
    const buttons=[],p={buttons};
    const add=(id,label,apply)=>buttons.push({id:key+'-'+id,label,apply});
    if(key==='monitor'){
      if(past){
        p.info=t('The transmitter is locked during the expedition. The left screen shows a scan from slack water.','Під час експедиції передавач заблоковано. На лівому екрані видно запис, зроблений за слабкої течії.');
        return p;
      }
      if(h('passive')){
        p.cartridge=true;
        p.info=t('Four beats, the same rhythm even with the transmitter off. The cartridge now holds a clean sample to compare with the signal from the laboratory model.',
          'Чотири удари. Той самий ритм навіть із вимкненим передавачем. На касеті тепер є чистий зразок. У лабораторії можна порівняти його із сигналом моделі.');
        return p;
      }
      if(!h('note')||!f.off){
        p.info=t('If the four peaks are echoes of our pulse, they should disappear when we stop transmitting. The receiver at the outer reef will keep recording.',
          'Якщо ці чотири піки — відлуння нашого імпульсу, вони мають зникнути, коли ми припинимо передачу. Приймач на зовнішньому краї рифу й далі вестиме запис.');
        p.wave=earlier;p.caption=t('Live signal','Поточний сигнал');
        if(!h('note')){
          p.info=t('Four regular peaks stand out among the interference. Vale kept her timing observations on the laboratory board during the expedition.',
            'Серед перешкод видно чотири рівномірні піки. Під час експедиції Вейл записувала час їх появи на дошці в лабораторії.');
          return p;
        }
        add('switch',t('Disconnect transmitter','Вимкнути передавач'),()=>{f.off=true;});
        return p;
      }
      p.info=t('The transmitter is off, but the signal is still there. Both recordings contain interference. To test the laboratory model, we need a clean sample of the reef’s rhythm. Which peaks stayed in the same place? Mark them on the lower trace.',
        'Передавач вимкнено, але сигнал не зник. На обох записах є перешкоди. Щоб перевірити, чи зможе лабораторна модель відтворити ритм рифу, потрібен чистий зразок. Які піки залишилися на тих самих місцях? Позначте їх на нижньому графіку.');
      p.wave=earlier;p.caption=t('Before shutdown','До вимкнення передавача');
      p.ref=sample;p.refCaption=t('Receiver only','Працює лише приймач');
      p.picks=sample.map(n=>({
        n,selected:f.peaks.includes(n),match:earlier.includes(n),id:'monitor-peak'+n
      }));
      for(const {n,selected} of p.picks){
        add('peak'+n,null,()=>{
          f.peakCells=true;
          f.peaks=selected?f.peaks.filter(x=>x!==n):[...f.peaks,n];
        });
      }
      add('save',t('Record selected peaks','Записати вибрані піки'),()=>{
        if(!p.picks.some(x=>x.selected))return {message:t('Select peaks on the lower trace first.','Спочатку виберіть піки на нижньому графіку.')};
        if(p.picks.some(x=>x.selected&&!x.match))return {message:t('A selected peak has no match above.','Один із вибраних піків не має пари вгорі.')};
        if(!matchesRecording(f))return {message:t('Some matching peaks are missing.','Позначено не всі збіги.')};
        f.recorded=true;
        return {...level.inventory.take(f,'cartridge'),clues:['passive']};
      });
      return p;
    }
    if(key==='model'){
      if(f.finished){p.ending=true;p.info=level.resolution.explanation;return p;}
      if(!level.modelReady(f,h))return p;
      if(!f.inserted){
        if(!f.bag.includes('cartridge')){
          p.info=t('The cartridge slot is empty. Check the gallery transmitter.','Гніздо для касети порожнє. Огляньте передавач у галереї.');
          return p;
        }
        p.cartridge=true;
        p.info=t('The model uses the chamber layout from the survey. Insert the cartridge to compare the sound of flowing water with the four recorded beats.','Модель відтворює розташування камер за картою експедиції. Вставте касету, щоб порівняти коливання води в моделі з чотирма ударами на записі.');
        add('insert',t('Insert cartridge','Вставити касету'),()=>{
          f.inserted=true;f.bag=f.bag.filter(id=>id!=='cartridge');
        });
        return p;
      }
      p.info=t('The archive has three beats. Today’s recording has four. Can the same chambers produce both rhythms? Try changing the current, then match the white trace to today’s recording.',
        'В архівному записі три удари, а в сьогоднішньому — чотири. Чи можуть ті самі камери створювати обидва ритми? Змініть течію й спробуйте відтворити на білому графіку сьогоднішній запис.');
      p.model={flow:f.flow,open:f.open,partial:f.partial,swarm:f.swarm};
      const pulses=[[],slow,rhythm][f.flow];
      const water=pulses.slice(0,!f.open?1:f.partial?2:pulses.length);
      const small=f.flow===1?[3,7]:shrimp.extras;
      const more=level.sonarCells.filter(n=>!pulses.includes(n)&&!small.includes(n));
      const extras=f.swarm?(f.dense?[...small,...more.slice(0,2)]:small):[];
      p.extras=extras;
      p.wave=[...water,...extras].sort((a,b)=>a-b);
      p.ref=rhythm;p.caption=t('Model','Модель');p.refCaption=t('Passive recording','Пасивний запис');
      p.fields=[];
      function field(key,cue,value,labels,change){
        const choices=labels.map((label,i)=>{
          add(key+i,label,()=>change(i));
          return buttons.at(-1);
        });
        p.fields.push({cue,value,choices});
      }
      field('water',t('Current · Spacing between peaks','Течія · Проміжки між піками'),f.flow,
        [t('Still','Стояча вода'),t('Slow','Слабка течія'),t('Fast','Швидка течія')],i=>{f.flow=i;});
      field('passage',t('Chambers · How far the wave travels','Камери · Як далеко йде хвиля'),f.open?(f.partial?1:2):0,
        [t('Isolated','Ізольовані'),t('Two connected','Дві сполучені'),t('All connected','Усі сполучені')],i=>{f.open=i>0;f.partial=i===1;});
      field('shrimp',t('Shrimp · Extra peaks','Креветки · Додаткові піки'),f.swarm?(f.dense?2:1):0,
        [t('Absent','Немає'),t('Passing','Поодинокі'),t('Swarm','Зграя')],i=>{f.swarm=i>0;f.dense=i===2;});
      add('test',t('Compare recordings','Порівняти записи'),()=>{
        if(p.extras.length||p.wave.length!==rhythm.length||!rhythm.every((x,i)=>p.wave[i]===x)){
          return {message:!f.flow?t('Still water produces no main peaks.','У стоячій воді основних піків немає.'):!f.open?t('The ripple stops at the first chamber.','Хвиля зупиняється в першій камері.'):
            f.partial?t('Water never reaches the third chamber.','Вода не доходить до третьої камери.'):f.flow===1?t('Three main beats, just like the archive. What changed in the channel beside the platform?','Три основні удари, як в архівному записі. Що змінилося в протоці біля платформи?'):t('Small extra peaks break up the rhythm.','Дрібні зайві піки порушують ритм.')};
        }
        f.finished=true;f.off=true;
        return {record:'recreate',resolution:'resonance'};
      });
      return p;
    }
  }
  for(const key of names){
    const object=level.objects.find(o=>o.id===key);
    const ids=key==='monitor'?['switch','save',...level.sonarCells.map(n=>'peak'+n)]:['insert','water0','water1','water2','passage0','passage1','passage2','shrimp0','shrimp1','shrimp2','test'];
    for(const suffix of ids){
      const id=key+'-'+suffix;
      level.actions[id]=(s,v,ctx)=>{
        if(s.scene!==object.scene||!object.periods.includes(s.period)||!level.available(object,v,ctx.hasClue)) return null;
        const current=panel(key,s.period==='past',s.facts,ctx.hasClue);
        const action=current.buttons.find(x=>x.id===id);
        return action?(action.apply()||{}):null;
      };
    }
  }
  level.sonar={names,panel,archive,signals};
})();
