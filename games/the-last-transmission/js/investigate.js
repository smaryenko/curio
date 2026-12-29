(function () {
  const level=LM.levels['the-last-transmission'];
  const t=(en,uk)=>LM.t({en,uk});
  function add(parent,tag,text,cls) {
    const node=document.createElement(tag);
    if(text) node.textContent=text;
    if(cls) node.className=cls;
    parent.append(node);
    return node;
  }
  function button(parent,label,fn) {
    const b=add(parent,'button',label,'btn');
    b.type='button';
    b.onclick=fn;
    return b;
  }
  function mount(key,setup) {
    const panel=level.closeups[key];
    panel.mount=(body,f,send,has)=>{
      const frame=body.querySelector('.instrument');
      const art=add(frame,'div',null,'readout');
      const controls=add(body,'div',null,'bench');
      const status=add(body,'p',null,'finding');
      status.setAttribute('role','status');
      function report(note, reveal=true) {
        const got=has(panel.evidence);
        status.textContent=note || (got?LM.t(level.clues[panel.evidence].text):'');
        // On very short screens reveal the entire result inside the sheet.
        if (reveal && status.textContent && body.isConnected) requestAnimationFrame(()=>{
          if (!status.isConnected) return;
          const overflow=status.getBoundingClientRect().bottom-body.getBoundingClientRect().bottom;
          if (overflow>0) body.scrollTop+=overflow+12;
        });
      }
      report(null,false);
      setup({art,controls,f,send,report,has});
    };
  }
  function plot(art,paths) {
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 300 200');
    svg.setAttribute('aria-hidden','true');
    for(const [d,color,width] of paths) {
      const p=document.createElementNS(svg.namespaceURI,'path');
      p.setAttribute('d',d);
      p.setAttribute('stroke',color);
      p.setAttribute('stroke-width',width||1.4);
      p.setAttribute('fill','none');
      svg.append(p);
    }
    art.replaceChildren(svg);
  }
  function note(ctx,text) {return add(ctx.controls,'div',text,'work-note');}
  function check(ctx,label,action,miss) {
    return button(ctx.controls,label,()=>ctx.report(ctx.send(action).miss?miss:null));
  }
  function toggle(ctx,key,label,redraw) {
    const b=button(ctx.controls,'',()=>{ctx.send(key);refresh();redraw();});
    function refresh(){
      b.textContent=label+' · '+(ctx.f[key]?t('On','Увімк.'):t('Off','Вимк.'));
      b.setAttribute('aria-pressed',String(ctx.f[key]));
    }
    refresh();
  }
  function dial(ctx,key,label,draw,format=String) {
    const row=add(ctx.controls,'label',null,'dial');
    const caption=add(row,'span');
    const input=add(row,'input');
    input.type='range';
    [input.min,input.max]=level.ranges[key];
    input.value=ctx.f[key];
    function refresh(){
      const value=format(ctx.f[key]);
      caption.textContent=label+' · '+value;
      input.setAttribute('aria-valuetext',value);
    }
    input.oninput=()=>{ctx.send(key+input.value);refresh();draw();};
    refresh();
  }
  function mark(art,text,x,y) {
    const node=add(art,'span',text,'plate-label');
    node.style.left=x+'%';node.style.top=y+'%';
    return node;
  }
  mount('03-board',ctx=>{
    ctx.controls.classList.add('hatch-controls');
    const frame=ctx.art.parentElement;
    const slot=document.createElement('div');
    slot.className='hatch-slot';
    frame.before(slot);
    slot.append(frame);
    const {art,f}=ctx;
    note(ctx,t('Bell heard himself in the transmission. Could the antenna reproduce his voice without receiving it? Use the simulator to save two samples, speech alone and a full-strength pulse alone.',
      'Белл почув у передачі власний голос. Чи могла система відтворити його без приймача? На стенді збережіть два зразки окремо — лише голос і лише імпульс повної потужності.'));
    const meter=note(ctx,'');
    const samples=note(ctx,'');
    meter.setAttribute('role','status');
    function draw(){
      samples.textContent=(f.samples&1?'✓ ':'○ ')+t('Speech only','Лише голос')+'   ·   '+
        (f.samples&2?'✓ ':'○ ')+t('Pulse only','Лише імпульс');
      const {pulse,voice,strong}=level.output(f);
      const wire=on=>on?'#fbce83':'#4c403a';
      plot(art,[['M78 83 H150',wire(f.rx),3],['M150 83 H220',wire(f.amp),3],
        ['M78 83 V107 H220 V83',wire(!f.amp&&f.rx),2],
        ['M150 135 V83',wire(f.tape&&f.amp),3],['M220 83 V66',wire(f.tx),3]]);
      [['RX',26,41],['AMP',50,41],['TX',73,41],['REC',50,66]].forEach(a=>mark(art,...a));
      meter.textContent=[pulse?(strong?t('Pulse 100%','Імпульс 100%'):t('Pulse 12%','Імпульс 12%')):t('No pulse','Немає імпульсу'),
        voice?t('Speech detected','Виявлено голос'):t('No speech','Без голосу')].join(' · ');
    }
    for(const [key,label] of [['rx',t('RX Receiver','RX Приймач')],['amp',t('AMP Amplifier','AMP Підсилювач')],
      ['tx',t('TX Transmitter','TX Передавач')],['tape',t('REC Tape return','REC Зворотний канал')]]) toggle(ctx,key,label,draw);
    button(ctx.controls,t('Store sample','Зберегти зразок'),()=>{
      const result=ctx.send('diagnose');
      draw();
      ctx.report(!result.sample?t('Sample outside calibration limits.','Зразок поза межами калібрування.'):
        f.samples===3?null:result.sample===1?
          t('The receiver is off, yet the voice remains. Can you isolate the pulse too?','Приймач вимкнено, а голос залишився. Чи вдасться виділити сам імпульс?'):
          t('The pulses survive without the tape. Where does the voice come from?','Без магнітофона імпульси залишилися. А звідки береться голос?'));
    });
    draw();
  });
  mount('02-scope',ctx=>{
    const {art,f}=ctx;
    note(ctx,t('Cole · “I used one complete cycle as the key. Start counting after the long pause.” The flight log gives the beacon frequency. The paper strips show how far above it to tune.',
      'Коул · «Ключем я обрала один повний цикл. Починайте рахувати після довгої паузи». Частоту маяка записано в журналі. На паперових стрічках видно, наскільки вищу частоту слід обрати.'));
    const meter=note(ctx,'');
    function draw(){
      const {error,clipped,faint}=level.tuning(f);
      const paths=[];
      let path='';
      level.waveform.forEach((peak,x)=>{
        const y=(peak*9*f.gain+Math.sin(x*37)*error*4+Math.cos(x*13)*error*2)/(1+error*.3);
        path+=(x?' L':'M')+(75+x)+' '+(69-Math.max(-30,Math.min(30,y)));
      });
      paths.push([path,'#a4ffbf',1.45]);
      plot(art,paths);
      meter.textContent=error?t('Drift · ','Дрейф · ')+error+' kHz':clipped?t('Overload','Перевантаження'):faint?t('Below threshold','Нижче порога'):t('Signal locked','Сигнал стабільний');
      art.setAttribute('role','img');
      art.setAttribute('aria-label',error||clipped||faint?meter.textContent:
        t('Peaks per group after the pause','Піки в кожній групі після паузи')+' · '+level.pulses.join(', '));
    }
    dial(ctx,'frequency',t('Frequency','Частота'),draw,n=>n+' kHz');
    dial(ctx,'gain',t('Gain','Підсилення'),draw);
    check(ctx,t('Freeze cycle','Записати цикл'),'capture',t('No clean cycle recorded.','Чіткого циклу немає.'));
    draw();
  });
  mount('04-reader',ctx=>{
    const {art,f}=ctx;
    note(ctx,t('Did the pulses begin on ECHO-4? Strip A predates the first broadcast. B was recorded afterward. Align the time marks. Save what both strips share, then isolate what appeared later.',
      'Чи виникли імпульси на «ЕХО-4»? Стрічку A записали до першої передачі, B — після неї. Сумістіть часові мітки. Збережіть те, що є на обох стрічках, а тоді виділіть те, що з’явилося пізніше.'));
    const meter=note(ctx,'');
    function draw(){
      const lines=[];
      for(let i=0;i<2;i++){
        const x=i?207:87,y=91+(i?f.offset*6:0);
        const pulses=' l-12 2 32 2 -20 2'.repeat(3)+' v21 l-12 2 32 2 -20 2';
        lines.push(['M'+(x-28)+' '+y+' h10','#823923']);
        lines.push(['M'+x+' 57 V'+y+(f.filter===2&&!f.offset?'':pulses)+' V184','#3e3022']);
        if(i&&f.filter!==1) lines.push(['M'+x+' '+(y+19)+' l-8 2 16 2 -14 2 11 2 -5 2','#884733']);
      }
      plot(art,lines);
      meter.textContent='A 91 · B '+(91+6*f.offset)+' — '+(f.offset?t('Unsynchronised','Розсинхронізовано'):
        [t('Mixed tracks','Змішані доріжки'),t('Shared carrier · beacon +4 kHz','Спільна несуча · маяк +4 кГц'),t('B only · speech','Лише B · голос')][f.filter]);
    }
    const saved=note(ctx,'');
    function showCarrier(){
      saved.hidden=!f.carrierSaved;
      saved.textContent=f.carrierSaved?t('Saved · Incoming signal = beacon + 4 kHz','Збережено · Вхідний сигнал = частота маяка + 4 кГц'):'';
    }
    showCarrier();
    dial(ctx,'offset',t('Feed B','Стрічка B'),draw);
    dial(ctx,'filter',t('Filter','Фільтр'),draw,n=>[t('Raw','Без обробки'),t('Common','Спільне'),t('Difference','Різниця')][n]);
    button(ctx.controls,t('Save comparison','Зберегти порівняння'),()=>{
      const result=ctx.send('compare');
      showCarrier();
      if(result.carrier)return ctx.report(t('The pulses were already there. What changed after the first broadcast?',
        'Імпульси вже були на першій стрічці. Що змінилося після початку передачі?'));
      const errors={
        offset:t('The time marks still differ.','Часові мітки ще не збігаються.'),
        common:t('First save the frequency shared by both strips.','Спочатку збережіть спільну частоту обох стрічок.'),
        difference:t('The incoming pulses are still mixed with the new sound.','Вхідні імпульси досі змішані з новим звуком.')
      };
      ctx.report(errors[result.miss]);
    });
    draw();
  });
  mount('05-window',ctx=>{
    const {art,f}=ctx;
    note(ctx,t('Cole scratched a note beside the lamp. “If the screens go dark, the backup circuit is on the glass.” The two layers of the drawing meet at the corner crosses.',
      'Біля лампи Коул видряпала напис. «Якщо екрани згаснуть, шукайте схему резервного кола на склі». Хрестики по краях допоможуть сумістити два шари креслення.'));
    const meter=note(ctx,'');
    function draw(){
      art.replaceChildren();art.classList.toggle('lit',f.light);
      if(!f.light){meter.textContent=t('Glass dark','Скло темне');return;}
      const a=(f.angle-2)*7,b=(f.slide-3)*6;
      plot(art,[['M79 72 h14 m-7 -7 v14 M204 72 h14 m-7 -7 v14 M80 105 h34 v-15 h34','#f6d79d'],
        ['M79 72 h14 m-7 -7 v14 M204 72 h14 m-7 -7 v14 M148 90 h32 v15 h40','#8ed8eb']]);
      art.querySelector('path:last-child').setAttribute('transform','translate(0 '+b+') rotate('+a+' 148 72)');
      meter.textContent=t('Registration error · left / right ','Похибка · ліворуч / праворуч ')+(b-a)+' / '+(b+a);
      if(level.aligned(f)){
        mark(art,'RX — AUX — MON',50,51);
        add(art,'div','1 ○   2 △   3 □   4 ◇','etch');
      }
    }
    toggle(ctx,'light',t('Lamp','Лампа'),draw);
    dial(ctx,'angle',t('Tilt','Нахил'),draw);
    dial(ctx,'slide',t('Height','Висота'),draw);
    check(ctx,t('Copy etching','Зняти відбиток'),'develop',t('The engraving is incomplete.','Гравіювання неповне.'));
    draw();
  });
  const messages=[
    {name:'Arthur Bell',ukName:'Артур Белл',en:"That's my voice coming back through the amplifier. The array’s feeding back. Shut it down before we lose the relay.",
      uk:'Це мій голос повертається через підсилювач. В антенній системі зворотний зв’язок. Вимкніть її, поки ми не втратили реле.'},
    {name:'Miriam Cole',ukName:'Міріам Коул',en:'Peter, leave the spare battery connected. The relay will keep sending the signal after we leave.',
      uk:'Пітере, залиш резервну батарею підключеною. Реле передаватиме сигнал і після нашого відльоту.'}
  ];
  messages.push(
    {name:'Peter Shaw',ukName:'Пітер Шоу',en:'Main bus disconnected. I left the spare connected, as Cole asked. Last one out.',uk:'Основну шину вимкнено. Резервну батарею залишив, як просила Коул. Виходжу останнім.'},
    {name:'Evelyn Hart',ukName:'Евелін Гарт',en:'Evacuate. Peter, cut the main bus. Miriam, decide which battery goes with us. We can only carry one.',uk:'Евакуація. Пітере, вимкни основну шину. Міріам, виріши, яку батарею забрати. Можемо взяти лише одну.'});
  mount('06-deck',ctx=>{
    const {controls,f,send,report}=ctx;
    controls.classList.add('tape-controls');
    const conversation=level.pulses.map(n=>messages[level.trackNumbers.indexOf(n)]);
    const fragments=[
      t('…my own voice… shut it down…','…мій власний голос… вимкніть…'),
      t('…Peter, leave the… after we leave…','…Пітере, залиш… після нашого відльоту…'),
      t('…disconnected… last one out…','…вимкнено… виходжу останнім…'),
      t('…evacuate… we can only carry one…','…евакуація… можемо взяти лише одну…')
    ];
    note(ctx,t('Cole · “I split the last conversation into four tracks. The numbers follow the groups of peaks in one cycle.”',
      'Коул · «Я розділила останню розмову на чотири доріжки. Їхні номери відповідають кількості піків у кожній групі одного циклу».'));
    const row=add(controls,'div',null,'tape-tracks');
    const label=i=>level.trackNumbers[i]+' · '+t(messages[i].name,messages[i].ukName);
    const tracks=messages.map((_,i)=>i).sort((a,b)=>level.trackNumbers[a]-level.trackNumbers[b]);
    let current=tracks[0];
    const buttons=tracks.map(i=>{
      const b=button(row,level.trackNumbers[i]+' · '+t(messages[i].name,messages[i].ukName).split(' ').pop(),()=>show(i));
      b.setAttribute('aria-label',label(i));
      return b;
    });
    const passage=add(controls,'div',null,'transcript');
    passage.setAttribute('aria-live','polite');
    const reel=note(ctx,'');
    const append=button(controls,t('Splice','Склеїти'),()=>{send('splice'+current);refresh();});
    const undo=button(controls,t('Undo splice','Роз’єднати'),()=>{send('undo');refresh();});
    function refresh(){
      const recovered=ctx.has('archive');
      const line=m=>t(m.name,m.ukName)+' — '+t(m.en,m.uk);
      passage.textContent=recovered?conversation.map(line).join('\n\n'):
        t(messages[current].name,messages[current].ukName)+' — '+fragments[current];
      passage.classList.toggle('recovered',recovered);
      row.hidden=recovered;
      append.hidden=undo.hidden=recovered;
      if(recovered){reel.textContent=t('Conversation restored','Розмову відновлено');report(null,false);return;}
      reel.textContent=f.order.length?f.order.map(i=>level.trackNumbers[i]).join(' → '):t('Empty reel','Порожня котушка');
      append.disabled=f.order.includes(current);
      undo.disabled=!f.order.length;
      report(f.order.length===4&&!level.inSync(f)?
        t('The reel slips out of sync.','Запис втрачає синхронізацію.'):null);
    }
    function show(i){
      current=i;
      send('read'+i);
      buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===tracks[k])));
      refresh();
    }
    if(ctx.has('archive'))refresh();else show(current);
  });

  mount('07-relay',ctx=>{
    const {f,controls,art,send,has,report}=ctx;
    if(!level.ready(has)){
      note(ctx,t('The relay is transmitting. Its listening channel is disconnected. The safety lock needs the station records and a complete signal cycle before it will let us reconnect.',
        'Реле веде передачу, але канал прослуховування від’єднано. Щоб захист дозволив відновити з’єднання, потрібні записи станції та повний цикл сигналу.'));
      note(ctx,t('Records recovered · '+Object.keys(level.clues).filter(has).length+'/6',
        'Зібрано записів · '+Object.keys(level.clues).filter(has).length+'/6'));
      return;
    }
    function ending(){
      controls.replaceChildren();
      art.replaceChildren();
      const body=controls.closest('.sheet-body');
      const badge=add(body,'div',null,'feedback good');
      badge.setAttribute('role','status');
      body.prepend(badge);
      badge.textContent=LM.t('mysterySolved');
      body.scrollTop=0;
      mark(art,'ECHO-4 · RX',50,29);
      add(controls,'div',t('Miriam Cole · Final message','Міріам Коул · Останнє повідомлення'),'work-note');
      add(controls,'div',t('This is Miriam Cole. We never found out where those pulses came from. I asked Peter to leave the relay running. If we take the battery, the pattern dies here. If we leave it, someone might hear what we missed. Was it a warning? I like to think it was an invitation.',
        'Говорить Міріам Коул. Ми так і не з’ясували, звідки надходять ці імпульси. Я попросила Пітера залишити реле ввімкненим. Заберемо батарею — і тут усе стихне. Залишимо — і хтось, можливо, почує те, чого не почули ми. Це було застереження? Мені хочеться вірити, що це було запрошення.'),'transcript');
      report(LM.t(level.resolution.explanation),false);
    }
    if(f.done){ending();return;}
    note(ctx,t('The broadcast is already live. Reconnect only the listening channel. Follow the circuit on the glass and keep Bell’s voice out of the signal. The four selectors address one complete cycle.',
      'Передача вже триває. Відновіть лише канал прослуховування. Звіртеся зі схемою на склі й не дайте голосу Белла знову потрапити в сигнал. Чотири селектори задають адресу одного циклу.'));
    const glyphs=level.glyphs;
    const names=[t('Circle','Коло'),t('Triangle','Трикутник'),t('Square','Квадрат'),t('Diamond','Ромб')];
    const switches=[
      ['aux',t('Main bus','Основна шина'),t('Auxiliary relay','Допоміжне реле')],
      ['monitor',t('Amplifier','Підсилювач'),t('Direct monitor','Прямий монітор')],
      ['isolated',t('Tape connected','Стрічку під’єднано'),t('Tape isolated','Стрічку від’єднано')]
    ];
    const keys=switches.map(([key])=>button(controls,'',()=>{send(key);draw();}));
    const row=add(controls,'div',null,'selector-row');
    const wheels=f.wheels.map((_,i)=>button(row,'',()=>{send('wheel'+i);draw();}));
    function draw(){
      art.replaceChildren();
      keys.forEach((b,i)=>{
        const [key,off,on]=switches[i];
        b.textContent=f[key]?on:off;
        mark(art,f[key]?'▴':'▾',26+i*24,28);
      });
      wheels.forEach((b,i)=>{
        const n=f.wheels[i];
        b.textContent=glyphs[n];
        b.setAttribute('aria-label',(i+1)+' · '+names[n]);
        mark(art,glyphs[n],23+i*18,69);
      });
      report('');
    }
    button(controls,t('Open channel','Відкрити канал'),()=>{
      const result=send('restore');
      if(f.done) ending();
      else report(result.routeFault?t('Unstable monitor. The patch routes are marked on the glass.','Монітор нестабільний. Схему позначено на склі.'):
        t('Stable monitor. No message at this address.','Монітор стабільний. За цією адресою повідомлень немає.'));
    });
    draw();
  });
})();
