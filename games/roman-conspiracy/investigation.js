LM.romanInvestigation=function({state,t,save,hud,dialog,places,rest}){
  const {reportDay,rewards}=LM.romanRun;
  const p=state.puzzle,d=p.draft;
  const {g,has,address,missing,canReport,answer}=LM.romanRun.rules(state);
  const {marks,markNames,markedText,bid,records}=LM.romanRecords(t,g,p);
  const $=id=>document.getElementById(id);
  function page(title,text,buttons=[],face='',exhibit=null){
    const body=document.createElement('div');
    body.className='caseText';
    if(face) {
      const portrait=new Image(76,88);
      portrait.src='assets/'+face+'-face.webp';
      portrait.alt='';
      const line=document.createElement('div');
      line.className='line';
      line.setAttribute('aria-live','polite');
      line.textContent=text;
      body.append(portrait,line);
    }else body.append(markedText(text));
    if(exhibit?.classList.contains('evidenceArt'))body.prepend(exhibit);
    else if(exhibit)body.append(exhibit);
    dialog(title,body,buttons);
  }
  // Older saves kept the copied slips in a temporary journal shortcut.
  if(p.copiedSlips){
    if(!has('split')&&!has('slips'))p.cards.push('slips');
    p.balanceSeen=true;
    delete p.copiedSlips;
    save();
  }
  // Only reactivate an inspected object when its use actually changes.
  function reopen(location,...ids){
    const place=places.find(v=>v.id===location);
    for(const obj of place.objects)if(ids.includes(obj.id))delete state.seen[obj.key];
    if(state.inside&&state.id===location)hud();
  }
  function file(id){
    if(has(id))return;
    if(id==='split'&&has('slips'))p.cards[p.cards.indexOf('slips')]='split';
    else p.cards.push(id);
    if(id==='julia'&&!has('shelf'))reopen('archive','case');
    if(id==='cassian'&&!has('split'))reopen('warehouse','slips','scale');
    if((id==='slips'||id==='shelf')&&!has('split'))reopen('warehouse','scale');
    if((id==='gardener'||id==='split')&&!has('garden'))reopen('garden','tablet');
    if(id==='garden')reopen('warehouse','bundles');
    if((id==='garden'||id==='reply'||id==='porter')&&address()&&!has('wrap'))reopen('residence','wrapper');
    if(id==='wrap')reopen('residence','chest');
    if(id==='book')reopen('residence','fees');
    save();count();
  }
  function read(id,buttons=[]){
    file(id);
    const [title,source,text]=records[id];
    const actions=buttons.slice();
    if((id==='split'||id==='garden')&&!has('porter')&&!has('reply')&&state.discoveries['warehouse.object']){
      actions.unshift([t('Porter’s note','Записка носія'),()=>read('porter')]);
    }
    if(id==='shelf'&&has('slips')&&p.balanceSeen&&has('cassian'))actions.unshift([t('Compare copied slips','Звірити копії накладних'),()=>scales()]);
    if(id==='split'&&p.copiedTablet&&!has('garden'))actions.unshift([t('Compare copied accounts','Звірити копії рахунків'),tablet]);
    const image={shelf:'parcel',scope:'seal',late:'ledger',split:'balance',porter:'slip',reply:'letter',garden:'tablet',wrap:'parcel',book:'ledger',fees:'coins',objection:'letter',denial:'slip'}[id];
    page(places.find(x=>x.id===source).name+' · '+title,text,actions,'',image?LM.romanExhibits.art(image):null);
  }
  function count(){
    $('btn-hint').hidden=p.solved;
    $('clue-count').textContent=p.cards.length;
    $('clue-count').hidden=!p.cards.length;
    $('btn-journal').title=$('btn-journal').ariaLabel=LM.t('journal')+' · '+p.cards.length+'/16';
    $('report').hidden=!state.inside||state.id!=='magistrate';
    $('report').disabled=!p.solved&&!canReport();
    $('report').textContent=$('report').disabled?t('Report from Day '+reportDay,'Звіт із '+reportDay+'-го дня'):p.solved?t('Outcome','Підсумок'):t('Give your account','Доповісти Елію');
  }
  const board=(...args)=>LM.romanExhibits.board(...args);
  const symbol=m=>marks[m];
  const joins=['◆',symbol(g.shell),symbol(g.insert),symbol(g.other),'✚'];
  function restoreOrder(){
    if(has('scope'))return read('scope');
    const order=d.sealPieces??g.sealPieces.slice();
    let first=null;
    const el=LM.ui.el,clue=el('div',{class:'evidenceBoard'});
    const row=el('div',{class:'sealPieces'});
    const status=el('div',{role:'status',class:'evidenceStatus'});
    const prompt=t('The four scorched pieces carry a single seal. Swap two at a time to join the matching edges and recover the terms of the order.',
      'На чотирьох обгорілих клаптиках одна печатка. Міняй їх місцями попарно, щоб з’єднати однакові знаки на краях і відновити текст наказу.');
    clue.append(el('p',null,prompt),row,status);
    function paint(){
      for(const [i,button] of Array.from(row.children).entries()){
        const piece=order[i];
        button.setAttribute('aria-pressed',String(first===i));
        button.firstChild.style.left=(-100*piece)+'%';
        button.lastChild.textContent=joins[piece]+' '+joins[piece+1];
        button.ariaLabel=t('Piece ','Частина ')+(i+1)+' · '+button.lastChild.textContent;
      }
      status.textContent=first===null?t('Start with ◆ on the left. Finish with ✚ on the right.','Ліворуч має бути ◆, праворуч ✚.'):t('Select a second piece to swap.','Обери другу частину для обміну.');
    }
    order.forEach((_,i)=>{
      const button=el('button');
      button.append(LM.romanExhibits.art('seal'),el('strong'));
      button.onclick=()=>{
        if(first===null)first=i;
        else{
          [order[first],order[i]]=[order[i],order[first]];
          first=null;
          d.sealPieces=order;save();
        }
        paint();
        if(order.every((piece,index)=>piece===index)){
          delete d.sealPieces;
          file('scope');
          row.classList.add('joined');
          for(const piece of row.children)piece.disabled=true;
          status.replaceChildren(el('button',{class:'primary',on:()=>read('scope')},t('Read the restored order','Прочитати наказ')));
        }
      };
      row.append(button);
    });
    paint();
    dialog(t('The torn order','Розірваний наказ')+' · № '+g.serial,clue,[]);
  }
  function chronology(){
    if(has('late'))return read('late');
    const el=LM.ui.el;
    const entries=[
      ['jars',t('Oil','Олія')],['letter',t('Courier','Кур’єр')],['seal',t('Seal','Печатка')],
      ['tablet',t('Closing','Закриття')],['ledger',t('Register','Книга')]
    ];
    const clues=[
      t('The oil arrived before the Archive seal was returned. One entry separates them.',
        'Між доставкою олії та поверненням печатки архіву один запис. Олію доставили раніше.'),
      t('Two entries separate the courier’s signature from the later entry for the register.',
        'Між підписом кур’єра й пізнішим записом про видачу книги є ще два записи.'),
      t('The clerk could only sign the daybook shut once the office seal was back.',
        'Писар міг підписати закриття журналу лише після повернення печатки архіву.')
    ];
    const board=el('div',{class:'evidenceBoard daybook'});
    const notes=el('ul');
    for(const text of clues)notes.append(el('li',null,text));
    const row=el('div',{class:'timeline'});
    const status=el('div',{role:'status',class:'evidenceStatus'});
    const order=d.daybook??[];
    const undo=el('button',{on:()=>{order.pop();update();}},t('Undo','Назад'));
    const verify=el('button',{class:'primary',on:()=>{
      const [oil,courier,seal,closing,book]=entries.map((_,i)=>order.indexOf(i));
      const failed=[seal-oil===2,book-courier===3,seal<closing].indexOf(false);
      if(failed<0){delete d.daybook;read('late');return;}
      notes.children[failed].classList.add('conflict');
      status.textContent=t('One witness disagrees. Check the highlighted note.','Є розбіжність. Перевір виділену примітку.');
    }},t('Check sequence','Звірити порядок'));
    const actions=el('div',{class:'timelineActions'});
    actions.append(undo,verify);
    board.append(el('p',null,t(
      'The daybook cites order № '+g.serial+'. Rain blurred five numbers. Use the attached statements to tap the entries in the order they were written.',
      'У журналі посилаються на наказ № '+g.serial+'. Дощ розмив п’ять номерів. За прикріпленими свідченнями натисни записи в порядку внесення.')),notes,row,status,actions);
    const layout=[3,0,4,2,1];
    const shift=g.serial%5;
    layout.push(...layout.splice(0,shift));
    for(const id of layout){
      const [art,name]=entries[id];
      const card=el('button',{on:()=>{
        const i=order.indexOf(id);
        if(i<0)order.push(id);else order.splice(i,1);
        update();
      }});
      card.append(el('strong'),LM.romanExhibits.art(art),el('span',null,name));
      row.append(card);
    }
    function update(){
      for(const note of notes.children)note.classList.remove('conflict');
      layout.forEach((id,i)=>{
        const card=row.children[i],at=order.indexOf(id);
        card.firstChild.textContent=at<0?'—':'№ '+(g.closing-2+at);
        card.setAttribute('aria-pressed',String(at>=0));
      });
      status.textContent=order.map(id=>entries[id][1]).join(' → ')||t('First entry · № ','Перший запис · № ')+(g.closing-2);
      undo.disabled=!order.length;
      verify.disabled=order.length!==5;
      d.daybook=order;save();
    }
    update();
    dialog(t('The rain-stained daybook','Залитий дощем журнал'),board,[]);
  }
  // The desk, journal and balance all use the same four signed figures.
  const net=[...g.slips.map(([weight])=>weight),g.load+2];
  const ids=[0,1,2];ids.splice(g.serial%4,0,3);
  function slipCards(pick){
    return ids.map((i,col)=>{
      const tare=1+(g.closing+col)%4;
      const weight=n=>n+' '+t(n===1?'libra':'librae',n===1?'фунт':n<5?'фунти':'фунтів');
      return {art:'slip',weights:[
        [t('Total weight','Загальна вага'),weight(net[i]+tare)],
        [t('Empty crate','Порожній ящик'),weight(tare)]
      ],
        pick:pick?()=>pick(i):null};
    });
  }
  function dispatchSlips(){
    if(!has('split'))file('slips');
    const caption=t('Total weight includes the crate. Subtract the empty crate to find the cargo weight.',
      'Загальна вага включає ящик. Відніми вагу порожнього ящика, щоб визначити вагу вантажу.')+
      (has('cassian')||has('split')?'':t('\n\nCassian signed all four slips. How many belong to the Archive shipment?',
        '\n\nКассій підписав усі чотири накладні. Скільки з них стосуються вантажу з архіву?'));
    const clue=board('slip',caption,slipCards());
    const actions=[];
    if(has('split')){
      const result=LM.ui.el('p',{class:'caseText'});
      result.append(markedText(records.split[2]));clue.append(result);
      if(!has('porter')&&!has('reply'))actions.push([t('Porter’s note','Записка носія'),()=>read('porter')]);
      if(p.copiedTablet&&!has('garden'))actions.push([t('Villa accounts','Рахунки вілли'),tablet]);
    }else if(has('cassian')){
      if(p.balanceSeen&&has('shelf'))actions.push([t('Weigh loads','Зважити вантажі'),scales]);
      else clue.lastChild.textContent=has('shelf')?
        t('The beam of the balance bears the same signature.','На коромислі терезів той самий підпис.'):
        t('The original weight was on the case at the Archive.','Початкова вага вказана на футлярі в архіві.');
    }
    dialog(records.slips[0],clue,actions);
  }
  function scales(){
    if(has('split'))return read('split');
    if(!p.balanceSeen){p.balanceSeen=true;save();}
    if(!has('slips'))return page(t('Balance','Терези'),t(
      'Three ears of wheat are stamped into the beam. A brass weight on the desk pins down four slips. I’ll need those figures.',
      'На коромислі викарбувано три колоски. Бронзова гиря на столі притискає чотири накладні. Мені потрібні ті числа.'),[],'',LM.romanExhibits.art('balance'));
    if(!has('cassian'))return page(t('Balance','Терези'),t(
      'How many crates carried the Archive shipment? Cassian signed the slips. I’ll ask him.',
      'У скількох ящиках везли вантаж з архіву? Накладні підписав Кассій. Запитаю в нього.'));
    if(!has('shelf'))return page(t('Balance','Терези'),t(
      'I have the outgoing weights. The original weight should be on the case at the Archive.',
      'Маю вагу відправлень. Початкова вага має бути на футлярі в архіві.'));
    const target=g.empty+g.load;
    const clue=board('balance',t('Case with book','Футляр із книгою')+' · '+target+t(' librae',' фунтів')+'\n'+
      t('Find the two shipments that account for it. Subtract the crates first.',
        'Знайди два відправлення з цією сумарною вагою. Спершу відніми вагу ящиків.'),
      slipCards(i=>{
        const selected=d.slips||[];
        d.slips=selected.includes(i)?selected.filter(v=>v!==i):selected.slice(-1).concat(i);
        save();update();
      }));
    const status=clue.lastChild;
    function update(){
      const selected=d.slips||[];
      clue.querySelectorAll('button').forEach((b,col)=>b.setAttribute('aria-pressed',String(selected.includes(ids[col]))));
      status.textContent=selected.length+t(' of 2 slips selected',' з 2 накладних обрано');
    }
    function weigh(){
      const selected=d.slips||[];
      if(selected.length!==2){status.textContent=t('Choose two slips.','Обери дві накладні.');return;}
      const total=selected.reduce((sum,i)=>sum+net[i],0);
      if(total===target){read('split');return;}
      status.textContent=t('Too heavy by ','Зайва вага · ')+(total-target)+t(' librae.',' фунтів.');
    }
    update();
    const actions=LM.ui.el('div',{class:'timelineActions'});
    actions.append(LM.ui.el('button',{class:'primary',on:weigh},t('Weigh loads','Зважити вантажі')));
    clue.append(actions);
    dialog(t('Balance the shipment','Зваж відправлення'),clue,[]);
  }
  const puzzles=LM.romanDeductions({t,g,d,save,dialog,read,marks,markNames,markedText,bid});
  function tablet(){
    if(has('garden'))return read('garden');
    p.copiedTablet=true;save();
    if(!has('gardener'))return page(t('Water stains','Сліди води'),t(
      'The ink has run. Someone has been watering the roses over the open accounts. The gardener must remember what was on those carts.',
      'Чорнило розпливлося. Хтось поливав троянди над відкритою табличкою. Садівник має пам’ятати, що везли на возах.'));
    if(!has('split'))return page(t('Villa accounts','Рахунки вілли'),t(
      'I copied the tablet. I still need the parcel mark from Cassian’s signed slips.',
      'Я переписав табличку. Бракує знака пакунка з підписаних накладних Кассія.'));
    puzzles.villa();
  }
  function reply(index){
    const r=p.replies[index];
    r.open=true;save();
    if(r.branch===g.insert) file('reply');
    const destination=r.branch===g.insert?records.reply[2]:r.branch===-1?t('Received by Julia at the Archive.','Отримала Юлія в Архіві.'):r.branch===g.other?t('Received at the oil shop.','Отримано в крамниці олії.'):t('Received at the basket stall.','Отримано в крамниці кошиків.');
    page(t('Receipt · Day ','Розписка · День ')+r.day,destination,[]);
  }
  const branchName=m=>m===-1?t('Returned case','Повернений футляр'):marks[m];
  function receipts(){
    const list=LM.ui.el('select',{'aria-label':t('Courier receipts','Розписки кур’єра')});
    p.replies.forEach((r,i)=>list.append(LM.ui.el('option',{value:i},(i+1)+' · '+t('Day ','День ')+r.day+' · '+branchName(r.branch))));
    list.selectedIndex=p.replies.length-1;
    dialog(t('Courier receipts','Розписки кур’єра'),list,[[t('Open receipt','Відкрити розписку'),()=>reply(list.selectedIndex)]]);
  }
  function dispatch(){
    const history=p.replies.length?[[t('Receipts','Розписки'),receipts]]:[];
    if(!has('garden'))return page(t('Dispatch desk','Відправлення'),t('Felix delivers replies to whoever holds the goods. The gardener keeps a forwarding tablet by the villa pool.','Фелікс відносить відповіді тому, у кого зараз товар. Садівник тримає табличку біля басейну на віллі.'));
    const send=branch=>{
      if(!state.inside||state.id!=='warehouse')return;
      if(!p.replies.length&&!state.points)return rest(dispatch);
      if(!p.replies.length)state.points--;
      p.replies.push({branch,day:state.day,open:false});save();hud();
      page(t('A sealed reply','Запечатана відповідь'),t('Felix takes the slip. A recipient opens the door and stamps it. Felix returns with the folded slip.','Фелікс забирає записку. Одержувач відчиняє двері та ставить печатку. Фелікс повертається зі складеною запискою.'),[[t('Open receipt','Розгорнути розписку'),()=>reply(p.replies.length-1),true]],'',LM.romanExhibits.courier());
    };
    const clue=board('letter',t('Felix will bring back the current holder’s stamp. Which mark will lead him to the steward?','Фелікс принесе відбиток печатки теперішнього одержувача. Який знак приведе його до управителя?'),
      [-1,...g.accounts].map(m=>({
        art:m===-1?'seal':'letter',code:m===-1?'':symbol(m),label:m===-1?branchName(m):'',name:m===-1?branchName(m):markNames[m],
        pick:()=>page(branchName(m),m===-1?t('The case went to Julia. A reply should reach the archive.','Футляр отримала Юлія. Відповідь має дійти до архіву.'):t('The current holder of this account’s goods should sign the reply.','Розписатися має той, у кого зараз товар за цим рахунком.'),
          [[t('Send','Надіслати')+(p.replies.length?t(' · Free',' · Безкоштовно'):' (−1)'),()=>send(m),true,'confirm']])
      })));
    dialog(t('Send a blank reply','Надіслати порожню відповідь'),clue,history);
  }
  function packet(){
    if(!address())return page(t('Steward','Управитель'),t('“Show me the merchant’s slips and the villa account. For the handover, I’ll accept the porter’s signed note or a receipt with my stamp.”','«Покажи накладні купця й рахунок вілли. Для підтвердження передачі підійде записка з підписом носія або розписка з моєю печаткою».'));
    if(has('wrap'))return read('wrap');
    puzzles.lock();
  }
  function fees(){
    if(has('fees'))return read('fees');
    if(!has('book'))return page(t('Private payments','Приватні платежі'),t(
      'Five deposits, two contracts. If I can find Cassian’s lot in the register, I can separate his payments.',
      'П’ять внесків за два підряди. Якщо знайду лот Кассія в книзі, зможу відокремити його платежі.'));
    puzzles.payments();
  }
  function shelf(){
    if(has('shelf')||has('julia'))return read('shelf');
    page(t('The tied case','Перев’язаний футляр'),t(
      'Julia resealed the strap after opening the case this morning. A burnt scrap is caught beneath it.\n\nJulia signed across the knot. I need her here when I break it.',
      'Відкривши футляр уранці, Юлія знову опечатала ремінець. Під ним обгорілий клаптик.\n\nНа вузлі підпис Юлії. Розв’язувати його слід у її присутності.'));
  }
  const targets={
    'visit-D1.accounts':()=>read('objection'),
    'archive.case':shelf,
    'visit-C1.wax':restoreOrder,'visit-D1.coffer':chronology,
    'warehouse.scale':scales,'warehouse.slips':dispatchSlips,
    'warehouse.packing':()=>read('porter'),'warehouse.bundles':dispatch,
    'garden.tablet':tablet,'residence.wrapper':packet,
    'residence.chest':()=>has('wrap')?read('book'):page(t('Chest','Скриня'),t('The steward keeps the key. He wants proof that the clasp on the wrapping fits the sender’s tag.','Ключ в управителя. Він вимагає довести, що застібка на обгортці відповідає бирці відправника.')),
    'residence.fees':fees,'residence.lamp':()=>read('denial'),'tavern.message':()=>read('felix')
  };
  const questions=t('What did the senator’s seal authorise?\nHow could the archive sign for a return while the book was missing?\nWho ordered its removal, and why?',
    'Що дозволяла печатка сенатора?\nЯк архів міг підтвердити повернення, якщо книга зникла?\nХто наказав її забрати й навіщо?');
  const aelius=t('Aelius','Елій');
  const marcus=t('Marcus','Марк');
  const coins={gold:t('gold aureus','золотий ауреус'),silver:t('silver denarius','срібний денарій'),bronze:t('bronze as','бронзовий ас')};
  const intro=[
    [aelius,t("Come in, Marcus. I have a job for you. Last night Julia signed for the return of the grain register at the Archive. At dawn she opened the case. Empty.","Заходь, Марку. Маю для тебе справу. Учора ввечері Юлія розписалася в архіві за повернення книги обліку зерна. На світанку відкрила футляр. Порожній.")],
    [marcus,t("I know that nick in Senator Valerius’s seal. But all you have is a torn stub. Who says the order covered the book?","Впізнаю зазубрину на печатці сенатора Валерія. Але тут тільки відірваний корінець. Хто сказав, що наказ стосувався книги?")],
    [aelius,t("The Archive daybook does. Julia sealed the case strap this morning to preserve what she found. Ask her to break that seal for you. I need three answers.","Так записано в журналі архіву. Юлія вранці опечатала ремінець футляра, щоб зберегти знахідку. Попроси її зняти печатку. Мені потрібні три відповіді.")],
    [aelius,questions],
    [aelius,t('See those four dots under Day? Each morning you get 4 investigation points. Travelling costs 1, inspecting a place costs 1, and talking to someone for the first time costs 1.',
      'Бачиш чотири крапки біля дня? Щоранку маєш 4 очки розслідування. На дорогу йде 1 очко, на огляд місця — 1, на першу розмову з людиною — ще 1.')],
    [marcus,t('One point to reach the Archive, one to speak with Julia and one to search the shelves. That leaves me one.',
      'Очко на дорогу до архіву, одне на розмову з Юлією й одне на огляд полиць. Лишається ще одне.')],
    [aelius,t('Exactly. One search covers every object. You can look again or repeat a conversation for free, even at zero. Choose Day to rest. Tomorrow you start with 4 again. Unused points don’t carry over.',
      'Саме так. Один огляд охоплює всі предмети. Переглядай їх і повторюй розмови безкоштовно навіть за нуля очок. Натисни «День», щоб відпочити. Вранці знову матимеш 4 очки. Залишок не переноситься.')],
    [marcus,t('And my fee? Last time you paid me in olives.','А як щодо винагороди? Минулого разу ти розрахувався оливками.')],
    [aelius,t('Fine olives, too. I’ll hear your report from the fourth day, Marcus. Close the case on the fourth or fifth day and I’ll pay you a '+coins.gold+'.',
      'І то добірними! Марку, я прийму твій звіт із четвертого дня. Розкриєш справу на четвертий чи п’ятий день — отримаєш '+coins.gold+'.')],
    [aelius,t('On the sixth or seventh day, a '+coins.silver+'. On the eighth or ninth, a '+coins.bronze+'. From the tenth day I can’t offer a fee, but I’ll still hear you. Julia’s waiting at the Archive.',
      'На шостий чи сьомий день — '+coins.silver+'. На восьмий чи дев’ятий — '+coins.bronze+'. З десятого дня винагороди вже не буде, але я все одно вислухаю тебе. Юлія чекає в архіві.')]
  ];
  let stopBriefing;
  function briefing(){
    page(aelius,intro[0][1],[],'aelius');
    $('pager').hidden=false;
    const body=$('detail').firstElementChild;
    const stop=LM.romanPages({
      line:body.querySelector('.line'),lines:intro.map(pair=>pair[1]),
      prev:$('prevLine'),next:$('nextLine'),counter:$('pageCount'),t,
      speaker(index){
        const speaker=intro[index][0];
        $('heading').textContent=speaker;
        body.querySelector('img').src='assets/'+(speaker===marcus?'marcus':'aelius')+'-face.webp';
      },
      finish(){p.briefed=true;delete p.introPage;save();if(!backToJournal())$('caseSheet').close();}
    });
    if(journalPosition)stopBriefing=stop;
    else $('caseSheet').addEventListener('close',stop,{once:true});
  }
  $('caseSheet').addEventListener('keydown',e=>{
    if($('pager').hidden)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      $(e.key==='ArrowLeft'?'prevLine':'nextLine').click();
    }
  });
  const clues={
    cassian:[t('Who stamped the grain weight?','Чия печатка на гирі?'),t('Look for the merchant whose name is beneath the wheat.','Чиє ім’я під колосками?'),t('Speak to Cassian at Cassian’s Grain Stores.','Поговори з Кассієм у його зерносховищі.')],
    julia:[t('Who signed for the case?','Хто розписався за футляр?'),t('Julia secured the tag with her own seal.','Юлія опечатала бирку власною печаткою.'),t('Speak to Julia at the Archive.','Поговори з Юлією в архіві.')],
    gardener:[t('Who loaded the carts?','Хто вантажив вози?'),t('Water ruined the accounts. Who tends the roses?','Вода змила записи. Хто доглядає троянди?'),t('Speak to the gardener at the Garden Villa.','Поговори із садівником на віллі.')],
    shelf:[t('Who signed for the return?','Хто розписався за повернення?'),t('Julia checked a case. What was under its strap?','Юлія перевірила футляр. Що під ременем?'),t('B3 · Archive. Examine the empty case.','B3 · Архів. Оглянь порожній футляр.')],
    scope:[t('What did the seal cover?','Що засвідчувала печатка?'),t('Look for red wax beside the Temple lamp.','Шукай червоний віск біля храмової лампи.'),joins.join(' → ')],
    late:[t('Where does the Treasury keep the closing sheets?','Де у скарбниці зберігають аркуші закриття?'),t('The courier can only be first or second. Try fitting the oil and seal around him.','Кур’єр може бути лише першим або другим. Де тоді олія й печатка?'),t('Treasury · Oil → Courier → Seal → Closing → Register','Скарбниця · Олія → Кур’єр → Печатка → Закриття → Книга')],
    split:[t('Which two loads account for the original weight?','Які два вантажі разом дають початкову вагу?'),t('Subtract the crate from each weight before adding the loads.','Відніми вагу кожного ящика, тоді додай вантажі.'),t('The two net weights are ','Вага без ящиків — ')+g.empty+t(' and ',' і ')+g.load],
    garden:[t('Which cargo could pass through the east gate?','Який вантаж міг пройти через східну браму?'),t('Place the oil first. The baskets cannot go east.','Спершу розмісти олію. Кошики не їхали на схід.'),t('Kitchen · oil / Market · baskets / East · packing','Кухня · олія / Ринок · кошики / Схід · пакування')+'\n'+[g.other,g.shell,g.insert].map(symbol).join('   /   ')],
    address:[t('Who saw the handover?','Хто бачив передачу?'),t('The porter’s note is with the dispatch slips. A stamped reply also proves custody.','Записка носія лежить із накладними. Розписка з печаткою теж підтвердить, у кого пакунок.'),t('Journal → Dispatch slips → Porter’s note.','Журнал → Накладні → Записка носія.')],
    wrap:[t('Which marks belong outside?','Які знаки мають бути скраю?'),t('The parcel mark sits between the two tag cuts.','Знак пакунка має бути між вирізами бирки.'),t('From the reset position, press I + II once, II + III twice, III + I ','Після скидання натисни I + II раз, II + III двічі, III + I ')+(g.serial%2?t('twice.','двічі.'):t('once.','раз.'))],
    book:[t('What was stored inside?','Що було всередині?'),t('The steward opened a chest.','Управитель відкрив скриню.'),t('D3 · inspect the chest.','D3 · оглянь скриню.')],
    fees:[t('Did the clerk keep everything?','Чи все залишив собі писар?'),t('Add the change to the recorded fee.','Додай решту до плати в книзі.'),t('Take the largest deposit and the two smallest.','Візьми найбільший внесок і два найменші.')],
    objection:[t('Who wanted an audit?','Хто вимагав перевірки?'),t('Where are disputed awards filed? Look at the margin of the register.','Де зберігають оскаржені рішення? Поглянь на поля книги.'),t('B2 · Treasury. Inspect the public accounts behind the bronze grille.','B2 · Скарбниця. Оглянь державні рахунки за бронзовою решіткою.')],
    report:[questions,t('Reread the signed order and the matching slips.','Перечитай підписаний наказ і накладні.'),t('Return to Aelius in A1 and give your account.','Повернись до Елія в A1 і доповідай.')]
  };
  function hint(i=0){
    const need=missing()||'report';
    const list=need==='split'&&!has('slips')?[
      t('Where did Cassian sign for those crates?','Де Кассій розписався за ті ящики?'),
      t('A weight on the desk holds the papers down.','На столі папери притиснуті гирею.'),
      t('A2 · Inspect Dispatch slips, then the Balance.','A2 · Оглянь накладні, а потім терези.')
    ]:clues[need];
    page(t('Hint','Підказка')+' · '+(i+1)+'/3',list[i],[...(i<2?[[t('Another hint','Ще підказка'),()=>hint(i+1)]]:[])]);
  }
  function terms(){
    const note=t('Julia sealed the empty case at the Archive. Something caught beneath the strap may identify the order.\n\nAelius will hear my report from the fourth day. He pays when I close the case.','Юлія опечатала порожній футляр в архіві. Знахідка під ремінцем може допомогти впізнати наказ.\n\nЕлій прийме мій звіт із четвертого дня. Винагороду отримаю, коли розкрию справу.');
    const unpaid=rewards[rewards.length-1][1]+1;
    const rates=rewards.map(([first,last,metal])=>t('Days ','Дні ')+first+'–'+last+' · '+coins[metal])
      .concat(t('Day '+unpaid+' or later · no fee','З '+unpaid+'-го дня · без винагороди')).join('\n');
    page(t('My assignment','Моє доручення'),questions+'\n\n'+note+'\n\n'+rates,[]);
  }
  function dailyRules(){
    page(t('Four points each day','Чотири очки на день'),t(
      'Each dot under Day is one point. Every morning starts with 4.\n\n1 · Travel to another district\n1 · First inspection of a place, including every object and puzzle\n1 · First conversation with a resident\n1 · First courier dispatch\n\nRe-entering the same place, reviewing clues and repeating conversations are free. Choose Day to rest. Unused points expire.\n\nReporting to Aelius is free. A mistake costs 1 point and restarts the exchange. At zero, a mistake leaves 3 points the next morning.',
      'Кожна крапка під написом «День» — одне очко. Щоранку маєш 4.\n\n1 · Переїзд до іншого кварталу\n1 · Перший огляд місця з усіма предметами й задачами\n1 · Перша розмова з мешканцем\n1 · Перше відправлення кур’єра\n\nПовторний вхід на місці, перегляд знахідок і повторні розмови безкоштовні. Натисни «День», щоб відпочити. Залишок згорає.\n\nЗвіт Елію безкоштовний. Помилка коштує 1 очко й повертає до першої репліки. Якщо очок немає, після помилки наступного ранку залишиться 3.'),[]);
  }
  let journalPosition=null,turning=false;
  async function flipPage(reverse,swap){
    const sheet=$('caseSheet'),page=$('sheetPage');
    if(!page.animate||matchMedia('(prefers-reduced-motion: reduce)').matches){swap();return;}
    const turn=turning=new AbortController();
    const animate=async (from,to,duration,easing)=>{
      const animation=page.animate([face(from),face(to)],{duration,easing});
      turn.signal.addEventListener('abort',()=>animation.cancel(),{once:true});
      await animation.finished.catch(()=>{});
    };
    sheet.classList.add('turning');
    const direction=reverse?-1:1;
    const face=angle=>({
      transform:'perspective(1200px) rotateY('+angle*direction+'deg)',
      filter:'brightness('+(angle?0.68:1)+')'
    });
    try{
      // Accelerate into the edge-on swap and ease the new face into place.
      await animate(0,-90,210,'cubic-bezier(.45,0,.8,.55)');
      if(turn.signal.aborted)return;
      swap();
      await animate(90,0,230,'cubic-bezier(.2,.45,.55,1)');
    }finally{
      if(turning===turn){
        sheet.classList.remove('turning');
        turning=false;
      }
    }
  }
  function openEntry(run,selector){
    if(turning)return;
    const sheet=$('caseSheet');
    journalPosition={scroll:sheet.scrollTop,selector};
    function reveal(){
      sheet.setAttribute('data-journal-child','');
      $('close').title=$('close').ariaLabel=t('Back to journal','До журналу');
      $('close').textContent=t('← Back','← Назад');
      run();
      if($('pager').hidden)$('close').focus({preventScroll:true});
    }
    // Keep the frame still while the contents turn over, including on nested pages.
    sheet.style.setProperty('--journal-height',sheet.offsetHeight+'px');
    sheet.style.setProperty('--journal-width',sheet.offsetWidth+'px');
    sheet.classList.add('journalFrame');
    flipPage(false,reveal);
  }
  function resetJournal(){
    const sheet=$('caseSheet');
    journalPosition=null;
    stopBriefing?.();stopBriefing=null;
    sheet.removeAttribute('data-journal-child');
    $('close').textContent='×';
    $('close').title=$('close').ariaLabel=LM.t('close');
    sheet.classList.remove('journalFrame');
    sheet.style.removeProperty('--journal-height');
    sheet.style.removeProperty('--journal-width');
  }
  function leaveJournal(){
    if(!turning&&!journalPosition)return;
    if(turning)turning.abort();
    turning=false;
    $('caseSheet').classList.remove('turning');
    resetJournal();
  }
  function backToJournal(){
    if(turning)return true;
    if(!journalPosition)return false;
    const {selector,scroll}=journalPosition;
    const sheet=$('caseSheet');
    function restore(){
      resetJournal();
      journal();
      sheet.scrollTop=scroll;
      (sheet.querySelector(selector)||$('close')).focus({preventScroll:true});
    }
    flipPage(true,restore);
    return true;
  }
  function journal(){
    const grid=document.createElement('div');
    grid.className='caseGrid';
    for(let i=0;i<16;i++){
      const id=p.cards[i],cell=document.createElement(id?'button':'span');
      if(id){
        const slips=id==='slips'||id==='split';
        const [title,source]=records[slips?'slips':id];
        cell.textContent=title;
        cell.title=title+' · '+places.find(v=>v.id===source).name;
        cell.onclick=()=>openEntry(slips?dispatchSlips:()=>read(id),'.caseGrid button:nth-child('+(i+1)+')');
      }else cell.setAttribute('aria-hidden','true');
      grid.append(cell);
    }
    const actions=[];
    function add(label,title,icon,run){actions.push({label,title,icon,run});}
    add(t('Case','Справа'),t('Assignment & fee','Завдання й плата'),'slips',terms);
    add(t('Points','Очки'),t('Daily points','Очки на день'),'info',dailyRules);
    add(t('Briefing','Вступ'),t('Opening conversation with Aelius','Вступна розмова з Елієм'),'book',briefing);
    if(p.solved)add(t('Outcome','Підсумок'),t('Read the outcome','Перечитати підсумок'),'check',ending);
    if(p.copiedTablet&&!has('garden'))add(t('Accounts','Рахунки'),t('Copied villa accounts','Копії рахунків вілли'),'accounts',tablet);
    if(p.replies.length)add(t('Courier','Кур’єр'),t('Courier receipts','Розписки кур’єра'),'mail',receipts);
    dialog($('btn-journal').title,grid,actions.map(a=>[a.label,()=>openEntry(a.run,'[data-entry='+a.icon+']')]));
    const paths={
      slips:'M8 3h12v15H8z M4 7v14h12 M11 8h6 M11 12h4',
      accounts:'M4 3h16v18H4z M4 9h16 M4 15h16 M13 9v12',
      mail:'M3 5h18v14H3z M3 6l9 7 9-7'
    };
    actions.forEach(({title,icon,label},i)=>{
      const button=$('options').children[i];
      button.dataset.entry=icon;
      button.title=button.ariaLabel=title;
      button.innerHTML=paths[icon] ? '<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="'+paths[icon]+'"/></svg>' : LM.ui.icon(icon);
      button.append(LM.ui.el('span',null,label));
    });
  }
  const beats=[
    [t('I have the withdrawal here. Shall I write that Senator Valerius authorised the removal of the register?','Ось запис про видачу. Писати, що сенатор Валерій дозволив забрати книгу?'),
      [t('His seal covered empty cases. The line about the book came after closing.','Печатка стосувалася порожніх футлярів. Книгу вписали після закриття.'),
       t('Someone copied Valerius’s seal to pass off a new order as his.','Хтось підробив печатку Валерія й видав новий наказ за його власний.'),
       t('The late entry was valid. The seal covered the book as well as the case.','Пізній запис законний. Печатка стосувалася і книги, і футляра.')],
      ['',t('The Temple copy has the same nick in the seal as my stub. How does a forgery explain both?', 'На храмовій копії та сама зазубрина, що й на моєму корінці. Як підробка пояснює обидві?'),t('That explains when the clerk wrote it. What did Valerius actually permit?', 'Це пояснює час запису. А що саме дозволив Валерій?')]],
    [t('Julia’s signature is plain enough. I’ll put down that the book was safely back on its shelf by nightfall.','Підпис Юлії добре видно. Запишу, що до вечора книга вже була на полиці.'),
      [t('Julia signed for the case. The weights put the book in the parcel bound for the villa.','Юлія розписалася за футляр. За вагою книга була в пакунку для вілли.'),
       t('The book arrived intact. Someone took it from the shelf before Julia came back at dawn.','Книгу повернули цілою. Хтось забрав її з полиці до приходу Юлії на світанку.'),
       t('Cassian sent a lighter case with a different brand and kept the original with the book inside.','Кассій надіслав легший футляр з іншим клеймом, а справжній залишив разом із книгою.')],
      ['',t('Then why was it already so light when it left Cassian’s Grain Stores?','Чому ж футляр був таким легким ще в зерносховищі Кассія?'),t('The brand matches Julia’s receipt and the cuts match the original tag.','Клеймо збігається з квитанцією Юлії, а вирізи — з первісною биркою.')]],
    [t('That leaves Cassian. Three contracts at stake and his name on both slips. Shall I name him as the man who gave the order?','Лишається Кассій. На кону три підряди, на обох накладних його ім’я. Записати, що він віддав наказ?'),
      [t('Marcellus ordered the split. He hid the bribe from the audit and held the book for the unpaid half.','Наказ дав Марцелл. Він приховав хабар від перевірки й тримав книгу до виплати другої половини.'),
       t('Cassian ordered it to save his contracts. Marcellus collected a fee for storage at his house.','Наказ дав Кассій, щоб зберегти підряди. Марцелл узяв плату за зберігання книги у своєму домі.'),
       t('Valerius ordered it for the audit. Marcellus kept the book safe while the payments were checked.','Валерій наказав забрати книгу для перевірки. Марцелл зберігав її, поки звіряли платежі.')],
      ['',t('Then why did Marcellus tell Cassian where to send the book?','Тоді чому Марцелл вказав Кассію, куди відіслати книгу?'),t('Why would an audit depend on a private payment?','Чому перевірка залежала б від приватної оплати?')]]
  ];
  function warning(){
    return t('A mistake costs one point and restarts all three lines.','Помилка коштує одне очко й повертає до першої репліки.')+
      (!state.points?t('\nTomorrow you’d start with three points.','\nТоді завтра матимеш три очки.'):'\n'+state.points+' → '+(state.points-1));
  }
  function report(){
    if(!state.inside||state.id!=='magistrate')return;
    if(p.solved)return ending();
    if(!canReport())return;
    if(missing())return page(aelius,clues[missing()][0]+'\n\n'+t('I need evidence for that before I can file the report.','Перш ніж подати звіт, я мушу мати докази.'),[[LM.t('hints'),()=>hint()]],'aelius');
    if(p.error)return feedback();
    page(aelius,t('Pull up a stool, Marcus. I’ll read the report aloud. Stop me if I get a detail wrong. Once we agree on all three points, I’ll put my seal to it.','Сідай, Марку. Я прочитаю звіт уголос. Якщо десь помилюся, зупини мене. Щойно узгодимо всі три пункти, я поставлю печатку.')+'\n\n'+warning(),
      [[p.prefix?t('Resume account','Продовжити звіт'):t('Begin final conversation','Почати фінальну розмову'),exchange,true]],'aelius');
  }
  function feedback(){
    const [beat,choice]=p.error;
    page(aelius,beats[beat][2][choice]+'\n\n'+t('Checking that cost one point. Start again from the seal.','Перевірка коштувала одне очко. Почнімо з печатки.'),
      [[t('Retry','Ще раз'),()=>{delete p.error;save();exchange();},true],...(p.errors>=2?[[t('Hint','Підказка'),()=>read(['scope','split','fees'][beat])]]:[])],'aelius');
  }
  function exchange(){
    const beat=p.prefix,[line,options]=beats[beat];
    const transition=['',t('Aelius smooths the wax with the blunt end of his stylus.','Елій розгладжує віск тупим кінцем стилоса.'),t('Aelius lays the two slips side by side.','Елій кладе накладні поруч.')][beat];
    page(aelius+' · '+(beat+1)+'/3',(transition?transition+'\n\n':'')+'“'+line+'”',[...g.speech[beat].map(i=>[options[i],()=>{
      page(t('Marcus','Марк'),'“'+options[i]+'”\n\n'+warning(),[
        [t('Say this','Сказати'),()=>{
          if(p.prefix!==beat||p.solved||p.error)return;
          answer(beat,i);save();hud();
          if(p.solved)ending();else if(p.error)feedback();else exchange();
        },true,'confirm'],[t('Reconsider','Передумати'),exchange]],'marcus');
    }])],'aelius');
    $('options').classList.add('statements');
  }
  function ending(){
    const observed=id=>(p.atClosing||p.cards).includes(id);
    const body=document.createElement('div');
    body.className='caseText';
    if(p.coin){
      const coin=document.createElement('span');
      coin.className='award '+p.coin;coin.setAttribute('aria-hidden','true');body.append(coin,coins[p.coin]+' · ');
    }
    body.append(t('Day ','День ')+p.day+'\n\n'+[
      p.coin?t('Aelius takes a coin from his purse and slides it across the desk. “I kept my word, Marcus. No olives this time.”','Елій кладе перед тобою монету. «Я дотримав слова, Марку. Цього разу без оливок».'):t('Aelius folds the empty purse. “The fee is gone, Marcus. I owe you a better supper than olives.”','Елій складає порожній гаманець. «На винагороду нічого не лишилося, Марку. Але бачив би ти обличчя Юлії, коли я повернув книгу».'),

      t('“Valerius was the man who asked for the audit,” Aelius says. “Someone copied the number from his order for empty cases into the daybook after closing. That made him look like the man who took the book.”','«Сам Валерій вимагав перевірки, — каже Елій. — Після закриття хтось вписав до журналу номер його наказу про порожні футляри. От і вийшло, ніби книгу забрав сам сенатор».'),
      t('Julia signed for a familiar case without lifting the lid. Cassian’s own weights show it was already empty when it left his stores. The other load went through the villa to Marcellus’s steward.','Юлія впізнала футляр і розписалася, не піднявши кришки. За накладними Кассія футляр виїхав із зерносховища вже порожнім. Другий вантаж через віллу потрапив до управителя Марцелла.'),
      observed('porter')&&t('The porter put Felix at the villa with the parcel. Nothing shows he knew what was inside.','Носій бачив Фелікса з пакунком на віллі. Немає доказів, що він знав про вміст.'),
      observed('reply')&&t('The reply established who held the parcel when Marcus asked. It could not identify the original courier.','Розписка засвідчила, у кого був пакунок на час запиту Марка. Вона не доводить, хто ніс його спочатку.'),
      t('The receipts prove that Marcellus had already taken half his fee for awarding Cassian the contract. His own letter explains the rest. Hiding the register delayed the audit and gave him leverage over Cassian.\n\nAelius strikes Julia’s name from the list of suspects. When he hands her the register, she puts down her lamp and takes it with both hands.','Квитанції доводять, що Марцелл уже взяв половину хабаря за підряд Кассія. Його лист пояснює решту. Сховавши книгу, він затримав перевірку й отримав засіб тиску на Кассія.\n\nЕлій викреслює Юлію зі списку підозрюваних. Коли він простягає їй книгу, вона ставить лампу й бере книгу обома руками.'),
      t('“They expected us to follow the seal. You followed the book.”','«Вони думали, що ми підемо за печаткою. А ти пішов за книгою».')
    ].filter(Boolean).join('\n\n'));
    dialog(t('Case closed','Справу закрито'),body,[[t('Return to Curio','До Curio'),()=>location.href='../../index.html',true]]);
  }
  function inspect(object){
    const open=targets[state.id+'.'+object.id];
    if(open)return open();
    page(places.find(place=>place.id===state.id).name+' · '+object.name,object.text);
  }
  function heard(){
    const id={archive:'julia',warehouse:'cassian',garden:'gardener'}[state.id];
    if(!id||has(id))return;
    file(id);
  }
  $('btn-journal').onclick=journal;
  $('btn-hint').onclick=()=>page(LM.t('hints'),LM.t('hintsIntro'),[[LM.t('showHint'),()=>hint(),true]]);
  $('report').onclick=report;
  return {count,inspect,heard,briefing,ending,backToJournal,leaveJournal};
};
