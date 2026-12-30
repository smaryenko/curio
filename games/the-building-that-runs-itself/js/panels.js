(function(){
  'use strict';
  const L=LM.levels['the-building-that-runs-itself'],{art,t,inventory:I,closeups,clues,quarters}=L,T=LM.t;
  const tr=(en,uk)=>T(t(en,uk));
  const item=k=>k==='pendant'?art(k):'assets/'+k+'.png';
  function el(root,tag,cls,text){
    const n=document.createElement(tag);
    n.className=cls||'';
    if(text)n.textContent=text;
    root.append(n);
    return n;
  }
  function picture(root,src,cls,alt=''){
    const img=el(root,'img',cls);
    img.alt=alt; img.src=src;
    return img;
  }
  function position(n,x,y,w){
    Object.assign(n.style,{left:x+'%',top:y+'%',width:w+'%'});
    return n;
  }
  // Keep the entire rosette in its own SVG when the panel redraws.
  const rosette=`<svg viewBox="0 0 200 200" aria-hidden="true">
    <g><circle cx="100" cy="100" r="98" fill="url(#rim)" stroke="#ffda91"/><circle cx="100" cy="100" r="94" fill="none" stroke="#764113" stroke-dasharray="1 2" stroke-width="5"/><circle cx="100" cy="100" r="88" fill="#042a25" stroke="#512e14" stroke-width="3"/><circle cx="100" cy="100" r="86" fill="none" stroke="#ffe0a2"/>
<path d="M96 8h8M96 192h8" stroke="#57300e" stroke-width="3"/></g>
<g class="leaf"><path d="M100 22C92 61 60 91 60 132Q60 170 100 178Q140 170 140 132C140 91 108 61 100 22Z" fill="url(#gold)" stroke="#fdd389" stroke-width="2"/>
<path d="M100 89Q98 78 87 69M100 118Q97 101 77 91M100 142Q95 124 66 116M100 162Q91 146 66 139" fill="none" stroke="#74400f" stroke-width="2"/><path transform="translate(200 0) scale(-1 1)" d="M100 89Q98 78 87 69M100 118Q97 101 77 91M100 142Q95 124 66 116M100 162Q91 146 66 139" fill="none" stroke="#74400f" stroke-width="2"/><path d="M100 31V175" stroke="#ffdf90" stroke-width="2"/></g>
    <circle cx="100" cy="100" r="9" stroke="#492707" stroke-width="2" fill="url(#pin)"/>
  </svg>`;
  closeups.marks.content=()=>({});
  closeups.marks.mount=(body,f)=>{
    const sheet=el(body,'figure','manual-page');
    const page=el(sheet,'div','manual-diagram');
    picture(page,art('manual'),'');
    page.setAttribute('role','img');
    page.setAttribute('aria-label',T(clues.marks.observation({facts:f}).text));
    f.plan.demand.forEach((value,i)=>{
      position(el(page,'span','',String(value)),[24.2,51.3,78.4][i],55.9,14);
    });
    el(sheet,'figcaption','',tr('Target machine levels for relay release','Цільові показники машин для розблокування реле'));
  };
  function mount(key){
    return (body,f,dispatch,has)=>{
      const host=el(body,'section','instrument');
      if(key!=='inventory')host.classList.add('puzzle');
      let last={},archive=false,overview=false,expanded=false;
      function draw(){
        const focus=document.activeElement?.dataset?.command;
        const scroll=body.scrollTop;
        host.replaceChildren();
        const p=f.plan;
        function button(root,cmd,label,cls='btn'){
          const b=el(root,'button',cls,label);
          b.type='button';
          b.dataset.command=cmd;
          b.onclick=()=>{
            if(cmd==='compare'){archive=!archive;last={};}
            else if(cmd==='more')expanded=!expanded;
            else if(cmd==='resume')overview=false;
            else {
              last=dispatch(cmd)||{};
              if(cmd.startsWith('petal'))last.turn=Number(cmd.slice(5));
              overview=!!last.overview;

            }
            draw();
            if(cmd==='more'&&expanded)host.querySelector('.notes')?.scrollIntoView({block:'start'});
            else if(last.note)host.querySelector('[role="status"]')?.scrollIntoView({block:'nearest'});
          };
          return b;
        }
        const text=(line,cls='')=>el(host,'p',cls,line);
        const row=()=>el(host,'div','actions');
        const base=(name,cls='')=>{
          const box=el(host,'div','mechanism '+cls);
          box.style.backgroundImage='url("'+art(name)+'")';
          return box;
        };
        function control(box,cmd,label,x,y,w,cls=''){
          const b=position(button(box,cmd,'','part '+cls),x,y,w);
          b.setAttribute('aria-label',label);
          b.title=label;
          return b;
        }
        function recall(){
          const relevant={
            power:['marks','order'],water:['supply'],repair:['drive','sizes'],
            life:['calendar','plants'],main:['alignment'],photo:['engraving']
          };
          const known=relevant[key].filter(k=>has(k));
          const measured=key==='power'&&f.testing&&f.readings.some(Boolean);
          if(!known.length&&!measured)return;
          button(host,'more',tr('Field notes','Нотатки')+(expanded?' −':' +'),'btn notes');
          if(!expanded)return;
          if(measured){
            const lines=f.readings.flatMap((sample,id)=>{
              if(!sample)return [];
              const room=T(L.scenes[L.machineRooms[id]].name);
              return [room+' · '+T(L.machines[id])+' '+sample.level+' / 9  (+'+sample.offset+')'];
            });
            text(tr('Last measured at the indicated dial setting','Останні виміри за вказаної поправки')+'\n'+lines.join('\n'),'entry measurements');
          }
          for(const k of known)text(T(clues[k].observation({facts:f}).text),'entry');
        }
        function result(){
          if(!last.item)return;
          const box=el(host,'div','prize');
          picture(box,item(last.item),'token');
          el(box,'strong','',T(I.names[last.item])+' · '+T(I.added));
        }
        if(key==='inventory'){
          if(!f.bag.length)text(tr('Your backpack is empty.','Рюкзак порожній.'));
          for(const k of f.bag){
            const r=el(host,'div','prize');
            picture(r,item(k),'token');
            el(r,'strong','',T(I.names[k]));
          }
          return;
        }
        if(overview){
          picture(host,art(L.phases[f.stage]),'awakening',T(L.objective(null,{scene:'building',stage:f.stage})));
          text(f.stage===1?tr('The pumps start. The trolley runs empty. Behind the glass, the core stays dark.','Насоси запрацювали. Візок їде порожній. За склом ядро залишається темним.'):
            tr('The trolley carries vegetables upstairs. A hot meal waits at the table.','Візок везе овочі нагору. На столі чекає гарячий обід.'));
          button(host,'resume',f.stage===1?tr('Inspect the starter again','Знову оглянути механізм'):tr('Read Mara’s message','Прочитати повідомлення Мари'),'btn primary block');
          return;
        }
        if(key==='photo'){
          const open=f.found.includes('pendant');
          const box=base(!f.flipped?'photo-front':open?'photo-compartment':'photo-back');
          if(!f.flipped)text(tr('Five staff members. Mara, second from the right, wears a teal flower.','П’ятеро працівників. У Мари, другої праворуч, кулон у формі бірюзової квітки.'));
          else if(open){
            if(last.item)position(picture(box,item('pendant'),'inset'),49.6,46,43);
            text(tr('A velvet recess under the cover held Mara’s pendant.','У заглибині під кришкою лежав кулон Мари.'));
            result();
          }else{
            f.petals.forEach((v,i)=>{
              const a=i*2*Math.PI/5;
              const b=control(box,'petal'+i,tr('Petal ','Пелюстка ')+(i+1)+' '+L.arrows[v],
                49.6+14.1*Math.sin(a),49.1-18.8*Math.cos(a),15.7,'rosette');
              b.innerHTML=rosette;
              const leaf=b.querySelector('.leaf');
              leaf.style.transform='rotate('+v*90+'deg)';
              if(last.turn===i&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
                leaf.animate([{transform:'rotate('+(v-1)*90+'deg)'},{transform:leaf.style.transform}],240);
            });
            text(tr('Each tip turns a quarter turn. The backing has a seam.','Кожне вістря обертається на чверть кола. На звороті є шов.'));
          }
          button(host,'flip',tr('Turn frame over','Перевернути рамку'),'btn block');
          recall();
        }else if(key==='main'){
          const box=base('main-lock');
          // Socket bounds in the 1448 × 1086 close-up, including the bevel.
          const sockets=[
            [334,115,382,382], [728,115,382,382],
            [329,506,389,384], [727,506,382,384]
          ];
          if(f.installed.length===4)el(box,'div','starter-backing');
          quarters.forEach((k,i)=>{
            const fitted=f.installed.includes(k),[left,top,w,h]=sockets[i];
            const label=T(I.names[k])+(fitted?' '+L.arrows[f.angles[i]]:'');
            const b=control(box,'piece'+i,label,(left+w/2)/14.48,(top+h/2)/10.86,w/14.48,'slot');
            b.style.height=h/10.86+'%';
            b.disabled=!!f.stage||(!fitted&&!f.bag.includes(k));
            if(fitted||!b.disabled){
              picture(b,item(k),fitted?'fitted':'ghost');
              if(fitted&&!f.stage)position(el(b,'span','pointer',L.arrows[f.angles[i]]),i%2?16:84,i<2?27:73,22);
            }
          });
          if(!f.stage){
            const ready=f.installed.length===4;
            text(ready?tr('Tap each quarter to turn its pointer.','Торкніться чверті, щоб повернути покажчик.'):
              tr('Four departments, four safety keys. Tap a faint piece to fit it.','Чотири відділи, чотири ключі. Торкніться напівпрозорої деталі, щоб вставити її.')+' '+f.installed.length+'/4');
            if(ready){
              const label=tr('Pull the lever','Потягнути важіль');
              control(box,'start',label,90,39,16);
              button(host,'start',label,'btn primary block');
            }
            recall();
          }else if(!f.revealed){
            const cap=tr('Lift the loose cap','Підняти рухому кришку');
            control(box,'reveal',cap,50,46,14,'loose');
            text(tr('The rim turns, but the center clicks and slips.','Обід обертається, а центр клацає й прокручується.'));
            button(host,'reveal',cap,'btn primary block');
          }else{
            position(picture(box,art('center-socket'),'inset'),50,46,24);
            if(f.stage===1){
              p.petals.forEach((value,i)=>{
                const a=i*2*Math.PI/5;
                position(el(box,'span','engraved',L.arrows[value]),50+17*Math.sin(a),46-22.67*Math.cos(a),8.5);
              });
              text(T(clues.engraving.observation({facts:f}).text),'entry');
              if(f.bag.includes('pendant')){
                const label=tr('Insert the pendant','Вставити кулон');
                control(box,'restore',label,50,46,20);
                button(host,'restore',label,'btn primary block');
              }
            }else{
              position(picture(box,art('pendant'),'inset'),50,46,19);
              text(T(L.resolution.epilogue),'entry');
              text(T(L.resolution.explanation));
              if(!f.choice){
                const r=row();
                button(r,'quiet',tr('Keep watch quietly','Залишити тихе чергування'));
                button(r,'welcome',tr('Light the welcome path','Освітити шлях до входу'),'btn primary');
              }else text(f.choice==='quiet'?tr('The house keeps watch in silence.','Дім тихо чекає.'):tr('The entrance lights lead the way home.','Вогні при вході показують шлях додому.'));
            }
          }
        }else{
          const won=f.found.includes(key);
          if(key==='power'){
            const box=base('energy-lock');
            f.switches.forEach((value,i)=>{
              const label=T(L.dialRoom(p,i));
              const b=control(box,'switch'+i,label+' +'+value,20.45+i*29.5,39.7,24,'breaker');
              b.disabled=!f.testing||won;
              el(b,'strong','',label);
              el(b,'span','trim','+'+value);
              b.style.setProperty('--angle',value*36+'deg');
            });
            text(won?tr('Safe load confirmed. The relay releases the energy key.','Навантаження безпечне. Реле віддає ключ енергії.'):
              tr('The relay is open.','Реле розімкнене.'));
            if(!won&&!f.testing)button(row(),'startTest',tr('Start test','Почати перевірку'),'btn primary');
          }
          if(key==='life'){
            if(won||!has('calendar')){
              const cabinet=base('inspection-cabinet');
              if(won)picture(cabinet,art('greenhouse'),'filed-photo');
              text(won?tr('All three catches opened. The life key is free.','Усі три засуви відкрито. Ключ життя вільний.'):
                tr('Three catches secure the drawer. The last inspection photograph is missing.',
                'Шухляду тримають три засуви. Бракує світлини з останнього огляду.'));
            }else{
              const box=base('greenhouse','comparison');
              if(!archive){
                const layer=el(box,'canvas','details');
                layer.width=1448;layer.height=1086;
                L.drawChanges(layer.getContext('2d'),f);
                const miss=button(box,'unchanged','','miss');
                miss.tabIndex=-1;
                miss.setAttribute('aria-label',tr('Check area','Перевірити ділянку'));
                L.details.forEach(({x,y,name},i)=>{
                  const hit=control(box,'change'+i,T(name),x/14.48,y/10.86,i===0||i===6?15:13,'detail');
                  hit.removeAttribute('title');
                  if(f.changes.includes(i)){
                    hit.disabled=true;
                    hit.classList.add('identified');
                  }
                });
              }
              const r=row();
              el(r,'strong','compare-label',archive?tr('Archive','Архів'):tr('Today','Сьогодні'));
              button(r,'compare',archive?tr('Show today','Показати сьогодні'):tr('Show archive','Показати архів'));
              text(tr('Tap the three changes in today’s view. Each releases one catch.','Позначте три зміни на сучасному знімку. Кожна відкриває один засув.')+'  '+f.changes.length+' / 3');
            }
          }
          if(key==='repair'){
            const box=base('gear-lock');
            drawGears(box,f,won);
            const crank=tr('Turn crank','Повернути ручку');
            if(!won){
              control(box,'test-repair',crank,88,49,21);
              text(tr('Fit gears from the crank to the catch. Tap again to remove. Set the arrow, then tap the handle.','Ставте шестерні від ручки до засуву. Повторний дотик знімає їх. Задайте напрямок і натисніть на ручку.'));
              const r=row();
              L.gearNames.forEach((name,i)=>{
                const at=f.gears.indexOf(i);
                button(r,'gear'+i,(at<0?'':(at+1)+' · ')+T(name),at<0?'btn':'btn selected');
              });
              control(box,'reverse',tr('Set position ','Вибрати положення ')+L.spin[f.direction],44,25,15,'gear-dir').textContent=L.spin[f.direction];
            }
          }
          if(key==='water'){
            drawWater(base('water-lock','hydraulic'),f,control,won);
            if(!won)text(tr('Tap pipes to rotate them. Test pressure to see the flow.','Торкайтеся труб, щоб повернути їх. Перевірте тиск, щоб побачити потік.'));
          }
          if(won){
            host.querySelectorAll('.part').forEach(b=>b.disabled=true);
            result();return;
          }
          const labels={power:tr('Engage relay','Увімкнути реле'),water:tr('Test pressure','Перевірити тиск')};
          if(labels[key]&&(key!=='power'||f.testing))button(row(),'test-'+key,labels[key],'btn primary');
          recall();
        }
        if(last.note){
          const feedback=text(T(last.note),'entry');
          feedback.setAttribute('role','status');
          host.querySelector('.notes')?.before(feedback);
        }
        body.scrollTop=last.item||last.overview?0:scroll;
        if(focus)host.querySelector('[data-command="'+focus+'"]')?.focus({preventScroll:true});
      }
      draw();
    };
  }
  for(const key of [...quarters,'main','photo','inventory']){
    const title=key==='inventory'?I.title:L.objects.find(o=>o.id===key).name;
    closeups[key]={title,content:()=>({}),mount:mount(key)};
  }
  function drawGears(box,f,won){
    // Tangent pitch circles share one tooth pitch. Alternate direction at each mesh.
    const teeth=[10,14,18],ns=f.gears.map(n=>teeth[n]);
    const order=f.gears.concat([0,1,2].filter(i=>!f.gears.includes(i)));
    const total=order.reduce((a,i)=>a+teeth[i],0);
    let x=634+total*7;
    order.forEach((idx,j)=>{
      const pitch=teeth[idx]*7;
      x-=pitch;
      const n=ns[j];
      if(!n){
        position(el(box,'span','axle',String(j+1)),x/14.48,47.5,6);
        x-=pitch;
        return;
      }
      const r=n*7;
      const wheel=position(el(box,'div','cog'),x/14.48,47.5,(2*r+28)/14.48);
      const points=[];
      for(let i=0;i<4*n;i++){
        const a=i*Math.PI/(2*n),d=r+(i%4<2?9:-9);
        points.push((Math.cos(a)*d)+','+(Math.sin(a)*d));
      }
      const size=r+14;
      wheel.innerHTML='<svg viewBox="-'+size+' -'+size+' '+size*2+' '+size*2+'"><polygon points="'+points.join(' ')+'" fill="url(#rim)" stroke="#552e10" stroke-width="3"/><circle r="'+r*.65+'" fill="#123637" stroke="#71411a" stroke-width="5"/><circle r="19" fill="url(#pin)"/></svg>';
      wheel.style.setProperty('--phase',(j%2?135:-45)/n+'deg');
      if(won){
        wheel.style.animationDuration=n*.21+'s';
        wheel.style.animationDirection=(j+f.direction)%2?'reverse':'normal';
        wheel.classList.add('spinning');
      }
      x-=pitch;
    });
    if(won)position(el(box,'span','gear-dir',L.spin[f.direction]),44,25,10);
    position(el(box,'span','gear-dir','←'),44,70,10);
  }
  function drawWater(box,f,control,won){
    const flows=f.running?L.flow(f):[],wet=flows.flatMap(flow=>flow.wet);
    const board=el(box,'div','pipe-board');
    // The port labels and pipe mouths share the exact centers of rows 1, 3 and 5.
    const rail=el(box,'div','manifold');
    const left=el(rail,'div','feeds'),right=el(rail,'div','returns');
    const ends=[[50,0],[100,50],[50,100],[0,50]];
    f.rot.forEach((r,i)=>{
      const dirs=L.sides(f.plan.pipe.bends[i],r);
      const label=String.fromCharCode(65+i%5)+(Math.floor(i/5)+1)+' '+dirs.map(d=>L.arrows[d]).join(' ');
      const cell=control(board,'pipe'+i,label,10+20*(i%5),10+20*Math.floor(i/5),20,'pipe');
      cell.disabled=won;
      const path='M'+ends[dirs[0]].join(' ')+' Q50 50 '+ends[dirs[1]].join(' ');
      const line=(color,width,extra='')=>'<path d="'+path+'" stroke="'+color+'" stroke-width="'+width+'" '+extra+'/>';
      cell.innerHTML='<svg viewBox="0 0 100 100" fill="none">'+line('#031518',39)+line('#955c2c',34)+line('#f2cc89',30)+line('#35505a',23)+
        line(wet.includes(i)?'#36d0ff':'#708586',16)+line(wet.includes(i)?'#cffaff':'#b0bbbb',4)+
        dirs.map(d=>'<rect x="29" y="2" width="42" height="9" rx="2" fill="url(#rim)" transform="rotate('+d*90+' 50 50)"/>').join('')+'</svg>';
    });
    for(let i=0;i<3;i++){
      const y=10+40*i;
      position(el(left,'span','port '+(flows[i]?.wet.length?'connected':''),L.ports[0][i]),50,y,86);
      position(el(right,'span','port '+(flows.some(flow=>flow.exit===i)?'connected':''),L.ports[1][i]),50,y,86);
    }
    if(won)el(box,'div','column');
  }
})();
