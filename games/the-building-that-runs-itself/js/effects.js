(function(){
  'use strict';
  const L=LM.levels['the-building-that-runs-itself'];
  for(const name of L.quarters)L.plates[name]='assets/'+name+'.png';
  L.plates.pendant=L.art('pendant');
  L.debugEffects=[['parallax','Room depth'],['daylight','Moving reflections'],
    ['air','Air and steam'],['drive','Turbine motion'],['lamps','Status lamps'],['flow','Water and mist'],['core','Core filaments']];
  const lights={
    workshop:[[706,484],[1168,416]],energy:[[449,459],[790,606]],control:[[403,414],[704,405],[937,409]],
    greenhouse:[[934,383]],utilities:[[1136,607]],entrance:[[328,603],[421,584],[496,565]]
  };
  function glow(c,x,y,r,color,strength){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,'transparent');
    c.save();c.globalAlpha=Math.min(1,strength);
    c.globalCompositeOperation='lighter';c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
  }
  function badge(c,x,y,label,size){
    c.save();
    c.font='600 '+size+'px system-ui';
    const w=c.measureText(label).width+size*1.6;
    c.fillStyle='#061d24ed';c.strokeStyle='#eec184';c.lineWidth=size*.065;
    c.beginPath();c.roundRect(x-w/2,y-size,w,size*2,size);c.fill();c.stroke();
    c.fillStyle='#ffe0a6';c.textAlign='center';c.textBaseline='middle';c.fillText(label,x,y);
    c.restore();
  }
  function indicators(c,v,time,fx){
    const active=v.stage===2;
    const pulse=.78+.18*Math.cos(time/450);
    for(const [x,y] of lights[v.scene]||[]){
      glow(c,x,y,32,active?'#09f6c0':'#ff9810',pulse*fx.amount('lamps'));
    }
    if(v.scene==='control'&&active){
      c.save();
      c.strokeStyle='#5ce5cf';c.lineWidth=3;
      c.globalAlpha=Math.min(1,.74*fx.amount('lamps'));
      for(const [x,y,w] of [[342,373,100],[548,343,151],[752,349,112],[898,372,89]]){
        c.beginPath();
        for(let i=0;i<w;i+=3)c.lineTo(x+i,y+Math.sin(i/9+time/700)*15);
        c.stroke();
        glow(c,x+w/2,y,62,'#0abcc9',.17*fx.amount('lamps'));
      }
      c.restore();
    }
    if(v.scene==='utilities'&&active){
      // The cart's load is a detail from the completed building plate.
      c.save();
      c.translate(239,578);c.transform(1,.14,0,1,0,0);
      c.beginPath();c.moveTo(0,53);c.lineTo(34,0);c.lineTo(139,2);c.lineTo(175,46);
      c.lineTo(174,118);c.lineTo(8,118);c.closePath();c.clip();
      c.drawImage(fx.images['building-awake'],113,1216,98,68,0,0,176,120);
      c.restore();
    }
    if(v.scene==='core'&&active){
      c.save();
      c.globalCompositeOperation='lighter';
      for(let i=0;i<29;i++){
        c.fillStyle=i===14?'#ffcd68':'#14ccbb';
        c.globalAlpha=Math.min(1,(.25+.17*Math.sin(i+time/700))*fx.amount('core'));
        const x=555+i*13;
        c.fillRect(x,187,4,212);c.fillRect(x,550,4,125);
      }
      glow(c,737,355,238,'#28b7ab',.45*fx.amount('core'));
      c.restore();
    }
    if(v.scene==='entrance'&&v.f.choice==='welcome'){
      for(let i=0;i<6;i++)glow(c,900+i*33,805-i*30,40,'#ffb741',pulse*fx.amount('lamps'));
    }
  }
  function testMachines(c,v,time,fx){
    const id=L.machineRooms.indexOf(v.scene);
    if(id===-1)return;
    const reading=L.reading(v.f,id);
    if(!reading)return;
    const [x,y]=[[943,381],[807,397],[1105,619]][id];
    const phase=time*(.4+reading*.12);
    glow(c,x,y,32,'#6cebd6',(.30+.13*Math.cos(phase/400))*fx.amount('lamps'));
  }
  // The near half of the angled starter is wider than the far half.
  const atriumSockets=[
    [657,703,66,53], [728,703,66,53],
    [655,759,70,63], [728,759,70,63]
  ];
  function fitQuarter(c,image,i){
    // Fill the recess to the bezel, leaving the central spindle exposed.
    c.save();
    c.translate(726.5,758);
    c.scale(i%2?1:-1,i<2?-1:1);
    const depth=i<2?58:65;
    const brass=c.createLinearGradient(0,0,72,depth);
    brass.addColorStop(0,'#b27839');
    brass.addColorStop(.5,'#ffde99');
    brass.addColorStop(1,'#b37633');
    c.fillStyle=brass;
    c.beginPath();
    c.ellipse(0,0,72.5,depth,0,0,Math.PI/2);
    c.ellipse(0,0,11,9,0,Math.PI/2,0,true);
    c.closePath();
    c.fill();
    c.restore();
    c.drawImage(image,...atriumSockets[i]);
  }
  let lastPlate,changedAt;
  L.effects={
    // Defer the surround until after plate effects so both share a single cutout.
    background(){},
    draw(c,ms,s,fx){
      const v=s.view,f=v.f,time=fx.reduceMotion?0:ms;
      c.save();
      if(lastPlate!==v.plate){
        changedAt=lastPlate?ms:ms-650;
        lastPlate=v.plate;
      }
      L.atmosphere(c,time,v,fx,Math.min(1,(ms-changedAt)/650));
      if(v.scene==='building'){
        if(v.stage===2)glow(c,832,686,100,'#23ecd0',.18*fx.amount('core'));
      }else{
        if(v.scene==='control'){
          // Set the archive print inside the tilted frame behind the desk.
          c.save();
          c.translate(1161,320);c.transform(1,.15,0,1,0,0);
          c.drawImage(fx.images.greenhouse,367,0,714,1086,0,0,102,155);
          c.restore();
        }
        if(v.scene==='greenhouse')L.drawChanges(c,f,fx.images.changes);
        testMachines(c,v,time,fx);
        if(v.stage)indicators(c,v,time,fx);
        if(v.scene==='entrance'){
          for(const [i,name] of L.quarters.entries()){
            if(f.installed.includes(name))fitQuarter(c,fx.images[name],i);
          }
          if(v.stage===2)c.drawImage(fx.images.pendant,712,745,28,26);
        }
      }
      L.surround(c,v,fx);
      if(v.scene!=='building')badge(c,82,73,'←',48);
      c.restore();
    }
  };
})();
