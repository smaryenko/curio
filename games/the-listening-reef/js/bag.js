(function(){
 const L=LM.levels['the-listening-reef'],I=L.inventory,T=LM.t;
 const tr=(en,uk)=>T({en,uk});
 function el(root,tag,cls,text){
   const e=document.createElement(tag);e.className=cls||'';e.textContent=text||'';root.append(e);return e;
 }
 function pic(root,src){
   const img=el(root,'img','bag-art');img.src=src;img.alt='';return img;
 }
 function course(parent,f){
   const box=el(parent,'div','chart-course');
   el(box,'small','',tr('Chart · steps from the lower left','Карта · кроки знизу ліворуч'));
   el(box,'strong','',L.survey.guide(f.chart));
 }
 function maze(root,f,run){
   const {digits,route}=f.chart,stops=L.survey.stops;
   course(root,f);
   const board=el(root,'div','chart-board');
   const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
   svg.setAttribute('viewBox','0 0 100 100');board.append(svg);
   const line=document.createElementNS(ns,'polyline');
   line.setAttribute('points',f.trail.map(i=>[5+i%10*10,5+Math.floor(i/10)*10].join(',')).join(' '));
   svg.append(line);
   for(let i=0;i<100;i++){
     const stop=stops.includes(route.indexOf(i)), active=f.trail.includes(i);
     const b=el(board,'button',active?'lit':'',String(digits[i]));
     b.classList.toggle('checkpoint',stop);
     b.classList.toggle('head',i===f.trail.at(-1));
     if(i===90||i===9)b.classList.add('terminal');
     b.disabled=f.traced;
     b.dataset.cell=i;b.dataset.id='scope-step'+i;
     b.setAttribute('aria-label',tr('Row ','Рядок ')+(Math.floor(i/10)+1)+tr(', column ',', стовпець ')+(i%10+1)+' · '+digits[i]+(stop?tr(' · ring',' · кільце'):''));
     if(!f.traced)b.onclick=()=>run(b.dataset.id);
   }
   const readout=stops.map(i=>i<f.trail.length?digits[route[i]]:'–').join(' → ');
   el(root,'div','reef-cable',readout);
 }
 L.journalDetail=(body,{facts:f})=>{
   if(!f.traced)return;
   const details=el(body,'details','reef-route');
   el(details,'summary','',tr('Survey route','Маршрут дослідження')+' · '+f.chart.receiverOrder.split('').join(' → '));
   maze(details,f);
 };
 L.closeups.plan.mount=(body,f)=>{
   const plate=el(body,'div','station-key');
   f.chart.symbols.forEach((symbol,n)=>{
     const cell=el(plate,'div');
     el(cell,'strong','',symbol);
     el(cell,'span','',String(n));
   });
 };
 for(const key of ['inventory',...I.keys]) for(const era of key==='inventory'?['']:['past','present']){
   const past=era==='past',title=era?L.objects.find(o=>o.id===key).name:I.title;
   L.closeups[era?key+'-'+era:key]={title,content:()=>({}),mount(body,f,dispatch,has){
     const live=el(body,'p','reef-caption'+(key==='scope'?' course-status':''));live.setAttribute('aria-live','polite');
     const root=el(body,'div','bag-panel');
     let selected,combine=false,drag=null;
     const owns=id=>I.found(f,id);
     function run(id){
       const r=dispatch(id);
       if(!r)return;
       if(id.startsWith('scope-step')&&r.message){live.textContent=T(r.message);return;}
       if(r.item&&key!=='inventory') return LM.ui.sheets.close();
       live.textContent=T(r.message)||(r.fresh?.length?T(L.clues[r.fresh[0]].title):'');
       if(r.item){selected=r.item;combine=false;}
       render();
       root.querySelector('[data-id="'+id+'"]')?.focus({preventScroll:true});
     }
     function btn(label,id,parent=root,active=false){
       const b=el(parent,'button','btn'+(active?' primary':''),label);
       if(typeof id==='string') b.dataset.id=id;
       b.onclick=typeof id==='function'?id:()=>run(id);
       return b;
     }
     const say=(en,uk)=>el(root,'p','',tr(en,uk));
     function item(id){
       if(id==='photo'||id==='oldPhoto'){
         const frame=el(root,'div','crew-print');
         const print=el(frame,'div','crew-sides');
         const front=el(print,'div','crew-front');
         pic(front,I.art.photo).alt=T(I.names[id]);
         const back=el(print,'div','bag-paper');
         if(id==='photo'){
           f.chart.badges.forEach((s,i)=>{const badge=el(front,'span','',s);badge.style.left=[27,50,73][i]+'%';});
           back.setAttribute('role','img');
           back.classList.add('faded');
           back.setAttribute('aria-label',tr('Seawater has washed the writing away.','Морська вода розмила напис.'));
         }else{
           const positions=[tr('Left','Ліворуч'),tr('Centre','Центр'),tr('Right','Праворуч')];
           back.textContent=tr('Lab · Chart drawer','Лабораторія · Шухляда з картою')+'\n'+f.chart.order.map(i=>positions[i]).join(' → ');
         }
         back.setAttribute('aria-hidden','true');
         const turn=btn(tr('Turn over','Перевернути'),()=>{
           const flipped=print.classList.toggle('turned');
           front.setAttribute('aria-hidden',String(flipped));
           back.setAttribute('aria-hidden',String(!flipped));
           turn.setAttribute('aria-pressed',String(flipped));
         });
         turn.setAttribute('aria-pressed','false');
         return;
       }
       if(!['draft','letter','message'].includes(id)){pic(root,I.art[id]);return;}
       const a=id!=='letter',b=id!=='draft';
       const holder=el(root,'div','letter-sheet');
       const paper=el(holder,'div','bag-paper');
       paper.style.backgroundImage='url('+I.art[id]+')';
       el(paper,'strong','',T(I.names[id]));
       el(paper,'p','',tr('Before the coral takes hold, '+(a?'turn the red valve':'________')+' toward '+(b?'the star':'________')+'.','Поки корали не розрослися, '+(a?'поверніть червоний клапан':'________')+' до '+(b?'зірки':'________')+'.'));
       el(paper,'p','',tr((b?'The lens':'________')+' is in '+(a?'the reef locker.':'________.'),(b?'Лінза':'________')+' лежить '+(a?'у підводній схованці.':'________.')));
     }
     function render(){
       root.replaceChildren();
       if(key==='inventory'){
         if(!f.bag.length)return say('Your backpack is empty. Items travel between periods.','Рюкзак порожній. Предмети подорожують між періодами.');
         if(combine)say('Choose the second item.','Виберіть другий предмет.');
         const grid=el(root,'div','bag-grid');
         for(const id of f.bag){
           const tile=btn('',()=>{
             if(combine&&id!==selected)return run('join-'+selected+'-'+id);
             selected=id;combine=false;live.textContent='';render();
           },grid,selected===id);
           pic(tile,I.art[id]);
           el(tile,'span','',T(I.names[id]));
         }
         if(selected){
           if(I.canCombine(f,selected))btn(combine?tr('Cancel','Скасувати'):tr('Combine','Поєднати'),()=>{combine=!combine;render();});
           item(selected);
           if(selected==='cartridge'){
             L.showRecording(root);
             if(L.modelReady(f,has))say('Fits the model on the laboratory bench.','Підходить до моделі на столі в лабораторії.');
             else say('The model needs all nine observations, including the current after diversion.','Моделі потрібні всі дев’ять зачіпок, включно з течією після повороту клапана.');
           }
           if(selected==='chart')say('The fine lines fade out. A polarizing lens could reveal them.','Тонкі лінії зникають. Поляризаційна лінза допоможе їх побачити.');
           if(selected==='viewer'){
             course(root,f);
             say('Fits the gallery window.','Підходить до вікна галереї.');
           }
           if(selected==='message'&&!f.diverted)say('Use at the platform valve in the past.','Застосуйте біля клапана на платформі в минулому.');
         }
       }else if(['photo','draft','letter'].includes(key)){
         item(key==='photo'?I.photoId(past):key);btn(tr('Take','Взяти'),key+'-take');
       }else if(key==='valve'){
         pic(root,L.plates.valve);
         if(f.diverted)return say('Water flows around the locker.','Вода оминає схованку.');
         if(!past)return say('Seized by rust. It used to turn freely.','Клапан заіржавів. Раніше він вільно обертався.');
         if(!owns('message'))return say('Two torn scraps of the valve instructions survive in the gallery and the old lab.','Дві частини інструкції збереглися в галереї та старій лабораторії.');
         if(!f.reading)return btn(tr('Use restored letter','Застосувати відновлений лист'),'valve-read');
         item('message');
         const row=el(root,'div','reef-row');
         ['●','◆','✦'].forEach((v,i)=>btn(v,'valve-set'+i,row,f.setting===i));
         btn(tr('Set valve','Зафіксувати клапан'),'valve-fix');
       }else if(key==='locker'){
         pic(root,L.plates[past||f.diverted?'locker-exposed':'locker-covered']);
         if(past)return say('The crew will store the lens here after the expedition.','Після експедиції команда залишить тут лінзу.');
         if(!f.diverted)return say('Coral has grown across the latch.','Корали закрили засув.');
         if(!owns('lens'))btn(tr('Take polarizing lens','Взяти поляризаційну лінзу'),'locker-take');
       }else if(key==='lock'){
         const dials=el(root,'div','drawer-dials');
         for(let i=0;i<3;i++){
           const dial=el(dials,'select');
           dial.setAttribute('aria-label',tr('Dial ','Диск ')+(i+1));
           for(let n=0;n<10;n++)dial.add(new Option(String(n),String(n)));
           dial.value=f.dial[i];
           dial.onchange=()=>{
             dispatch('lock-dial'+i+'-'+dial.value);
             live.textContent='';
           };
         }
         btn(tr('Open','Відкрити'),'lock-open',root,true);
       }else if(key==='scope'){
         if(!f.mounted){item('viewer');course(root,f);return btn(tr('Fit viewer','Встановити прилад'),'scope-mount');}
         if(!f.traced)say('Follow the chart one dot at a time. Tap a lit dot to go back. Read the three gold rings in order.',
           'Рухайтеся за картою по одній точці. Натисніть освітлену точку, щоб повернутися. Прочитайте цифри в трьох золотих кільцях за порядком.');
         maze(root,f,run);
         if(f.traced)say('Route saved in the logbook. Use Costa’s key to turn each digit into a receiver symbol.',
           'Маршрут збережено в журналі. За ключем Кости знайдіть символ приймача для кожної цифри.');
       }else if(key.startsWith('node')){
         if(f.tape)return say('Survey loaded into the laboratory model.','Дані експедиції завантажено в лабораторну модель.');
         if(f.wired)return say('Survey recorded. The gallery holds the tape in the present.','Запис зроблено. Стрічка зберігається в галереї сьогодні.');
         if(!past)return say('The original survey switches are sealed.','Перемикачі експедиції опломбовано.');
         if(!f.traced)return say('The survey route can be traced at the gallery window in the present.','Маршрут експедиції можна простежити на вікні галереї в сьогоденні.');
         if(!I.canArm(f,has))return say('The receivers have symbols, but the route has digits. Costa kept the key in the old laboratory’s wall cabinet.','На приймачах символи, а на маршруті цифри. Коста зберігала ключ у настінній шафці лабораторії в минулому.');
         el(root,'div','reef-cable',f.program.split('').map(n=>f.chart.symbols[n]).join(' → '));
         if(f.aligned[+key.slice(-1)])return say('Signal held. The other receivers are still waiting.','Сигнал утримується. Решта приймачів чекають на активацію.');
         btn(tr('Arm ','Активувати ')+L.survey.symbol(f.chart,+key.slice(-1)),key+'-arm');
       }else if(key==='tape'){
         if(!f.wired)return say('Blank tape. The old platform array never completed its survey.','Стрічка порожня. Приймачі платформи не завершили дослідження в минулому.');
         if(!f.tape&&!I.canRecover(f,has))return say('The survey uses Costa’s key from the laboratory wall cabinet during the expedition.','Для розшифрування запису потрібен ключ Кости з настінної шафки в лабораторії часів експедиції.');
         if(!f.tape)return btn(tr('Recover historical survey','Відновити запис експедиції'),'tape-recover');
         pic(root,L.clues.map.image);say('The survey shows an open passage connecting all three chambers. The map is loaded into the reef model.','Відкритий прохід сполучає всі три камери. Карту завантажено в модель рифу.');
       }
     }
     root.onpointerdown=e=>{
       const b=e.target.closest('[data-cell]');
       if(!b||f.traced||drag!==null)return;
       drag=e.pointerId;root.setPointerCapture(drag);run(b.dataset.id);
     };
     root.onpointermove=e=>{
       if(e.pointerId!==drag||f.traced)return;
       const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-cell]');
       if(b&&root.contains(b)&&+b.dataset.cell!==f.trail.at(-1)){
         const cell=+b.dataset.cell,tail=f.trail.at(-1);
         // A quick drag can cross several dots between pointer events.
         const step=cell%10===tail%10?10:Math.floor(cell/10)===Math.floor(tail/10)?1:0;
         if(step&&!f.trail.includes(cell)){
           const delta=step*Math.sign(cell-tail);
           for(let n=tail+delta;!f.traced;n+=delta){
             run('scope-step'+n);
             if(n===cell||f.trail.at(-1)!==n)break;
           }
         }else run(b.dataset.id);
       }
     };
     root.onlostpointercapture=()=>{drag=null;};
     render();
   }};
 }
})();
