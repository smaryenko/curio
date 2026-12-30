(function(){
  'use strict';
  const level=LM.levels['the-listening-reef'];
  level.debugEffects=[['sun','Filtered sunlight'],['caustics','Refracted light'],
    ['current','Channel flow'],['shimmer','Water around fish'],['shoal','Marine life'],['plankton','Suspended particles'],['array','Instrument light']];
  const tau=Math.PI*2, {sin,cos}=Math;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>{const k=clamp(x);return k*k*(3-2*k);};
  const wrap=x=>x-Math.floor(x);
  const seed=i=>wrap(sin(i*12.9898+41.6)*43758.5453);
  const panes=new Path2D(
    'M128 94 Q129 82 136 78 L228 83 Q231 83 231 89 L231 143 L129 145Z '+
    'M246 87 L344 77 Q353 89 352 144 L246 144Z '+
    'M365 74 L441 51 Q465 81 456 152 L372 149Z '+
    'M141 64 Q156 38 183 19 L231 26 L230 69Z '+
    'M249 27 L297 19 Q327 35 338 62 L247 70Z '+
    'M322 14 L372 0 Q399 6 430 35 L358 57Z');
  const port=new Path2D();port.arc(324,116,25,0,tau);
  const openWater={
    lab:port,gallery:panes,
    station:new Path2D('M0 0H480V270H0Z M35 158L65 141L69 76L109 64L115 102L134 97L168 60L239 62L341 43L386 56L450 119L440 198L242 266L38 195Z'),
    platform:new Path2D('M0 0H480V55L403 44L329 56L245 87L252 119L213 152L199 113L123 94L86 62L74 67L41 31L0 19Z')
  };
  function surface(w,h){
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    return canvas.getContext('2d');
  }
  // Project a periodic wave field onto sand. Concentrated rays form bright folds.
  // Cache a small tile, independent of display resolution and camera zoom.
  const N=160, tile=surface(N,N), pixels=tile.createImageData(N,N);
  const density=new Float32Array(N*N);
  const waves=[[3,1,6,.63],[-2,4,4,-.54],[5,-3,2.7,.89],[1,7,2.2,-.77],[-7,-4,1.5,1.04]]
    .map(([u,v,a,s])=>({u,v,dx:a*u/Math.hypot(u,v),dy:a*v/Math.hypot(u,v),s,lut:new Float32Array(N)}));
  let lastFrame=-1;
  function refract(t){
    const frame=Math.floor(t*24);
    if(frame===lastFrame) return;
    lastFrame=frame;
    density.fill(0);
    for(const w of waves) for(let j=0;j<N;j++) w.lut[j]=sin(j*tau/N+frame*w.s/24);
    for(let y=0;y<N;y++) for(let x=0;x<N;x++){
      let a=x,b=y;
      for(const w of waves){
        const d=w.lut[(w.u*x+w.v*y+16*N)%N];
        a+=d*w.dx;b+=d*w.dy;
      }
      a+=N;b+=N;
      const i=Math.floor(a),j=Math.floor(b),fx=a-i,fy=b-j;
      const left=i%N,right=(i+1)%N,top=(j%N)*N,bottom=((j+1)%N)*N;
      density[top+left]+=(1-fx)*(1-fy);density[top+right]+=fx*(1-fy);
      density[bottom+left]+=(1-fx)*fy;density[bottom+right]+=fx*fy;
    }
    const data=pixels.data;
    for(let i=0;i<density.length;i++){
      const n=i*4;
      data[n]=178;data[n+1]=245;data[n+2]=239;
      data[n+3]=Math.max(0,density[i]-.7)*56;
    }
    tile.putImageData(pixels,0,0);
  }
  const pools={
    shimmer:[[52,126,21,17],[118,94,15,7],[235,59,25,11],[328,44,19,7],[413,78,32,17]],
    station:[[240,207,78,22],[304,190,43,20],[361,103,63,38],[138,188,42,18]],
    platform:[[327,241,65,56],[231,155,62,47],[157,245,80,40],[368,73,118,22],[403,189,57,38]],
    gallery:[[334,250,96,39],[102,230,54,23],[288,221,35,23]],
    lab:[[311,236,48,38],[245,159,61,13]]
  };
  const masks={},light=surface(480,270);
  function caustics(c,scene,t,power){
    if(power<=0) return;
    refract(t);
    if(!masks[scene]){
      const m=masks[scene]=surface(480,270);
      for(const [x,y,w,h] of pools[scene]){
        m.save();m.translate(x,y);m.scale(w,h);
        const g=m.createRadialGradient(0,0,0,0,0,1);
        g.addColorStop(0,'white');g.addColorStop(1,'transparent');
        m.fillStyle=g;m.fillRect(-1,-1,2,2);m.restore();
      }
    }
    light.clearRect(0,0,480,270);
    light.save();light.translate(-160-t*3%160,0);light.transform(1,0,-.18,.52,0,0);
    light.fillStyle=light.createPattern(tile.canvas,'repeat');
    light.fillRect(0,0,960,540);light.restore();
    light.globalCompositeOperation='destination-in';
    light.drawImage(masks[scene].canvas,0,0);
    light.globalCompositeOperation='source-over';
    c.save();c.globalCompositeOperation='screen';
    c.globalAlpha=clamp(power*(scene==='shimmer'?.62:scene==='platform'?.47:scene==='station'?.36:.2));
    c.drawImage(light.canvas,0,0);c.restore();
  }
  // Scale reflections follow the same passing swell across each group.
  // Coordinates use the shared 480 x 270 framing of both station plates.
  const scales=[[42,120],[50,124],[61,124],[62,132],[55,129],
    [112,95],[122,92],[223,59],[235,55],[243,62],[250,58],
    [322,44],[334,43],[399,78],[405,73],[412,77],[418,81],[426,71],[409,85]];
  function stationWater(c,t,power){
    if(power<=0)return;
    caustics(c,'shimmer',t,power);
    c.save();c.globalCompositeOperation='screen';
    c.fillStyle='#cef7f5';
    for(const [x,y] of scales){
      const phase=t*1.52-x*.14-y*.19+.45*sin(t*.71+y);
      const flash=Math.max(0,cos(phase))**8;
      c.globalAlpha=clamp(power*.42*flash);
      c.beginPath();
      c.ellipse(x+sin(phase)*1.5,y,1.35,.32,-.13,0,tau);
      c.fill();
    }
    // Fine suspended matter travels with the current and fades at the edges.
    let i=0;
    for(const [x,y,w,h] of pools.shimmer){
      for(let j=0;j<9;j++){
        i++;
        const depth=seed(i+63),u=wrap(seed(i+89)+t*(.075+.065*depth));
        const px=x+w*(2*u-1),py=y+h*(seed(i+145)-.5)+1.4*sin(t*1.1-px*.13+y);
        c.globalAlpha=clamp(power*(.11+.22*depth)*sin(u*Math.PI)**2);
        c.beginPath();c.ellipse(px,py,.33+.5*depth,.16+.16*depth,-.12,0,tau);c.fill();
      }
    }
    c.restore();
  }
  function sun(c,t,power,lab){
    c.save();c.globalCompositeOperation='screen';
    if(lab){c.translate(269,82);c.scale(.26,.39);}
    for(let i=0;i<11;i++){
      const x=94+seed(i)*232+4*sin(t*.23+i),slope=(x-214)*.002+.025*cos(t*.27+i);
      const width=9+seed(i+50)*26;
      c.save();c.transform(1,0,slope,1,x,0);
      const g=c.createLinearGradient(-width,0,width,0);
      g.addColorStop(0,'rgba(125,227,255,0)');g.addColorStop(.5,'#b3f2ff');g.addColorStop(1,'rgba(125,227,255,0)');
      c.fillStyle=g;c.globalAlpha=clamp(power*(.044+.028*cos(t*.63+i*2)));
      c.fillRect(-width,0,2*width,163);c.restore();
    }
    c.restore();
  }
  const fish=new Path2D('M-3 0 Q-1 -1.65 1.4 -.8 L2.8 0 Q1 1.7 -1 .85Z');
  function shoal(c,scene,t,power){
    const lab=scene==='lab',gallery=scene==='gallery';
    const duration=lab?27:42,phase=wrap(t/duration+.34);
    const x=lab?282+phase*117:gallery?50+phase*475:phase*600-60;
    const y=lab?112:gallery?100:scene==='station'?44:58;
    for(let i=0;i<9;i++){
      const q=t*.67+i,scale=(.62+.58*seed(i+2))*(lab?.64:1);
      const offset=seed(i+4)*49;
      c.save();c.translate(x-offset+sin(q)*1.6,y+(seed(i+12)-.5)*(lab?10:21)+sin(q*.7)*2);
      c.scale(scale,scale);c.rotate(.09*cos(q));
      c.globalAlpha=clamp(power*(.42+.2*seed(i)));
      c.fillStyle='#063c52';c.fill(fish);
      const tail=-4.5+.7*sin(t*6+i);
      c.beginPath();c.moveTo(-2,0);c.lineTo(tail,-1.2);c.lineTo(tail,1.2);c.fill();
      c.fillStyle='#c9f4e3';c.fillRect(-.9,-.85,2.2,.35);c.restore();
    }
  }
  function drift(c,t,power){
    c.fillStyle='#c6f5f8';
    for(let i=1;i<=86;i++){
      const d=seed(i),x=(seed(i+127)*480+t*(.9+2.7*d))%480;
      const y=wrap(seed(i+240)-t*(.003+.006*d))*170+1.9*sin(i+t*.45);
      c.globalAlpha=clamp(power*(.12+.09*sin(i+t*.6))*ease((166-y)/28));
      c.beginPath();c.arc(x,y,.23+.5*d,0,tau);c.fill();
    }
  }
  // Flow follows the gap between the deck and the coral bank, then bends
  // around the middle receiver into the foreground channel.
  function channel(c,t,slow,power){
    const path=[[218,108],[225,135],[245,163],[269,189],[301,213],[330,266]];
    c.save();c.fillStyle='#d5fff9';
    for(let i=0;i<56;i++){
      const u=wrap(seed(i+91)+t*(slow?.047:.121)*(.82+.34*seed(i)));
      const n=u*5,j=Math.floor(n),k=n-j,a=path[j],b=path[j+1];
      const width=12+u*18;
      const x=a[0]+(b[0]-a[0])*k+width*(seed(i+211)-.5)+2*sin(t*.9+i+u*7);
      const y=a[1]+(b[1]-a[1])*k;
      c.globalAlpha=clamp(power*.58*ease(u*6)*ease((1-u)*5)*(.5+.5*seed(i)));
      c.beginPath();c.ellipse(x,y,.34+.34*u,.5+u*(slow?.48:1.55),-.74,0,tau);c.fill();
    }
    c.restore();
  }
  function shrimp(c,t,power){
    c.save();c.globalAlpha=clamp(.86*power);
    for(let i=0;i<6;i++){
      const phase=t*.64+i*3.1, dart=ease((sin(phase)-.55)*2.25);
      c.save();c.translate(325+seed(i+8)*51+4*sin(phase)+dart*4,131+seed(i+31)*17+2*cos(phase)-dart*3);
      c.rotate(-.25+.17*sin(phase));c.scale(.7+seed(i)*.45,.8);
      c.lineWidth=1.35;c.strokeStyle='#ffb064';
      c.beginPath();c.moveTo(-3,1);c.quadraticCurveTo(-2,-1.7,1,0);c.stroke();
      c.lineWidth=.34;c.strokeStyle='#ffe0a6';c.beginPath();c.moveTo(1,0);c.quadraticCurveTo(3,-2,5,-2);c.stroke();
      c.fillStyle='#fff0c1';c.fillRect(.3,-.6,1,1);c.restore();
    }
    c.restore();
  }
  function lamp(c,x,y,r,power,lit){
    c.save();c.globalCompositeOperation='screen';c.globalAlpha=clamp(power);
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#fff');g.addColorStop(.18,lit?'#4ef2cd':'#ffc684');g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
  }
  function badge(c,x,y,label,active){
    c.save();c.translate(x,y);
    c.fillStyle='rgba(4,23,36,.82)';c.strokeStyle=active?'#73fbe1':'#f3d09d';
    c.lineWidth=.85;c.beginPath();c.arc(0,0,10,0,tau);c.fill();c.stroke();
    c.fillStyle=c.strokeStyle;c.font='bold 12px sans-serif';c.textAlign='center';c.textBaseline='middle';
    const m=c.measureText(label);
    const dx=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2;
    const dy=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
    c.fillText(label,dx||0,dy||0);c.restore();
  }
  // The valve flange sits against the right edge of the pier post.
  // Match the plate's detail and underwater light once per equipment sprite.
  const equipment=new WeakMap();
  function submerged(img,valve=false,covered=false){
    if(equipment.has(img))return equipment.get(img);
    const size=valve?132:260;
    const ctx=surface(size,size);
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(img,0,0,size,size);
    // Keep the red wheel identifiable. Mute the stronger brass on the locker.
    ctx.save();
    ctx.globalCompositeOperation='saturation';
    // The present-day coral needs the same colour range as the surrounding reef.
    ctx.fillStyle=covered?'rgba(128,128,128,.06)':valve?'rgba(128,128,128,.12)':'rgba(128,128,128,.45)';
    ctx.fillRect(0,0,size,size);
    ctx.restore();
    // The valve rotates clockwise on the pier, so its left edge faces the light.
    const light=ctx.createLinearGradient(0,0,valve?size:0,valve?0:size);
    light.addColorStop(0,'rgba(182,217,214,.21)');
    light.addColorStop(.5,'rgba(77,127,137,.16)');
    light.addColorStop(1,'rgba(21,51,63,.29)');
    ctx.globalAlpha=covered ? .28 : valve ? .58 : 1;
    ctx.fillStyle=light;
    ctx.fillRect(0,0,size,size);
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='destination-in';
    ctx.drawImage(img,0,0,size,size);
    equipment.set(img,ctx.canvas);
    return ctx.canvas;
  }
  function drawValve(c,img,fade){
    if(!img?.naturalWidth)return;
    const valveSprite=submerged(img,true);
    c.save();c.globalAlpha=fade;
    // The post ends at x=169. The sprite base sits 13.6 units below its centre.
    c.translate(182,185);c.rotate(Math.PI/2);
    c.fillStyle='rgba(4,26,34,.5)';
    c.fillRect(-16,12,32,3);
    c.drawImage(valveSprite,-19,-19,38,38);c.restore();
  }
  // Blend premultiplied colours in isolation so overlapping metal stays opaque.
  const blend=surface(260,260);
  let fromCover=0,toCover=0,coverStart=-1000;
  function coverAt(time){
    return fromCover+(toCover-fromCover)*ease((time-coverStart)/650);
  }
  function drawLocker(c,images,cover,opacity){
    const bare=images['locker-exposed'],reef=images['locker-covered'];
    if(!bare?.naturalWidth||!reef?.naturalWidth)return;
    const exposed=submerged(bare),covered=submerged(reef,false,true);
    let sprite=cover<.5?exposed:covered;
    if(cover>0&&cover<1){
      blend.clearRect(0,0,260,260);
      blend.save();
      blend.globalAlpha=1-cover;
      blend.drawImage(exposed,0,0);
      blend.globalCompositeOperation='lighter';
      blend.globalAlpha=cover;
      blend.drawImage(covered,0,0);
      blend.restore();
      sprite=blend.canvas;
    }
    c.save();c.globalAlpha=opacity;
    c.shadowColor='rgba(0,15,22,.58)';c.shadowBlur=5;c.shadowOffsetY=3;
    c.drawImage(sprite,307.5,162.5,81,81);c.restore();
  }
  let previous,transition=-1000,changed=[-1000,-1000,-1000];
  function onView(v,instant){
    const now=performance.now();
    const entering=!previous||previous.scene!==v.scene;
    if(entering||instant)transition=instant?-1000:now;
    if(v.scene==='platform'){
      const target=v.period==='present'&&!v.diverted?1:0;
      if(entering||instant||target!==toCover){
        fromCover=entering||instant?target:coverAt(now);
        toCover=target;
        coverStart=now;
      }
    }
    if(previous) v.aligned.forEach((value,i)=>{if(value!==previous.aligned[i])changed[i]=now;});
    previous=v;
  }
  function draw(c,time,s,fx){
    const v=s.view,scene=v.scene,past=v.period==='past',still=fx.reduceMotion;
    const t=still?0:time/1000,fade=still?1:ease((time-transition)/650);
    const amount=k=>fade*fx.amount(k);
    c.save();c.scale(2.8,2.8);
    caustics(c,scene,t,amount('caustics'));
    if(scene==='station'&&!still) stationWater(c,t,amount('shimmer'));
    c.save();c.clip(openWater[scene],'evenodd');
    sun(c,t,amount('sun'),scene==='lab');
    shoal(c,scene,t,amount('shoal'));
    drift(c,t,amount('plankton'));c.restore();
    const f=s.facts;
    if(scene==='gallery'){
      // Pin the print to the sloping steel fascia. The desk papers and lab
      // notebook already belong to the plates and hold the removable letters.
      const print=fx.images.team;
      if(s.objects?.some(o=>o.id==='photo')&&print?.naturalWidth){
        c.save();c.globalAlpha=fade;
        c.transform(1,.125,.02,1,307,184);
        c.fillStyle='rgba(2,12,17,.6)';c.fillRect(-14.6,-8.6,30,19.5);
        c.fillStyle='#bab5a1';c.fillRect(-15,-10,30,19.5);
        c.drawImage(print,60,55,1125,726,-14,-9,28,17.5);
        c.fillStyle='rgba(43,70,83,.38)';c.fillRect(-15,-10,30,19.5);
        c.fillStyle='#262e30';c.fillRect(-2,-11,4,3);
        c.fillStyle='#8c948d';c.fillRect(-2,-11,4,.8);
        c.restore();
      }
      if(!past&&f.wired)lamp(c,73,137,9,.8,true);
    }
    if(scene==='platform'){
      channel(c,t,!v.diverted,amount('current'));
      drawValve(c,fx.images.valve,fade);
      drawLocker(c,fx.images,still?toCover:coverAt(time),fade);
      shrimp(c,t,amount('shoal'));
      [[174,93],[235,181],[423,162]].forEach(([x,y],i)=>{
        const locked=v.aligned[i],k=locked?(still?1:ease((time-changed[i])/760)):0;
        lamp(c,x,y,4+4*k,amount('array')*(.35+.53*k),locked);
      });
    }
    if(scene==='lab'&&v.wired) for(const [x,y] of [[198,159],[236,155],[272,150]]) lamp(c,x,y,3,amount('array')*.65,true);
    if(scene==='gallery'||scene==='station'){
      const [x,y]=scene==='station'?[99,89]:[284,155];
      lamp(c,x,y,5,amount('array')*(v.passive?.76:.36+.15*cos(t*1.6)),v.passive);
    }
    // Receiver labels belong to the equipment even after its hotspots retire.
    for(const obj of level.objects){
      if(obj.scene!==scene||!obj.badge||!obj.periods.includes(v.period))continue;
      const [x,y,label,index]=obj.badge;
      badge(c,x,y,label,v.aligned[index]);
    }
    c.restore();
  }
  level.effects={draw,onView};
})();
