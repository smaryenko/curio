(function(){
  'use strict';
  const L=LM.levels['the-building-that-runs-itself'];
  const tau=Math.PI*2;
  // The district moves behind the stationary building. Only light
  // and particles move independently, never copies of the room artwork.
  const surfaces={
    building:[[297,71,520,87],[733,597,181,173],[142,1144,226,137]],
    entrance:[[513,425,183,148],[998,411,112,192]],
    core:[[552,183,411,496]],utilities:[[350,318,212,306],[593,292,217,310]],
    workshop:[[248,318,209,221],[812,720,418,120]],
    greenhouse:[[327,179,741,142],[754,332,135,187]],
    control:[[344,306,549,78],[948,563,117,80]],
    energy:[[463,303,227,144],[759,402,294,174]]
  };
  function glass(c,scene,time,look,amount){
    c.save();c.globalCompositeOperation='screen';
    for(const [x,y,w,h] of surfaces[scene]){
      const mid=x+w*(.5+.36*Math.sin(time*.00074+x)+look*.18);
      const width=w*.34;
      const band=c.createLinearGradient(mid-width,y,mid+width,y+width*.48);
      for(const [stop,alpha] of [[0,0],[.42,.09],[.45,.24],[.53,.1],[.6,.02],[.64,.12],[1,0]])
        band.addColorStop(stop,'rgba(255,235,192,'+alpha*amount+')');
      c.fillStyle=band;
      c.beginPath();c.roundRect(x,y,w,h,Math.min(w,h)*.17);c.fill();
    }
    c.restore();
  }
  function water(c,x,y,rx,ry,time,strength){
    c.save();c.translate(x,y);c.scale(rx,ry);
    c.beginPath();c.arc(0,0,1,0,tau);c.clip();
    for(let i=0;i<5;i++){
      const d=(time/3150+i*.2)%1;
      c.beginPath();c.ellipse(-.23,.05,d*1.35,d,0,0,tau);
      c.lineWidth=.065;c.strokeStyle='rgba(173,243,255,'+.52*(1-d)*strength+')';c.stroke();
    }
    c.restore();
  }
  function air(c,scene,t,dx,dy,strength){
    const overview=scene==='building',w=overview?1122:1448;
    c.save();c.globalCompositeOperation='screen';
    for(let i=0;i<54;i++){
      const z=.25+.75*((i*.618)%1);
      const phase=(i*.373+t*(.000038+.000048*z))%1;
      const x=w*(.15+.7*((i*.781)%1))+Math.sin(t*.00085+i)*23+dx*z*3;
      const y=(overview?148+(i%5)*253:494+Math.sin(i*17)*212)+(1-phase)*150+dy*z*3;
      c.fillStyle='rgba(255,231,163,'+Math.min(1,.82*strength*Math.sin(phase*Math.PI)*z)+')';
      c.beginPath();c.arc(x,y,1+2.7*z,0,tau);c.fill();
    }
    c.restore();
  }
  // Reflected blade highlights in the oblique plane of the two rotor faces.
  function rotor(c,x,y,rx,ry,t,strength){
    c.save();c.translate(x,y);c.transform(rx,rx*.26,0,ry,0,0);
    c.rotate(t*.0016);
    for(let i=0;i<18;i++){
      c.rotate(tau/18);
      c.fillStyle='rgba(241,218,162,'+strength*(i%3===0?.37:.16)+')';
      c.beginPath();c.arc(0,0,.92,0,.13);c.arc(0,0,.47,.3,.16,true);c.fill();
    }
    c.restore();
  }
  // A leaf releases, tumbles about its long axis, then settles into the canopy.
  function leaves(c,x,y,width,fall,t,scale,strength){
    for(let i=0;i<5;i++){
      const d=(t/9100+i*.231)%1;
      const swing=Math.sin(11*d+i*5);
      c.save();
      c.globalAlpha*=Math.min(1,strength*Math.sin(Math.PI*d)*1.6);
      c.translate(x+width*((i*.618)%1)+30*swing,y+fall*d);
      c.rotate(.9*swing+Math.PI*d);
      c.scale(scale,scale*Math.cos(d*15+i));
      c.fillStyle=i%2?'#a1aa37':'#dfbb56';
      c.beginPath();c.moveTo(-14,0);c.quadraticCurveTo(-3,-13,15,0);
      c.quadraticCurveTo(-2,12,-14,0);c.fill();
      c.strokeStyle='#675925';c.lineWidth=1.6;
      c.beginPath();c.moveTo(-14,0);c.lineTo(13,0);c.stroke();
      c.restore();
    }
  }
  function windowLight(c,scene,t,strength){
    const overview=scene==='building';
    const x=(overview?390:530)+185*Math.sin(t/4420);
    c.save();
    c.globalCompositeOperation='screen';
    c.translate(x,overview?215:520);
    c.rotate(-.43);
    c.scale(1,1.8);
    const g=c.createRadialGradient(0,0,0,0,0,340);
    g.addColorStop(0,'rgba(255,221,139,'+(.17*strength)+')');
    g.addColorStop(1,'rgba(255,205,127,0)');
    c.fillStyle=g;
    for(const a of [-271,-84,26,209])c.fillRect(a,-340,98,680);
    c.restore();
  }
  function vapor(c,x,y,time,strength){
    c.save();c.lineWidth=3;c.lineCap='round';
    for(let i=0;i<3;i++){
      c.beginPath();
      for(let j=0;j<39;j++){
        c.lineTo(x+i*7+Math.sin(time*.002-j*.16+i)*j*.15,y-j);
      }
      c.strokeStyle='rgba(255,251,225,'+strength*(.21+.11*Math.sin(time*.003+i))+')';c.stroke();
    }
    c.restore();
  }
  L.atmosphere=(c,time,v,fx,blend)=>{
    if(fx.reduceMotion||!blend)return;
    const scene=v.scene;
    const [lookX,lookY]=scene==='building'?[0,0]:fx.look();
    const depthScale=fx.amount('parallax')/Math.max(1,fx.zoom());
    const dx=lookX*12*depthScale,dy=lookY*8*depthScale;
    c.save();
    c.globalAlpha=blend;
    if(['building','entrance','greenhouse','control','workshop'].includes(scene))
      windowLight(c,scene,time,fx.amount('daylight'));
    if(scene==='building')leaves(c,175,130,335,140,time,.63,fx.amount('air'));
    if(scene==='greenhouse')leaves(c,241,358,248,298,time,1,fx.amount('air'));
    if(scene==='entrance')leaves(c,503,210,294,360,time,1,fx.amount('air'));
    glass(c,scene,time,lookX,fx.amount('daylight'));
    air(c,scene,time,dx,dy,fx.amount('air'));
    if(scene==='utilities'&&L.powered(v.f,2)){
      water(c,459,409,103,16,time,fx.amount('flow'));
      water(c,697,383,101,15,time+500,fx.amount('flow'));
    }
    if(v.stage){
      if(scene==='energy'){
        rotor(c,430,449,82,117,time,fx.amount('drive'));
        rotor(c,772,584,93,135,time,fx.amount('drive'));
      }
      if(scene==='building'){
        rotor(c,744,1204,39,48,time,fx.amount('drive'));
        rotor(c,870,1234,38,51,time,fx.amount('drive'));
        if(v.stage===2)vapor(c,378,476,time,fx.amount('air'));
        for(const x of [214,319]){
          water(c,x,1165,42,6,time+x*5,fx.amount('flow'));
          c.save();
          c.fillStyle='#ccf6ff';
          for(let i=0;i<18;i++){
            const phase=(time/2400+i*.618+x*.13)%1;
            c.globalAlpha=blend*Math.min(1,fx.amount('flow')*Math.sin(phase*Math.PI));
            c.beginPath();c.arc(x+Math.sin(i*15)*35,1244-phase*75,1+i%3,0,tau);c.fill();
          }
          c.restore();
        }
      }
    }
    c.restore();
  };
})();
