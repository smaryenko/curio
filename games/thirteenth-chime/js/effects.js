/* The controller supplies the phase. Frame time only interpolates its appearance. */
(function () {
  'use strict';
  const level = LM.levels['thirteenth-chime'];
  const tau = 2*Math.PI;
  let previous, changed = 0, switched = -1000;
  let audio, soundBus, enabled = false;
  level.debugEffects = [
    ['mist','Drifting mist'], ['moths','Lamp moths'], ['workshop','Workshop light'],
    ['steam','Vent steam'], ['dust','Dust and condensation']
  ];
  level.audio = {
    label:{en:'Sound effects', uk:'Звукові ефекти'},
    setEnabled(value) {
      enabled = value;
      if (enabled) enableSound();
      else if (soundBus) { soundBus.disconnect(); soundBus = null; }
    }
  };
  // A single cast bell, with a shorter auxiliary hammer. No audio files required.
  function enableSound() {
    if (!enabled) return;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      if (!audio) audio = new Context();
      if (audio.state === 'suspended') audio.resume().catch(()=>{});
    } catch (_) { /* Captions also convey each event. */ }
  }
  // Browsers may suspend a saved opt-in until the next user gesture.
  window.addEventListener('pointerdown', enableSound);
  window.addEventListener('keydown', enableSound);
  function bell(auxiliary) {
    if (!enabled || !audio || audio.state !== 'running') return;
    if (!soundBus) {
      soundBus = audio.createGain();
      soundBus.connect(audio.destination);
    }
    const now = audio.currentTime;
    [1,2.01,2.68,4.14,5.43].forEach((ratio,i) => {
      const osc = audio.createOscillator(), gain = audio.createGain();
      osc.frequency.value = (auxiliary ? 493 : 294)*ratio;
      gain.gain.setValueAtTime(0,now);
      gain.gain.linearRampToValueAtTime(.065/(1+i),now+.008);
      gain.gain.exponentialRampToValueAtTime(.00001,now+2.6/(1+.38*i));
      osc.connect(gain).connect(soundBus);
      osc.start(now); osc.stop(now+2.7);
    });
  }
  let lastBeat = -1;
  function onView(v) {
    const now = performance.now();
    if (!previous || previous.phase !== v.phase || previous.period !== v.period || previous.run !== v.run) {
      changed = now;
      lastBeat = -1;
      if (v.phase === 'strike') bell(true);
      if (v.phase === 'idle' && soundBus) { soundBus.disconnect(); soundBus = null; }
    }
    if (previous && previous.routed !== v.routed) switched = now;
    previous = v;
  }
  function draw(c,time,s,fx) {
    const v = s.view, still = fx.reduceMotion;
    const age = Math.max(0,time-changed), beat = Math.floor(age/475);
    const stroke = v.phase === 'count' && beat < 12;
    if (stroke && beat !== lastBeat) { lastBeat = beat; bell(false); }
    const strike = v.phase === 'strike';
    const pulse = still ? 0 : stroke ? Math.exp(-(age%475)/150) : strike ? Math.exp(-age/290) : 0;
    const load = v.active ? (still ? 1 : Math.min(1,age/680)) : 0;
    const t = still ? 0 : time/1000;
    c.save();
    c.scale(2,2);
    function glow(x,y,r,color,amount) {
      c.save();
      c.globalAlpha = Math.min(1, amount);
      const g = c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,color); g.addColorStop(1,'transparent');
      c.fillStyle=g;
      c.fillRect(x-r,y-r,r*2,r*2);
      c.restore();
    }
    function line(x,y,u,w,color,size) {
      c.beginPath(); c.moveTo(x,y); c.lineTo(u,w);
      c.lineCap='round'; c.strokeStyle=color; c.lineWidth=size; c.stroke();
    }
    function needle(x,y,angle,length,color) {
      line(x,y,x+Math.cos(angle)*length,y+Math.sin(angle)*length,color,1.7);
    }
    function label(x,y,text) {
      c.save();
      c.font='bold 11px Georgia, serif'; c.textAlign='center';
      const width=c.measureText(text).width+18;
      c.fillStyle='rgba(12,18,29,.92)'; c.strokeStyle='#c19a60'; c.lineWidth=.8;
      c.fillRect(x-width/2,y-13,width,20); c.strokeRect(x-width/2,y-13,width,20);
      c.fillStyle='#ffe3a7'; c.fillText(text,x,y);
      c.restore();
    }
    // Drifting layers are clipped to the backdrop, leaving the clues sharp.
    function mist() {
      const strength = fx.amount('mist');
      if (!strength) return;
      c.save();
      c.beginPath();
      c.rect(0,0,620,416);
      c.moveTo(77,266); c.lineTo(161,226); c.lineTo(161,176);
      c.lineTo(283,113); c.lineTo(278,65); c.lineTo(314,12);
      c.lineTo(354,62); c.lineTo(346,181); c.lineTo(541,272);
      c.lineTo(541,302); c.lineTo(310,412); c.lineTo(77,288);
      c.closePath(); c.clip('evenodd');
      c.globalCompositeOperation='screen';
      for (let i=0;i<14;i++) {
        const x=((i*197+t*(6+i%4))%1000)-190;
        const y=95+(i*79)%260+10*Math.sin(t*.28+i);
        c.save(); c.translate(x,y); c.scale(1,.17+.05*Math.cos(t*.3+i));
        glow(0,0,105+i%4*22,'#83adc7',strength*(.055+.025*Math.sin(t*.6+i)));
        c.restore();
      }
      c.restore();
    }
    function moth(x,y,index,light) {
      if (still || !fx.amount('moths')) return;
      const a=t*(1.9+index*.17)+index*4;
      const dx=(17+8*Math.cos(a*.51))*Math.sin(a);
      const dy=Math.cos(a*1.6)*11+6*Math.sin(a*.67)+12*(1-light);
      const wing=.35+.65*Math.abs(Math.sin(t*21+index));
      c.save(); c.translate(x+dx,y+dy); c.rotate(.65*Math.sin(a*2));
      c.globalAlpha=Math.min(1,fx.amount('moths')*(.22+.61*light));
      c.fillStyle='#ffe2a4';
      for(const side of [-1,1]) {
        c.beginPath(); c.ellipse(side*wing,-.3,1.3*wing,.65,side*-.6,0,tau); c.fill();
      }
      c.restore();
    }
    function motes(x,y,w,h,amount) {
      if (still || !amount) return;
      c.save(); c.fillStyle='#ffe4b2';
      for (let i=0;i<30;i++) {
        const f=(t*(.03+.009*(i%5))+i*.618)%1;
        c.globalAlpha=Math.min(1,.58*amount*Math.sin(f*Math.PI)**2);
        c.beginPath();
        c.arc(x+(i*43.27)%w+6*Math.sin(t*.9+i),y-f*h,.45+.25*(i%3),0,tau);
        c.fill();
      }
      c.restore();
    }
    if (v.scene === 'square') {
      mist();
      const past = v.period === 'past';
      const warmth = fx.amount('workshop')*(past ? .9 : .22);
      c.save(); c.globalCompositeOperation='screen';
      const flicker=.84+.08*Math.sin(3*t)+.06*Math.sin(7.7*t);
      glow(258,217,58,past?'#ffad4c':'#94b9ed',warmth*flicker);
      glow(187,231,20,past?'#ffac49':'#789ec5',warmth*flicker);
      glow(253,238,32,'#ffb858',warmth*.36);
      c.restore();
      motes(213,255,80,74,fx.amount('dust')*(past?1:.48));
      // Light the two glass panes separately, preserving each iron mullion.
      // Ground spill follows the paving plane and stops at the diorama edge.
      const light = v.lampsDark ? 1-load : 1;
      const lamps = [[132.7,188,134,267],[309.8,271,310,351],[480.6,194,480,272]];
      c.save();
      c.beginPath();
      c.moveTo(81,267); c.lineTo(310,157); c.lineTo(540,275); c.lineTo(309,375);
      c.closePath(); c.clip();
      c.globalCompositeOperation='soft-light';
      for (const [,,x,y] of lamps) {
        c.save(); c.translate(x,y); c.scale(1,.48);
        glow(0,0,96,'#ffb04e',light*.86*fx.amount('glow'));
        c.restore();
      }
      c.restore();
      c.globalCompositeOperation='screen';
      for (const [x,y] of lamps) {
        const a = light*(.97+.015*Math.sin(t*3+x)+.012*Math.sin(t*7+x));
        c.save(); c.translate(x,y);
        for (const side of [-1,1]) {
          c.save(); c.scale(side,1);
          c.beginPath(); c.moveTo(.85,-4.7); c.lineTo(8.7,-8);
          c.lineTo(5.5,4.2); c.lineTo(.85,6.6); c.closePath(); c.clip();
          const pane = c.createRadialGradient(2.6,.6,.4,3,0,10);
          pane.addColorStop(0,'#fff9d9'); pane.addColorStop(.34,'#ffe4a0');
          pane.addColorStop(.72,'#e99b46'); pane.addColorStop(1,'#975622');
          c.globalAlpha = a*(side===1 ? .97 : .83);
          c.fillStyle=pane; c.fillRect(0,-9,10,17);
          c.restore();
        }
        const bloom = a*fx.amount('glow');
        glow(0,0,13,'#ffda88',bloom*.40);
        glow(0,1,29,'#ffb352',bloom*.25);
        glow(0,2,63,'#f5943e',bloom*.10);
        c.restore();
      }
      c.globalCompositeOperation='source-over';
      lamps.forEach(([x,y],i)=>moth(x,y,i,light));
      // The clock ticks toward midnight, then holds during the test.
      if (v.phase === 'idle') {
        const angle=Math.floor(t)*tau/60;
        line(331,135,331+9*Math.sin(angle),135-12*Math.cos(angle),'#90432e',.7);
      }
      line(331,135,331,122,'#452e20',1);
      line(331,135,330+4*pulse,126,'#392516',1.8);
      // Match the close-up: a fixed red minimum and a separate live needle.
      line(435,243,428.5,250,'#a02222',1.45);
      const pressureAngle = -.92 + (v.pressureLow ? 3.56*load : 0);
      line(435,243,435+9*Math.cos(pressureAngle),243+11*Math.sin(pressureAngle),'#211d1b',1.35);
      c.fillStyle='#372c24';
      c.beginPath(); c.arc(435,243,1.35,0,tau); c.fill();
      if (v.active) {
        for (let i=0;i<32;i++) {
          const f=(t*.51+i/32)%1;
          glow(357+Math.sin(i*31+f*3)*(6+10*f)+f*16,327-f*75,7+f*18,'#e1f4fe',load*.55*(1-f)*fx.amount('steam'));
        }
      }
      if (stroke || strike) label(385,113,strike ? 'XIII' : String(beat+1));
    } else {
      label(390,49,LM.t({en:'↑ Square',uk:'↑ Площа'}));
      if (stroke || strike) label(311,109,strike ? 'XIII' : String(beat+1));
      motes(125,287,360,182,fx.amount('dust'));
      // Condensation collects on the horizontal main and drips to the floor.
      if (!still && fx.amount('dust')) {
        const f=(t*.42)%1, fall=Math.max(0,(f-.59)/.29);
        c.save(); c.globalAlpha=Math.min(1,fx.amount('dust')*.7);
        c.strokeStyle='#add2df'; c.lineWidth=.65;
        c.beginPath();
        if (fall<1) {
          c.ellipse(255,209+94*fall*fall,.5+Math.min(f,.59),.6+f*2,0,0,tau);
        } else {
          const r=(f-.88)*75; c.globalAlpha*=Math.max(0,1-r/9);
          c.ellipse(255,303,r,r*.35,0,0,tau);
        }
        c.stroke(); c.restore();
      }
      // Highlight the live branch, following the bends of the original pipes.
      const route = v.routed ? [[443,230],[416,234],[382,236],[367,211],[354,211]] :
        [[152,198],[222,184],[250,202],[281,207]];
      c.save();
      c.globalCompositeOperation='screen';
      c.lineJoin='round'; c.lineWidth=3; c.strokeStyle=v.routed?'#ffc478':'#bfe4ff';
      c.globalAlpha=.32+.58*load;
      c.setLineDash([6,8]); c.lineDashOffset=-t*(v.active?36:8);
      c.beginPath(); route.forEach(([x,y])=>c.lineTo(x,y)); c.stroke(); c.restore();
      const f=still?1:Math.min(1,Math.max(0,(time-switched)/650));
      if (f<1) {
        const angle=3.48+3.33*(v.routed?f:1-f);
        const x=336+72*Math.cos(angle), y=225+60*Math.sin(angle);
        line(336,225,x,y,'#906534',8); line(336,224,x,y-1,'#e1be7a',2);
        glow(x,y,13,'#fff1c1',1);
      }
      needle(434,181,2.35+.045*Math.sin(t*4)+(v.routed ? .58+1.85*load:0),12,'#482817');
      if (v.active) {
        for (let i=0;i<6;i++) needle(181,257,i*tau/6+t*3,17,'#927b59');
        glow(180,257,38,'#f1a655',.33);
        needle(419,235,load*1.55,14,'#e8bd7a');
      }
    }
    c.restore();
  }
  level.effects = {onView,draw};
})();
