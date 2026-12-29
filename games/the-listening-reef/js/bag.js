(function(){
 const L=LM.levels['the-listening-reef'],I=L.inventory,T=LM.t;
 const tr=(en,uk)=>T({en,uk});
 function el(root,tag,cls,text){
   const e=document.createElement(tag);e.className=cls||'';e.textContent=text||'';root.append(e);return e;
 }
 function pic(root,src){
   const img=el(root,'img','bag-art');img.src=src;img.alt='';return img;
 }
 // Ten faces around a cylinder. Pulling down brings the next higher digit into view.
 function wheel(parent,label,initial,change){
   const slot=el(parent,'div','lock-wheel');
   slot.tabIndex=0;
   slot.setAttribute('role','spinbutton');
   slot.setAttribute('aria-label',label);
   slot.setAttribute('aria-valuemin','0');
   slot.setAttribute('aria-valuemax','9');
   const drum=el(slot,'div','lock-drum');
   drum.setAttribute('aria-hidden','true');
   for(let i=0;i<10;i++){
     const face=el(drum,'span','',String(i));
     face.style.transform='rotateX('+i*36+'deg) translateZ(var(--radius))';
   }
   const digit=n=>((n%10)+10)%10;
   let position=initial,drag=null,scroll=0,lastWheel=0;
   function draw(n){
     drum.style.transform='rotateX('+(-36*n)+'deg)';
   }
   function settle(n){
     const old=digit(position);
     position=n;
     slot.classList.remove('dragging');
     draw(n);
     slot.setAttribute('aria-valuenow',digit(n));
     if(digit(n)!==old)change(digit(n));
   }
   settle(initial);
   slot.onpointerdown=e=>{
     if(drag||e.button!==0)return;
     e.preventDefault();
     slot.focus({preventScroll:true});
     slot.setPointerCapture(e.pointerId);
     drag={id:e.pointerId,y:e.clientY,step:drum.offsetHeight,moved:false};
     slot.classList.add('dragging');
   };
   slot.onpointermove=e=>{
     if(e.pointerId!==drag?.id)return;
     const dy=e.clientY-drag.y;
     if(Math.abs(dy)>5)drag.moved=true;
     draw(position+dy/drag.step);
   };
   slot.onpointerup=e=>{
     if(e.pointerId!==drag?.id)return;
     const dy=e.clientY-drag.y;
     let steps=Math.round(dy/drag.step);
     if(!drag.moved&&Math.abs(dy)<=5){
       const row=(e.clientY-slot.getBoundingClientRect().top)/slot.offsetHeight;
       steps=row<1/3?1:row>2/3?-1:0;
     }else if(!steps&&Math.abs(dy)>=12)steps=Math.sign(dy);
     drag=null;
     settle(position+steps);
   };
   slot.onlostpointercapture=slot.onpointercancel=e=>{
     if(e.pointerId===drag?.id){drag=null;settle(position);}
   };
   slot.addEventListener('wheel',e=>{
     if(e.ctrlKey||!e.deltaY)return;
     e.preventDefault();
     if(drag)return;
     if(e.timeStamp-lastWheel>160)scroll=0;
     lastWheel=e.timeStamp;
     scroll+=e.deltaMode?Math.sign(e.deltaY)*48:e.deltaY;
     if(Math.abs(scroll)>=48){settle(position-Math.sign(scroll));scroll=0;}
   },{passive:false});
   slot.onkeydown=e=>{
     if(drag)return;
     const step={ArrowUp:1,ArrowDown:-1,Home:-digit(position),End:9-digit(position)}[e.key];
     if(step!==undefined)settle(position+step);
     else if(/^[0-9]$/.test(e.key))settle(position+((Number(e.key)-digit(position)+15)%10)-5);
     else return;
     e.preventDefault();
   };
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
     const stop=f.traced&&stops.includes(route.indexOf(i)), active=f.trail.includes(i);
     const b=el(board,'button',active?'lit':'',String(digits[i]));
     b.classList.toggle('checkpoint',stop);
     b.classList.toggle('head',i===f.trail.at(-1));
     if(i===90||i===9)b.classList.add('terminal');
     b.disabled=f.traced;
     b.dataset.cell=i;b.dataset.id='scope-step'+i;
     b.setAttribute('aria-label',tr('Row ','Рядок ')+(Math.floor(i/10)+1)+tr(', column ',', стовпець ')+(i%10+1)+' · '+digits[i]+(stop?tr(' · ring',' · кільце'):''));
     if(!f.traced)b.onclick=()=>run(b.dataset.id);
   }
   const readout=stops.map(i=>f.traced?digits[route[i]]:'–').join(' → ');
   el(root,'div','reef-cable',readout);
 }
 L.journalDetail=(body,{facts:f},has)=>{
   L.recordingReview(body,f,has);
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
           back.textContent=tr('Past lab · Right drawer','Минуле · Лабораторія\nПрава шухляда')+'\n'+f.chart.order.map(i=>positions[i]).join(' → ');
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
       if(id==='chart'||id==='lens'){
         pic(root,I.art[id]);
         if(I.canCombine(f,id))say(
           'The lens fits the rim of the chart. Together they could reveal the faded route. You can combine them in the backpack.',
           'Лінза точно підходить до оправи карти. Крізь неї можна буде розгледіти вицвілий маршрут. Поєднайте їх у рюкзаку.');
         else if(id==='chart')say(
           'The route fades halfway across the chart. An empty circular mount bears the words “Polarizing lens”.',
           'На півдорозі лінія маршруту зникає. На порожній круглій оправі написано «Поляризаційна лінза».');
         else say(
           'The inscription on the lens reads “For reading the survey chart”. Where did the crew keep their charts?',
           'На лінзі написано «Для читання карти експедиції». Де команда зберігала карти?');
         return;
       }
       if(!['draft','letter','message'].includes(id)){pic(root,I.art[id]);return;}
       const a=id!=='letter',b=id!=='draft';
       const holder=el(root,'div','letter-sheet');
       const paper=el(holder,'div','bag-paper');
       paper.style.backgroundImage='url('+I.art[id]+')';
       el(paper,'strong','',T(I.names[id]));
       el(paper,'p','',tr('Before the coral takes hold, '+(a?'turn the red valve':'________')+' toward '+(b?['the circle','the diamond','the star'][f.chart.valve]:'________')+'.','Поки корали не розрослися, '+(a?'поверніть червоний клапан':'________')+' до '+(b?['кола','ромба','зірки'][f.chart.valve]:'________')+'.'));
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
             L.showRecording(root,f);
             if(L.modelReady(f,has))say('Fits the model on the laboratory bench.','Підходить до моделі на столі в лабораторії.');
             else say('The model needs all nine observations, including the current after diversion.','Моделі потрібні всі дев’ять зачіпок, включно з течією після повороту клапана.');
           }
           if(selected==='viewer'){
             if(!f.courseKnown)return btn(tr('Reveal the route through the lens','Роздивитися маршрут крізь лінзу'),'reveal-course',root,true);
             course(root,f);
             say('Fits the gallery window.','Підходить до вікна галереї.');
           }
           if(selected==='message'&&!f.diverted)say('Use at the platform valve in the past.','Застосуйте біля клапана на платформі в минулому.');
         }
       }else if(['photo','draft','letter','locker'].includes(key)){
         const id=key==='photo'?I.photoId(past):key==='locker'?'lens':key;
         if(!owns(id))dispatch(key+'-take');
         item((key==='draft'||key==='letter')&&owns('message')?'message':id);
       }else if(key==='valve'){
         pic(root,L.plates.valve);
         if(f.diverted)return say('Water flows around the locker.','Вода оминає схованку.');
         if(!past)return say('Seized by rust. It used to turn freely.','Клапан заіржавів. Раніше він вільно обертався.');
         if(!owns('message'))return say('Two torn scraps of the valve instructions survive in the gallery and the old lab.','Дві частини інструкції збереглися в галереї та старій лабораторії.');
         if(!f.reading)return btn(tr('Use restored letter','Застосувати відновлений лист'),'valve-read');
         item('message');
         const row=el(root,'div','reef-row');
         L.valveMarks.forEach((v,i)=>btn(v,'valve-set'+i,row,f.setting===i));
         btn(tr('Set valve','Зафіксувати клапан'),'valve-fix');
       }else if(key==='lock'){
         if(owns('chart'))return item('chart');
         const dials=el(root,'div','drawer-dials');
         for(let i=0;i<3;i++){
           wheel(dials,tr('Dial ','Диск ')+(i+1),Number(f.dial[i]),n=>{
             dispatch('lock-dial'+i+'-'+n);
             live.textContent='';
           });
         }
         btn(tr('Open','Відкрити'),'lock-open',root,true);
       }else if(key==='scope'){
         if(!f.mounted){item('viewer');course(root,f);return btn(tr('Fit viewer','Встановити прилад'),'scope-mount');}
         if(!f.traced)say('Follow the chart one dot at a time. Tap a lit dot to go back. Finish the route to reveal three gold rings.',
           'Рухайтеся за картою по одній точці. Натисніть освітлену точку, щоб повернутися. Завершіть маршрут, щоб побачити три золоті кільця.');
         maze(root,f,run);
         if(f.traced)say('Route saved in the logbook.',
           'Маршрут збережено в журналі.');
       }else if(key.startsWith('node')){
         if(f.tape)return say('Survey loaded into the laboratory model.','Дані експедиції завантажено в лабораторну модель.');
         if(f.wired)return say('Survey recorded. The gallery holds the tape in the present.','Запис зроблено. Стрічка зберігається в галереї сьогодні.');
         if(!past)return say('The original survey switches are sealed.','Перемикачі експедиції опломбовано.');
         if(!f.traced)return say('The survey route can be traced at the gallery window in the present.','Маршрут експедиції можна простежити на вікні галереї в сьогоденні.');
         if(!I.canArm(f,has))return say('The receiver is offline.','Приймач вимкнено.');
         el(root,'div','reef-cable',f.program.split('').map(n=>f.chart.symbols[n]).join(' → '));
         if(f.aligned[+key.slice(-1)])return say('Signal held. The other receivers are still waiting.','Сигнал утримується. Решта приймачів чекають на активацію.');
         btn(tr('Arm ','Активувати ')+L.survey.symbol(f.chart,+key.slice(-1)),key+'-arm');
       }else if(key==='tape'){
         if(!f.wired)return say('Blank tape. The old platform array never completed its survey.','Стрічка порожня. Приймачі платформи не завершили дослідження в минулому.');
         if(!f.tape&&!I.canRecover(f,has))return say('The survey uses Costa’s key from the laboratory wall cabinet during the expedition.','Для розшифрування запису потрібен ключ Кости з настінної шафки в лабораторії часів експедиції.');
         if(!f.tape)return btn(tr('Recover historical survey','Відновити запис експедиції'),'tape-recover');
         pic(root,L.clues.map.image);
         el(root,'p','',T(L.clues.map.text));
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
