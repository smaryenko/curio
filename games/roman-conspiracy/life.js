LM.romeLife = (function(){
  function direction(row,heading,frame) {
    const vertical=Math.abs(Math.sin(heading))>.72;
    return {row,frame,vertical,reverse:vertical?Math.sin(heading)<0:Math.cos(heading)<0};
  }
  // Body centres and bottoms measured in the original transparent sheets.
  const centers=[[149,473,778,1109],[143,467,770,1099],[144,466,771,1098],[146,470,775,1100]];
  const bounds=[[4,300],[318,614],[631,930],[942,1254],[18,254],[346,555],[640,884],[963,1203]];
  function sprite(ctx,asset,pose,x,y,h) {
    const {row,frame,reverse,vertical}=pose;
    if(pose.pack && pose.pack!=='original') {
      // Each extra sheet pairs profile stride and passing poses with front/back views.
      const img=asset('people-'+pose.pack);
      if(!img) return;
      const cell=img.width/4, band=img.height/4;
      const col=vertical?(reverse?3:2):frame%2;
      const flip=vertical?frame>=2:reverse;
      const size=h*band/(band-(pose.pack==='nobles'?6:13));
      const lift=frame%2?h*.022:0;
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(flip?-1:1,1);
      ctx.fillStyle='#28150945';
      ctx.beginPath();ctx.ellipse(0,0,h*.21,h*.05,0,0,Math.PI*2);ctx.fill();
      ctx.drawImage(img,col*cell,row*band,cell,band,-size/2,-size+h*.02-lift,size,size);
      ctx.restore();
      return;
    }
    if(vertical) {
      const img=asset(row<4?'people-vertical':'pets-vertical');
      if(!img) return;
      const cell=img.width/4, col=(reverse?2:0)+(frame>>1);
      const top=row<4?[0,318,630,941][row]:[0,312,625,941][row-4];
      const end=row<4?[317,629,940,1254][row]:[310,623,940,1254][row-4];
      const width=h*cell/(end-top),lift=frame%2?h*.022:0;
      ctx.fillStyle='#28150945';ctx.beginPath();
      ctx.ellipse(x,y,h*.19,h*.055,0,0,Math.PI*2);ctx.fill();
      // The first two southbound pairs repeat the same leading foot.
      // Mirror the second step only for these symmetric costumes.
      const mirror=!reverse && row<2 && frame>=2;
      ctx.save();
      ctx.translate(x,y-lift);
      if(mirror) ctx.scale(-1,1);
      ctx.drawImage(img,col*cell,top,cell,end-top,-width/2,-h,width,h);
      ctx.restore();
      return;
    }
    const img=asset(row<4?'people-walk':'pets-walk');
    if(!img) return;
    const [top,bottom]=bounds[row],width=img.width/4;
    const factor=h/(bottom-top);
    const center=row<4?centers[row][frame]-frame*width:width/2;
    ctx.save();ctx.translate(x,y);
    ctx.scale(reverse?-1:1,1);
    ctx.fillStyle='#28150945';
    ctx.beginPath();ctx.ellipse(0,0,h*(row<4 ? .23 : .49),h*.05,0,0,Math.PI*2);ctx.fill();
    const sy=Math.max(0,top-5),sh=Math.min(img.height,bottom+5)-sy;
    ctx.drawImage(img,frame*width,sy,width,sh,-center*factor,(sy-bottom)*factor,width*factor,sh*factor);
    ctx.restore();
  }
  function atmosphere(c,block,time,img) {
    c.save();
    function glow(x,y,r) {
      const size=r*(1+.055*Math.sin(10*time+x)+.02*Math.sin(22*time));
      const g=c.createRadialGradient(x,y,0,x,y,size);
      g.addColorStop(0,'#ffb53588');g.addColorStop(1,'#ff8b1800');
      c.fillStyle=g;c.fillRect(x-size,y-size,size*2,size*2);
      for(let i=0;i<5;i++){
        const f=(time*.65+i*.37)%1;
        c.fillStyle='rgba(255,209,94,'+(1-f)+')';
        c.beginPath();c.arc(x+Math.sin(i*3+f*7)*r*.13,y-f*r*.84,2*(1-f),0,7);c.fill();
      }
    }
    function water(x,y,rx,ry) {
      for(let i=0;i<16;i++){
        const f=(time*.43+i*.31)%1;
        const a=i*2.4;
        c.strokeStyle='rgba(255,253,212,'+(.55*Math.sin(f*Math.PI))+')';
        c.lineWidth=1.6;
        c.beginPath();c.ellipse(x+rx*.61*Math.sin(a),y+ry*.68*Math.cos(a),
          rx*(.08+f*.23),ry*(.03+.09*f),0,a,a+2.7);c.stroke();
      }
    }
    if(block==='A1'){water(413,750,182,109);glow(936,410,62);}
    if(block==='B1')water(172,800,48,107);
    if(block==='A2'){glow(797,417,128);glow(406,403,34);water(241,713,48,15);}
    if(block==='A3')water(1093,905,59,23);
    if(block==='A4')water(725,713,156,62);
    if(block==='B4')water(411,739,210,171);
    if(block==='C1'){glow(310,570,95);glow(875,570,95);}
    if(block==='C4')glow(320,530,88);
    if(block==='D3') {
      water(630,382,121,37);
      water(646,128,69,67);
    }
    if(block==='A4'||block==='B4') {
      const x=block==='A4'?725:534,y=block==='A4'?705:552;
      for(let i=0;i<22;i++) {
        const f=(i*.373+time*1.6)%1;
        c.fillStyle='rgba(230,250,255,'+(.3+.42*f)+')';
        c.fillRect(x+Math.cos(i*13)*f*12,y-70+f*f*70,2,6);
      }
    }
    if(block==='B4') {
      for(let i=0;i<7;i++) {
        const f=(time*.12+i*.39)%1;
        const x=266+49*i+26*Math.sin(f*5+i),y=765-320*f;
        const mist=c.createRadialGradient(x,y,0,x,y,104);
        mist.addColorStop(0,'rgba(239,254,255,'+(.17*Math.sin(f*Math.PI))+')');
        mist.addColorStop(1,'rgba(239,254,255,0)');
        c.fillStyle=mist;c.fillRect(x-104,y-104,208,208);
      }
    }
    // Motes through the light.
    for(let i=1;i<=29;i++) {
      const f=(i*.618+time*.039)%1;
      const x=150+(i*157)%927+Math.sin(time*.54+i)*34;
      c.fillStyle='rgba(255,244,204,'+(.62*Math.sin(Math.PI*f))+')';
      c.beginPath();c.arc(x,940-f*595,1+i%3*.55,0,7);c.fill();
    }
    c.restore();
  }
  return {direction,sprite,atmosphere};
})();
