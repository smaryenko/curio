/* The Missing Register · city and room controller. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);

  const uk = LM.i18n.lang() === 'uk', t = (en,ua) => uk ? ua : en;
  const N = 1254, tile = N / 4, key = 'lm.save.roman-conspiracy';
  const rooms = LM.romeRooms;
  rooms.tavern=LM.romeInterior('B3','tavern-keeper');
  const places = LM.romeDoors.map(([id,block,x,y,en,ua,path]) =>
    ({id,block,x,y,name:t(en,ua),path}));
  const blockName = i => 'ABCD'[i%4] + (1+Math.floor(i/4));
  const roofs = LM.romeRoofs.flatMap((row,i) => row.split(';').map(str => {
    const [left,ua] = str.split('|'), [x,y,...name] = left.split(' ');
    return {x:+x,y:+y,name:t(name.join(' '),ua),block:blockName(i)};
  }));
  const visits=LM.romeVisits.map(([x,y,doorX,doorY,npc,en,ua,item,thing,note,detail])=>{
    const roof=roofs.find(r=>r.x===x && r.y===y);
    const id='visit-'+roof.block;
    rooms[id]=LM.romeInterior(roof.block,npc);
    return Object.assign(roof,{id,first:[item,thing,note,detail],path:[[doorX,doorY+24],[doorX,doorY]],
      encounter:{person:t(en,ua)}});
  });
  const destinations=places.concat(visits);
  
  const tavern=places.find(p=>p.id==='tavern');
  tavern.first=['Folded message','Складена записка',
    'The surviving line reads “Deliver unopened. Payment on receipt.”',
    'На клаптику вцілів рядок «Доставити нерозпечатаним. Оплата після отримання».'];
  tavern.encounter={person:t('Tavern keeper','Корчмар')};
  const layout=LM.romeLayout;
  for(const p of [...places,...roofs]) {
    p.address=layout.address(p.block);
    [p.x,p.y]=layout.shift(p.block,[p.x,p.y]);
    if(p.path) p.path=p.path.map(point=>layout.shift(p.block,point));
    const data=LM.romeCaseActions[p.id];
    if(!p.id) continue;
    if(data) p.first=data[1];
    const name=data?t(...data[0]):p.encounter.person;
    p.actions=[{key:'resident',name,npc:rooms[p.id].resident},{key:'object'}];
  }
  // The same layout drives the low-resolution mosaic and the detailed tiles.
  for(let i=0;i<16;i++) {
    const source=layout.source(blockName(i)),block=document.createElement('div');
    block.className='block';
    block.style.left=(i%4)*25+'%';
    block.style.top=Math.floor(i/4)*25+'%';
    block.style.backgroundPosition='ABCD'.indexOf(source[0])*100/3+'% '+(source[1]-1)*100/3+'%';
    $('atlas').append(block);
  }
  destinations.sort((a,b)=>a.address[1]-b.address[1]||a.address.localeCompare(b.address));
  let talking=false;
  const state = LM.store.load(key) || LM.romanRun.fresh();
  state.discoveries=state.discoveries||{};
  state.seen=state.seen||{};
  const prefs=LM.store.load('lm.prefs')||{};
  LM.romanControls(t,prefs,buildObjects,()=>{
    LM.store.save(key,LM.romanRun.fresh(state));location.reload();
  });
  const canvas=$('scene'),ctx=canvas.getContext('2d');
  // Assemble bilingual observations before localizing. A language switch must
  // preserve a discovery, while revised content should draw attention again.
  for(const p of destinations) {
    p.objects=LM.romeObjects[p.id].map(([key,x,y,...text])=>{
      const [en,ua,body,translation]=text.length?text:p.first;
      const signature=LM.contentSignature({title:en,body});
      return {id:key,x:x/100,y:y/100,name:t(en,ua),text:t(body,translation),
        key:'present:'+p.id+'.'+key+':'+signature};
    });
  }
  const save = () => LM.store.save(key,state);
  const current = () => destinations.find(p => p.id===state.id);
  // Only show Marcus on the destination block's paved perimeter when outside.
  const street = p => p.encounter ? [p.x, [305,616,931,1246][Number(p.address[1])-1]] : p.path[0];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sheet = $('caseSheet');
  const roomArt={'visit-A2':'blacksmith','visit-A3':'market','visit-D3':'docks'};
  const images = new Map();
  let w,h,scale,cx,cy,minScale,maxScale,motion=null,feet,frame=0;
  let tone={},dirty=false,lifeTime=0,lastTick=0;
  const life=LM.romeLife;
  const walker=(pose,x,y,height)=>life.sprite(ctx,asset,pose,x,y,height);

  function ambientTick() {
    const now=performance.now();
    const paused=document.hidden||LM.ui.sheets.isOpen()||sheet.open||reduced.matches||motion?.trip;
    if(!paused&&lastTick) {
      lifeTime+=Math.min(.1,(now-lastTick)/1000);
      refresh();
    }
    lastTick=paused?0:now;
  }
  const bound = (x,a,b) => Math.max(a,Math.min(x,b));
  const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
  const mix = (a,b,u) => a+(b-a)*u;
  function refresh() {
    if (!dirty) { dirty=true; requestAnimationFrame(draw); }
  }
  function asset(name) {
    if (!images.has(name)) {
      const img = new Image();
      // Keep street tiles warm across a pan. Only one interior needs decoding at once.
      if(rooms[name]) for(const k of images.keys()) if(rooms[k]&&k!==name) images.delete(k);
      images.set(name,img);
      img.onload=img.onerror=refresh;
      img.src='assets/'+(roomArt[name]||name)+'.webp';
    }
    const img=images.get(name);
    return img.naturalWidth ? img : null;
  }

  function roomView() { return state.inside && !motion?.trip; }
  function measure() {
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height||(w===rect.width&&h===rect.height))return false;
    w=rect.width; h=rect.height;
    const dpr=Math.min(devicePixelRatio||1,1.5,Math.sqrt(3000000/(w*h)));
    canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    minScale=Math.min(w,h)/N;
    maxScale=Math.max(4,minScale*4);
    return true;
  }
  function camera(x,y,s) {
    scale=bound(s,minScale,maxScale);
    const dx=Math.min(N/2,w/(2*scale)), dy=Math.min(N/2,h/(2*scale));
    cx=bound(x,dx,N-dx); cy=bound(y,dy,N-dy);
    refresh();
  }
  const screen = (x,y) => [(x-cx)*scale+w/2,(y-cy)*scale+h/2];
  const world = (x,y) => [(x-w/2)/scale+cx,(y-h/2)/scale+cy];
  function zoom(factor,x=w/2,y=h/2) {
    if (motion) return;
    const [a,b]=world(x,y), s=bound(scale*factor,minScale,maxScale);
    camera(a-(x-w/2)/s,b-(y-h/2)/s,s);
  }
  function scene() {
    wheelTarget=null;
    closePaper();
    const p=current();
    feet=state.inside ? rooms[p.id].marcus.map(v=>v*N) : street(p);
    // Resolve the new toolbar and action rows before fitting the first frame.
    hud();
    measure();
    camera(N/2,N/2,minScale);
    if(roomView())positionObjects();
    else positionMap();
    $('world').style.visibility='visible';
  }
  function hud() {
    const p=current();
    $('prompt').textContent=state.inside?p.name:t('The archive signed for a book. Why is its case empty?','Архів розписався за книгу. Чому футляр порожній?');
    $('day').textContent=t('Day ','День ')+state.day;
    $('points').textContent='●'.repeat(state.points)+'○'.repeat(4-state.points);
    $('rest').ariaLabel=$('day').textContent+'. '+t('Rest. Points left: ','Відпочинок. Залишилось очок: ')+state.points;
    $('rest').title=t('Rest until tomorrow','Відпочити до завтра');
    $('exit').hidden=!roomView();
    $('exit').title=t('Exit to city','Вийти в місто');
    $('exit').setAttribute('aria-label',$('exit').title);
    $('hero').textContent=t('Marcus','Марк');
    $('resident').hidden=!roomView();
    if(roomView()) $('resident').textContent=p.actions[0].name;
    syncActions();
    buildObjects();
    $('atlas').hidden=roomView();
    $('room-art').hidden=!roomView();
    if(roomView()) {
      const plate=asset(state.id);
      if(plate && $('room-art').firstChild!==plate) $('room-art').replaceChildren(plate);
      else if(!plate) $('room-art').replaceChildren();
    }
    $('districts').hidden=state.inside;
    $('object-list').hidden=state.inside||!!motion;
    $('btn-explain').hidden=!roomView();
    $('travel').hidden=!motion?.trip;
    $('travel').textContent='→ '+p.name;
    for(const el of document.querySelectorAll('header button,footer button,.zoom button')) el.disabled=!!motion?.trip;
    investigation.count();
    if(motion?.trip) $('report').hidden=true;
  }
  function positionSheet(){
    const room=$('world').getBoundingClientRect();
    sheet.style.setProperty('--control-space',Math.max(0,innerHeight-room.bottom)+8+'px');
  }
  new ResizeObserver(positionSheet).observe($('world'));
  function dialog(title,detail,buttons) {
    positionSheet();
    $('pager').hidden=true;
    const openedAt=performance.now();
    wheelTarget=null;
    $('kicker').textContent=t('Day ','День ')+state.day+'  ·  '+state.points+'/4';
    $('heading').textContent=title;
    $('detail').replaceChildren(detail);
    $('options').classList.remove('statements');
    $('options').replaceChildren();
    for(const [text,fn,primary] of buttons) {
      const b=document.createElement('button');
      b.textContent=text;
      if(primary) b.className='primary';
      b.onclick=e=>{
        // Prevent a fast second tap from accepting a newly opened confirmation.
        if(e.detail && primary && buttons.some(row=>row[3]==='confirm') && performance.now()-openedAt<250)return;
        if(!sheet.open||!$('options').contains(b))return;
        if(!sheet.querySelector('.caseGrid')&&!sheet.hasAttribute('data-journal-child'))sheet.close();
        fn();
      };
      $('options').append(b);
    }
    sheet.showModal();
    $('detail').scrollTop=0;
  }
  const cancel=[t('Cancel','Скасувати'),()=>{}];
  function rest(next) {
    dialog(t('Rest until morning?','Відпочити до ранку?'),
      (state.points?t('Unused points will be lost','Невикористані очки згорять')+' · '+state.points+'\n':'')+
      t('You’ll start tomorrow with four points.','Завтра матимеш чотири очки.'),
      [[t('Rest','Відпочити'),()=>{state.day++;state.points=4;save();hud();if(next) next();},true],cancel]);
  }
  function choose(p) {
    if(motion?.trip) return;
    if(p===current()) {if(!roomView()) enter();return;}
    if(!state.points) {rest(()=>choose(p));return;}
    const buttons=[[t('Travel','Поїхати'),()=>depart(p),true]];
    dialog(p.name,t('Spend 1 investigation point to travel here?','Витратити 1 очко на поїздку сюди?')+
      '\n'+state.points+' → '+(state.points-1)+(state.points===1?t(' · Last point',' · Останнє очко'):''),[...buttons,cancel]);
  }
  function showMap() {
    motion=null;state.inside=false;save();scene();
  }
  function enter() {
    motion=null;state.inside=true;save();scene();
  }
  function depart(p) {
    if(!state.points || motion?.trip || p===current()) return;
    closePaper();
    // Cut to a fixed shot of the final steps at the selected door.
    const door=p.path[p.path.length-1],prev=p.path[p.path.length-2];
    const fraction=Math.min(1,32/distance(prev,door));
    const path=[[mix(door[0],prev[0],fraction),mix(door[1],prev[1],fraction)],door];
    camera(door[0],door[1]-8,Math.min(4,Math.max(2.4,h/180)));
    for(const dir of ['north','south','east','west']) asset('marcus-'+dir);
    state.points--;state.id=p.id;state.inside=true;save();
    asset(p.id);
    if(reduced.matches) {enter();return;}
    animate(path,true);
    hud();
  }
  function animate(path,trip) {
    const lengths=[0];
    for(let i=1;i<path.length;i++) lengths.push(lengths[i-1]+distance(path[i-1],path[i]));
    const total=lengths[lengths.length-1];
    if(!total) return;
    motion={path,lengths,total,trip,start:performance.now(),duration:trip?950:total*3.6};
    refresh();
  }
  function opening(){
    if(state.puzzle.solved)return investigation.ending();
    // Only a new investigation owns an entrance. An unfinished briefing is optional.
    if(!state.puzzle.arrival||!state.inside||state.id!=='magistrate')return;
    delete state.puzzle.arrival;
    save();
    if(reduced.matches)return investigation.briefing();
    // Start at the rear threshold. Wait for the room and walking strip on a cold load.
    const path=[[.795,.425],[.79,.515],rooms.magistrate.marcus].map(pt=>pt.map(v=>v*N));
    feet=path[0];
    animate(path,false);
    motion.direction='south';
    motion.duration=1420;
    motion.start=null;
    for(const name of ['magistrate','marcus-south','marcus','aelius-turn'])asset(name);
    $('exit').disabled=true;
    $('talk').disabled=true;
    document.querySelectorAll('header button,footer button,.zoom button').forEach(b=>b.disabled=true);
  }
  function advance(now) {
    if(motion.start===null) {
      if(['magistrate','marcus-south','marcus','aelius-turn'].some(name=>!images.get(name).complete))return;
      motion.start=now;
    }
    const {path,lengths,total,trip,start,duration}=motion;
    const u=bound((now-start)/duration,0,1), d=u*total;
    const i=lengths.findIndex(n=>n>=d && n>0);
    if(u>=1 || i<1) {
      feet=path[path.length-1];motion=null;
      if(trip) {
        enter();
        if(!reduced.matches) canvas.animate([{opacity:.25},{opacity:1}],{duration:350});
      } else {
        $('exit').disabled=false;
        hud();
        investigation.briefing();
      }
      return;
    }
    const a=path[i-1],b=path[i],f=(d-lengths[i-1])/(lengths[i]-lengths[i-1]);
    feet=[mix(a[0],b[0],f),mix(a[1],b[1],f)];
    const dx=b[0]-a[0],dy=b[1]-a[1];
    motion.direction=Math.abs(dx)>Math.abs(dy)?(dx>0?'east':'west'):(dy>0?'south':'north');
    frame=Math.floor((now-start)/130);

    refresh();
  }
  // These residents have separate three-quarter poses. The other room sprites already face right.
  const roomPoses={aelius:'aelius-turn',julia:'julia-turn',cassian:'cassian-turn'};
  function actor(id,point,height) {
    const [x,y]=screen(...point), size=height*scale;
    const tag=$(id==='marcus'?'hero':'resident');
    const transform='translate3d('+Math.round(x)+'px,'+Math.round(y-size-4)+'px,0) translate(-50%,-100%)';
    if(tag.style.transform!==transform) tag.style.transform=transform;
    const dir=id==='marcus' && motion?.direction;
    const strip=dir && asset(id+'-'+dir);
    const img=strip||asset(roomPoses[id]||id);
    if(!img) return;
    ctx.fillStyle='#28150955';
    ctx.beginPath();ctx.ellipse(x,y,size*.22,size*.045,0,0,Math.PI*2);ctx.fill();
    if(strip) {
      const col=dir==='south'?[0,1,5,4][frame%4]:frame%6;
      ctx.drawImage(img,col*224,0,224,368,x-size*112/368,y-size*360/368,size*224/368,size);
    } else {
      const width=size*img.width/img.height;
      ctx.save();
      ctx.translate(x,y);
      if(id!=='marcus' && feet[0]<point[0])ctx.scale(-1,1);
      ctx.drawImage(img,-width/2,-size,width,size);
      ctx.restore();
    }
  }
  let roomTransform='';
  function drawRoom() {
    const p=current(),img=asset(p.id);
    if(!img) return;
    const plate=$('room-art');
    if(plate.firstChild!==img) plate.replaceChildren(img);
    const [x,y]=screen(0,0);
    const transform='translate3d('+x+'px,'+y+'px,0) scale('+scale+')';
    if(roomTransform!==transform) {
      roomTransform=transform;plate.style.transform=transform;positionObjects();
    }
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    life.atmosphere(ctx,p.block,lifeTime,img);
    ctx.restore();
    const {resident:npc,actorScale}=rooms[p.id];
    const actors=[{id:npc.id,point:npc.position.map(v=>v*N)},{id:'marcus',point:feet}];
    actors.sort((a,b)=>a.point[1]-b.point[1]);
    for(const {id,point} of actors) actor(id,point,(135+point[1]*.065)*actorScale);
  }
  // The keyboard list supplies the same names. Measure once, never during a pinch.
  const labelNodes=destinations.map(p=>{
    const node=document.createElement('span');
    node.textContent=p.name;
    $('districts').append(node);
    ctx.font='bold 13px Georgia';
    const width=Math.ceil(ctx.measureText(p.name).width)+16;
    return {p,node,width,col:'ABCD'.indexOf(p.address[0]),row:Number(p.address[1])-1};
  });
  function label({p,node,width,col,row}) {
    const side=tile*scale;
    const [x,y]=screen(col*tile,row*tile);
    const edge=Math.max(x,0),end=Math.min(x+side,w);
    const available=Math.floor(end-edge)-4;
    const compact=width>available;
    const height=compact?46:32;
    node.hidden=available<Math.min(60,Math.floor(side)-5)||Math.min(h,y+side)-Math.max(0,y)<height+4;
    if(node.hidden)return;
    const size=Math.min(width,available);
    const left=bound(x+(side-size)/2,edge+2,end-size-2);
    const top=bound(y+5,2,Math.min(h,y+side)-height-2);
    node.style.width=size+'px';
    node.classList.toggle('compact',compact);
    node.classList.toggle('here',p===current());
    node.style.transform='translate3d('+Math.round(left)+'px,'+Math.round(top)+'px,0)';
  }
  // Keep the overview and decoded map tiles on a separate compositor layer.
  // Request tiles only once the camera settles. Never re-decode them during a gesture.
  const loadedTiles=new Set();
  let tileTimer;
  function loadVisibleTiles() {
    if(roomView()||scale<=1.05) return;
    for(let i=0;i<16;i++) {
      if(loadedTiles.has(i)) continue;
      const col=i%4,row=Math.floor(i/4);
      const [x,y]=screen(col*tile,row*tile);
      if(x>w||y>h||x+tile*scale<0||y+tile*scale<0) continue;
      const img=new Image();
      img.decoding='async';
      img.style.left=col*25+'%';
      img.style.top=row*25+'%';
      img.onerror=()=>{loadedTiles.delete(i);img.remove();};
      img.src='assets/'+layout.source(blockName(i))+'.webp';
      loadedTiles.add(i);
      $('atlas').append(img);
    }
  }
  let lastView='';
  let labelView='';
  function positionMap() {
    const [x,y]=screen(0,0);
    const view=[x,y,scale,w,h].join(',');
    if(view!==lastView) {
      lastView=view;
      $('atlas').style.transform='translate3d('+x+'px,'+y+'px,0) scale('+scale+')';
      clearTimeout(tileTimer);
      tileTimer=setTimeout(loadVisibleTiles,130);
    }
    return view;
  }
  function drawMap() {
    const view=positionMap();
    if(!motion?.trip) LM.romeStreet(screen,scale,lifeTime,walker,w,h);
    actor('marcus',feet,24);
    if(!motion&&labelView!==view+state.id) {
      labelView=view+state.id;
      labelNodes.forEach(label);
    }
  }
  function draw(now) {
    dirty=false;
    if(motion) advance(now);
    ctx.clearRect(0,0,w,h);
    ctx.save();
    if(tone.brightness||tone.saturation) ctx.filter='brightness('+(100+(tone.brightness||0))+'%) saturate('+(100+(tone.saturation||0))+'%)';
    if(roomView()) drawRoom(); else drawMap();
    ctx.restore();
  }
  function tap(x,y) {
    if(roomView()) return;
    const point=world(x,y);
    if(point.some(v=>v<0||v>=N)) return;
    // Destinations are sorted by displayed row and column after district swaps.
    choose(destinations[Math.floor(point[1]/tile)*4+Math.floor(point[0]/tile)]);
  }
  const pointers=new Map();
  let origin,dragged=false,tappedPlace=null;
  function local(e) {
    const r=canvas.getBoundingClientRect();
    return [e.clientX-r.left,e.clientY-r.top];
  }
  function startGesture(e,place=null){
    if(motion || e.button!==0) return;
    wheelTarget=null;
    tappedPlace=place;
    canvas.setPointerCapture(e.pointerId);
    origin=local(e);pointers.set(e.pointerId,origin);
    dragged=pointers.size>1;
  }
  canvas.onpointerdown=e=>startGesture(e);
  for(const {node,p} of labelNodes){
    // Capture on the map so a drag or pinch starting on text remains a map gesture.
    node.onpointerdown=e=>startGesture(e,p);
    node.onwheel=e=>canvas.onwheel(e);
    node.onclick=e=>{if(e.detail===0&&!motion&&!roomView()&&!sheet.open)choose(p);};
  }
  canvas.onpointermove=e=>{
    const old=pointers.get(e.pointerId);
    if(!old) return;
    const p=local(e);
    pointers.set(e.pointerId,p);
    if(pointers.size===2) {
      const other=[...pointers.values()].find(v=>v!==p);
      zoom((distance(p,other)/Math.max(1,distance(old,other)))**1.65,(p[0]+other[0])/2,(p[1]+other[1])/2);
    } else if(!motion && (dragged||distance(p,origin)>(e.pointerType==='touch'?10:6))) {
      dragged=true;
      camera(cx-(p[0]-old[0])/scale,cy-(p[1]-old[1])/scale,scale);
    }
  };
  canvas.onpointerup=e=>{
    if(!pointers.delete(e.pointerId)||dragged||motion)return;
    if(tappedPlace)choose(tappedPlace);
    else tap(...local(e));
  };
  canvas.onpointercancel=e=>pointers.delete(e.pointerId);
  let wheelTarget=null;
  function easeZoom() {
    if(!wheelTarget) return;
    if(motion||sheet.open||LM.ui.sheets.isOpen()) {wheelTarget=null;return;}
    const {value,anchor}=wheelTarget;
    const finished=Math.abs(value-scale)<.002;
    zoom((finished?value:mix(scale,value,.32))/scale,...anchor);
    if(finished) wheelTarget=null;
    else requestAnimationFrame(easeZoom);
  }
  canvas.onwheel=e=>{
    e.preventDefault();
    // Trackpads dispatch small ctrl-wheel deltas for a pinch.
    const factor=Math.exp(-bound(e.deltaY*(e.ctrlKey ? .012 : .0025),-.38,.38));
    const value=bound((wheelTarget?.value??scale)*factor,minScale,maxScale);
    if(!wheelTarget) requestAnimationFrame(easeZoom);
    wheelTarget={value,anchor:local(e)};
  };
  $('btn-explain').onclick=showMap;
  $('exit').onclick=showMap;
  function discoveryKey(action) {return state.id+'.'+action.key;}
  function positionObjects() {
    if(!roomView()||!scale) return;
    const [u,v]=LM.romeExits[current().block];
    const [doorX,doorY]=screen(u*N,v*N);
    $('exit').style.transform='translate3d('+Math.round(doorX-22)+'px,'+Math.round(doorY-22)+'px,0)';
    for(const [i,object] of current().objects.entries()) {
      const button=$('objects').children[i];
      if(!button) continue;
      const [x,y]=screen(object.x*N,object.y*N);
      button.style.transform='translate3d('+Math.round(x-22)+'px,'+Math.round(y-22)+'px,0)';
    }
  }
  function buildObjects() {
    const layer=$('objects');
    layer.replaceChildren();
    layer.hidden=!roomView()||!current().objects.length||!state.discoveries[state.id+'.object'];
    if(layer.hidden) return;
    for(const object of current().objects) {
      const button=document.createElement('button');
      button.type='button';
      button.className='object-ring';
      button.classList.toggle('seen',!!state.seen[object.key]);
      button.classList.toggle('quiet',!!prefs.disablePulseMarkers);
      button.classList.toggle('outlined',!!prefs.showOutlines);
      button.setAttribute('aria-label',object.name);
      button.onclick=()=>examine(object,button);
      layer.append(button);
    }
    positionObjects();
  }
  function examine(object,button) {
    if(!roomView()||talking||!state.discoveries[state.id+'.object'])return;
    state.seen[object.key]=true;
    button.classList.add('seen');
    save();
    investigation.inspect(object);
  }
  // Travel opens on pointerup. Its follow-up click can land on the newly
  // opened dialog or backdrop, especially from the first and last map rows.
  function onBackdrop(e){
    if(e.target!==sheet)return false;
    const r=sheet.getBoundingClientRect();
    return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;
  }
  let backdropPress=false,mapPress=false;
  document.addEventListener('pointerdown',e=>{
    mapPress=!sheet.open&&(e.target===canvas||$('districts').contains(e.target));
    backdropPress=sheet.open&&onBackdrop(e);
  },true);
  document.addEventListener('pointercancel',()=>{backdropPress=mapPress=false;},true);
  document.addEventListener('click',e=>{
    const dismiss=backdropPress,fromMap=mapPress;
    backdropPress=mapPress=false;
    if(fromMap&&sheet.open&&sheet.contains(e.target)&&e.detail!==0){
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if(sheet.open) {
      if(dismiss&&onBackdrop(e)){
        investigation.leaveJournal();
        sheet.close();
      }
      return;
    }
    if(talking && !$('paper').contains(e.target)) {
      closePaper();
      if(e.target.closest('.choices button,.dock button,.topbar button,.zoom button')) return;
      e.preventDefault();
      e.stopPropagation();
    }
  },true);
  let stopPages;
  function closePaper() {
    stopPages?.();
    stopPages=null;
    talking=false;
    $('paper').hidden=true;
    $('actions').classList.remove('speaking');
    $('objects').inert=false;
  }
  function conversation(person) {
    const lines=LM.romeDialogue[state.id];
    talking=true;
    $('objects').inert=true;
    $('actions').classList.add('speaking');
    $('paper').hidden=false;
    const faces=['marcus',person.npc.id].map(id=>{
      const face=new Image();
      face.alt='';
      face.src='assets/'+id+'-face.webp';
      return face;
    });
    $('portraits').replaceChildren(...faces);
    function finish() {closePaper();$('talk').focus({preventScroll:true});}
    $('leave').title=$('leave').ariaLabel=t('Close conversation','Закрити розмову');
    $('leave').onclick=finish;
    $('paper').onclick=e=>{
      if(!e.target.closest('button')&&!window.getSelection().toString()) $('next').click();
    };
    stopPages=LM.romanPages({
      line:$('words'),lines:lines.map(pair=>t(...pair)),prev:$('previous'),next:$('next'),
      counter:$('counter'),finish,t,
      speaker(index,last){
        const guest=index%2===1;
        faces[0].hidden=guest;faces[1].hidden=!guest;
        $('who').textContent=guest?person.name:t('Marcus','Марк');
        if(last)investigation.heard();
      }
    });
  }
  function reviewRoom() {
    const list=document.createElement('dl');
    list.className='observations';
    for(const [index,item] of current().objects.entries()) {
      const title=document.createElement('dt'),body=document.createElement('dd');
      const inspect=document.createElement('button');
      inspect.textContent=item.name+' ›';
      inspect.onclick=()=>{
        sheet.close();
        examine(item,$('objects').children[index]);
      };
      title.append(inspect);
      body.textContent=item.text;
      list.append(title,body);
    }
    dialog(current().name,list,[]);
  }
  function syncActions() {
    $('actions').hidden=!roomView();
    if($('actions').hidden) return;
    const office=state.id==='magistrate';
    $('inspect').hidden=office;
    $('talk').disabled=!!motion;
    if(office) {
      const talk=$('talk');
      talk.textContent=t('Talk to Aelius · Free','Поговорити з Елієм · Безкоштовно');
      talk.title=t('Replay the briefing','Повторити вступну розмову');
      talk.setAttribute('aria-label',talk.textContent);
      talk.onclick=()=>{if(!motion&&roomView()&&state.id==='magistrate') investigation.briefing();};
      return;
    }
    const [person,inspect]=current().actions;
    function bind(button,action,label) {
      const id=discoveryKey(action),known=!!state.discoveries[id];
      const repeat=known&&action===person;
      button.textContent=repeat?t('Talk again…','Поговорити ще…'):
        label+(known?t(' · Review',' · Переглянути'):t(' (−1 point)',' (−1 очко)'));
      button.title=repeat?label+t(' · Free',' · Безкоштовно'):label;
      button.setAttribute('aria-label',repeat?button.textContent+' '+button.title:button.textContent);
      button.onclick=()=>{
        if(!roomView()||talking||id!==discoveryKey(action)) return;
        if(!state.discoveries[id]) {
          if(!state.points) {rest();return;}
          state.points--;
          state.discoveries[id]=true;
          save();hud();
        }
        if(action===person) conversation(person);
        else if(known) reviewRoom();
      };
    }
    bind($('talk'),person,t('Talk to ','Розмова · ')+person.name);
    bind($('inspect'),inspect,t('Inspect area','Оглянути місце'));
  }
  $('rest').onclick=()=>rest();
  function dismissSheet(){
    if(!investigation.backToJournal())sheet.close();
  }
  $('close').onclick=dismissSheet;
  sheet.addEventListener('cancel',e=>{e.preventDefault();dismissSheet();});
  $('zoom-in').onclick=()=>zoom(1.3);
  $('zoom-out').onclick=()=>zoom(1/1.3);
  $('fit').onclick=()=>camera(N/2,N/2,minScale);
  $('fit').title=$('fit').ariaLabel=t('Fit view','Показати все');
  $('close').title=$('close').ariaLabel=LM.t('close');
  document.documentElement.lang=uk?'uk':'en';
  document.title=t('The Missing Register','Зникла книга')+' · Curio';
  canvas.ariaLabel=t('Rome. Select a district or use Tab to browse buildings.','Рим. Обери квартал або переглянь будівлі клавішею Tab.');
  const buildings=$('object-list');
  buildings.ariaLabel=t('Buildings in Rome','Будівлі Рима');
  for(const p of destinations){
    const button=LM.ui.el('button',{class:'chip'},p.name);
    button.onclick=()=>{canvas.focus({preventScroll:true});choose(p);};
    buildings.append(button);
  }
  window.addEventListener('keydown',e=>{
    if(LM.ui.sheets.isOpen()){
      if(e.key==='Escape'){e.preventDefault();LM.ui.sheets.close();}
      return;
    }
    if(sheet.open||motion||e.target.closest('.lm-debug')) return;
    if(talking) {
      if(e.key==='Escape') $('leave').click();
      if(e.key==='ArrowLeft') $('previous').click();
      if(e.key==='ArrowRight') $('next').click();
      return;
    }
    if(e.key==='Escape'&&state.inside) showMap();
    if(e.key==='+'||e.key==='=') zoom(1.5);
    if(e.key==='-') zoom(1/1.5);
    const dir={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
    if(dir) {
      e.preventDefault();
      camera(cx+dir[0]*100/scale,cy+dir[1]*100/scale,scale);
    }
  });
  // One observer handles both viewport changes and wrapping toolbar text.
  new ResizeObserver(()=>{
    const factor=scale/minScale;
    if(!measure())return;
    camera(cx,cy,factor*minScale);
    if(!roomView())positionMap();
  }).observe(canvas);
  const investigation=LM.romanInvestigation({
    state,t,save,hud,dialog,places:destinations,rest
  });
  save();
  scene();
  opening();
  let timer;
  function scheduleLife() {
    clearInterval(timer);lastTick=0;
    if(!document.hidden&&!reduced.matches) timer=setInterval(ambientTick,50);
  }
  document.addEventListener('visibilitychange',scheduleLife);
  reduced.addEventListener('change',scheduleLife);
  scheduleLife();
  LM.debugPanel({setTune:all=>{tone=all.present||{};refresh();}},
    {id:'roman-conspiracy',periods:[{id:'present',label:'Rome'}],view:{},debugEffects:[]},()=> 'present');
})();
