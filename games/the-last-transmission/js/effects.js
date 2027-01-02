/* Lunar surface maps: NASA Goddard SVS, CGI Moon Kit, LROC/LOLA.
 * https://svs.gsfc.nasa.gov/4720/ — embedded JPEGs allow local file pixel access. */
(function () {
  function surface(w,h) {
    const c = document.createElement('canvas');
    c.width=w; c.height=h;
    return c.getContext('2d');
  }

  function sampler(img) {
    const w=img.naturalWidth, h=img.naturalHeight, g=surface(w,h);
    g.drawImage(img,0,0);
    const pixels=g.getImageData(0,0,w,h).data;
    return function(u,v) {
      const x=u*w, y=Math.max(0,Math.min(h-1.001,v*h));
      const i=4*(Math.floor(x)+w*Math.floor(y)), a=x%1, b=y%1;
      const j=i+w*4;
      return (1-b)*(pixels[i]*(1-a)+pixels[i+4]*a)+b*(pixels[j]*(1-a)+pixels[j+4]*a);
    };
  }

  // Orthographic near side. Relief perturbs the local incidence angle along
  // the solar azimuth. Keep the unlit limb opaque so it eclipses the stars.
  function lunarDisc(images) {
    const color=sampler(images.albedo), elevation=sampler(images.height);
    const n=416, g=surface(n,n), frame=g.createImageData(n,n);
    for(let row=0; row<n; row++) for(let col=0; col<n; col++) {
      const x=(col+.5)*2/n-1, y=(row+.5)*2/n-1;
      const r2=x*x+y*y;
      if(r2>=1) continue;
      const z=Math.sqrt(1-r2);
      const u=.5+Math.atan2(x,z)/(2*Math.PI), v=.5+Math.asin(y)/Math.PI;
      const slope=(elevation(u+.001,v+.0007)-elevation(u-.001,v-.0007))*.004;
      const sun=Math.max(0,-.87*x-.32*y-.375*z+slope);
      const light=Math.sqrt(sun/(sun+z+.02));
      const value=4+color(u,v)*(.045+1.52*light);
      const i=4*(row*n+col);
      frame.data.set([value*1.02,value,value*.96,255],i);
    }
    g.putImageData(frame,0,0);
    return g.canvas;
  }

  // Cache a seamless tile in display pixels so stars stay small on phones.
  function skyTile() {
    const size=1536, g=surface(size,size);
    let seed=196704;
    function random() {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    }
    for(let i=0;i<1950;i++) {
      const x=random()*size, y=random()*size, power=random()**6;
      const tone=random(), radius=.46+power*.95;
      g.fillStyle=tone<.16?'#ffdbb0':tone>.68?'#bed8ff':'#edf2ff';
      g.globalAlpha=.22+power*.78;
      g.beginPath(); g.arc(x,y,radius,0,2*Math.PI); g.fill();
      if(power>.84) {
        g.globalAlpha=.065;
        g.beginPath(); g.arc(x,y,3,0,2*Math.PI); g.fill();
      }
    }
    return g.canvas;
  }

  const waveform=LM.levels['the-last-transmission'].waveform;
  let moon, tile;
  // Project the station pane into the face-on glass. The rear wall rises
  // toward the right. Rectify the pane without distorting the lunar disc.
  function windowSky(dx,dy,brightness) {
    if (!LM.ui.sheets.isOpen()) return;
    const frames=document.querySelectorAll('.observation-window, .journal-grid [data-key="key"] .card-art');
    for (const frame of frames) {
      let pane=frame.querySelector('.window-sky');
      if(!pane) {
        pane=document.createElement('canvas');
        pane.className='window-sky';
        pane.setAttribute('aria-hidden','true');
        pane.width=1000; pane.height=566;
        frame.querySelector('img').after(pane);
      }
      const g=pane.getContext('2d');
      g.fillStyle='#070d17';
      g.fillRect(0,0,1000,566);
      g.globalAlpha=brightness;
      g.drawImage(tile,dx*3-200,dy*3-200);
      g.globalAlpha=1;
      const x=(381+dx-273)/322;
      const y=(253+dy-(202-66*x))/177;
      const diameter=110*1000/322;
      g.drawImage(moon,x*1000-diameter/2,y*566-diameter/2,diameter,diameter);
    }
  }
  LM.levels['the-last-transmission'].effects={
    background(ctx,t,state,fx) {
      if(!moon) moon=lunarDisc(fx.images);
      if(!tile) tile=skyTile();
      const drift=fx.reduceMotion?0:Math.sin(t/43000)*fx.amount('drift');
      const dx=drift*10-fx.look()[0]*5, dy=drift*3-fx.look()[1]*4;
      ctx.save();
      const transform=ctx.getTransform();
      ctx.resetTransform();
      const w=ctx.canvas.width,h=ctx.canvas.height;
      const sky=ctx.createRadialGradient(.21*w,.29*h,0,.21*w,.29*h,Math.max(w,h));
      sky.addColorStop(0,'#080e18'); sky.addColorStop(1,'#010205');
      ctx.fillStyle=sky; ctx.fillRect(0,0,w,h);
      // Keep the nebula in the outer corners. Only the distant sky rotates
      // in portrait, leaving the station, stars and lunar projection untouched.
      const dust=fx.images.nebula;
      if(dust?.naturalWidth){
        ctx.save();
        ctx.translate(w/2,h/2);
        if(h>w)ctx.rotate(Math.PI/2);
        const cover=Math.max(Math.max(w,h)/dust.naturalWidth,Math.min(w,h)/dust.naturalHeight);
        const dw=dust.naturalWidth*cover,dh=dust.naturalHeight*cover;
        ctx.globalAlpha=.83;
        ctx.drawImage(dust,-dw/2,-dh/2,dw,dh);
        ctx.restore();
      }
      const step=tile.width*(.7+.3*Math.min(2,window.devicePixelRatio||1));
      const ox=(transform.e*.1+dx*transform.a)%step;
      const oy=(transform.f*.1+dy*transform.a)%step;
      ctx.globalAlpha=Math.min(1,.82*fx.amount('stars'));
      for(let x=ox-step;x<w;x+=step) for(let y=oy-step;y<h;y+=step)
        ctx.drawImage(tile,x,y,step,step);
      ctx.restore();
      ctx.drawImage(moon,326+dx,198+dy,110,110);
      windowSky(dx,dy,Math.min(1,.82*fx.amount('stars')));
    },
    draw(ctx,t,state,fx) {
      ctx.save();
      const glass=ctx.createLinearGradient(285,180,510,362);
      glass.addColorStop(0,'rgba(169,196,222,.045)');
      glass.addColorStop(.52,'rgba(169,196,222,0)');
      glass.addColorStop(1,'rgba(235,185,124,.055)');
      fx.path([[274,219],[294,199],[580,139],[593,156],[593,286],[574,307],[554,313],[403,352],[284,387],[274,375]]);
      ctx.fillStyle=glass; ctx.fill();
      if(state.facts.done){
        ctx.fillStyle='#98ffd1';
        ctx.globalAlpha=fx.reduceMotion?1:.76+.22*Math.sin(t/1200);
        ctx.beginPath();ctx.arc(1285,378,5,0,Math.PI*2);ctx.fill();
        ctx.globalAlpha=1;
      }
      if(state.facts.light) {
        const lamp=ctx.createRadialGradient(690,327,1,690,327,145);
        lamp.addColorStop(0,'rgba(255,219,141,.65)');
        lamp.addColorStop(1,'rgba(255,171,66,0)');
        ctx.fillStyle=lamp;
        ctx.fillRect(545,182,290,290);
      }
      ctx.globalAlpha=Math.min(1,.72*fx.amount('signal'));
      ctx.strokeStyle='#a0e9a1'; ctx.lineWidth=1.6;
      ctx.beginPath();
      waveform.forEach((peak,i)=>{
        const x=60*i/(waveform.length-1);
        ctx.lineTo(881+x,225+x*.14-12*peak);
      });
      ctx.stroke(); ctx.restore();
    }
  };
})();
