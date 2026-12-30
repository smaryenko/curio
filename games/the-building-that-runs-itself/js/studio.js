(function(){
  'use strict';
  const L=LM.levels['the-building-that-runs-itself'];
  // Cutaway outlines in native plate coordinates. The last three segments of
  // each room outline trace the lower edge of the stone plinth.
  const outlines={
    building:'M560 13 L145 68 Q75 76 72 153 V314 L48 335 V550 L36 561 V793 L28 802 V814 L26 825 V1075 L20 1084 V1285 L14 1298 V1349 L65 1388 H1050 L1108 1348 V1299 L1099 1286 V1083 L1095 1074 V825 L1085 814 V562 L1071 550 V334 L1044 319 V151 Q1041 77 969 68 Z',
    greenhouse:'M724 18 L187 179 Q91 209 88 321 V766 L65 785 V833 L574 1065 H865 L1377 837 V782 L1355 770 V321 Q1352 207 1252 183 Z',
    utilities:'M721 10 L73 228 V746 L36 764 V832 L561 1064 H852 L1410 827 V763 L1376 749 V232 Z',
    energy:'M721 12 L113 215 V757 L74 777 V842 L621 1067 H827 L1370 838 V778 L1334 758 V219 Z',
    control:'M721 12 L113 207 V750 L71 767 V830 L551 1064 H887 L1376 827 V769 L1334 750 V215 Z',
    workshop:'M721 12 L111 207 V743 L78 759 V834 L551 1065 H883 L1370 836 V757 L1335 740 V215 Z',
    core:'M721 12 L112 208 V763 L78 779 V837 L542 1063 H885 L1369 835 V774 L1333 760 V215 Z',
    entrance:'M721 12 L112 208 V762 L78 777 V837 L556 1069 H876 L1369 837 V776 L1334 761 V215 Z'
  };
  const masks={};
  for(const [scene,path] of Object.entries(outlines)){
    const mask=new Path2D(path);
    mask.rect(-20000,-20000,40000,40000);
    masks[scene]=mask;
  }
  // Only the base casts a contact shadow. Use the same camera transform as
  // the plate, independent of the screen-space light on the studio surround.
  const feet={
    building:[14,1349,65,1388,1050,1108,1348],
    greenhouse:[65,833,574,1065,865,1377,837],
    utilities:[36,832,561,1064,852,1410,827],
    energy:[74,842,621,1067,827,1370,838],
    control:[71,830,551,1064,887,1376,827],
    workshop:[78,834,551,1065,883,1370,836],
    core:[78,837,542,1063,885,1369,835],
    entrance:[78,837,556,1069,876,1369,837]
  };
  function ground(c,scene){
    const [x,y,a,b,d,e,f]=feet[scene];
    const footprint=new Path2D();
    footprint.moveTo(x,y);footprint.lineTo(a,b);footprint.lineTo(d,b);
    footprint.lineTo(e,f);footprint.lineTo(e,f-56);footprint.lineTo(x,y-56);
    footprint.closePath();
    c.fillStyle='#372418';
    // Successive penumbra bands keep the shadow soft at any zoom without
    // blurring a full-resolution canvas every frame.
    for(let i=32;i>0;i--){
      const fall=i/32;
      c.save();
      c.translate(36*fall,2+61*fall);
      c.globalAlpha=.022*(1-fall)+.075*Math.exp(-fall*13);
      c.fill(footprint);
      c.restore();
    }
  }
  for(const key of ['district','district-tall'])L.plates[key]=L.art(key);
  // Cache a soft, lower-contrast background once per orientation. The
  // cutaway and its controls stay at native resolution in the foreground.
  const scenery=new WeakMap();
  function distant(image){
    if(scenery.has(image))return scenery.get(image);
    const layer=document.createElement('canvas');
    layer.width=Math.round(image.naturalWidth*.68);
    layer.height=Math.round(image.naturalHeight*.68);
    const ctx=layer.getContext('2d');
    ctx.filter='blur(1.7px)';
    ctx.drawImage(image,0,0,layer.width,layer.height);
    ctx.filter='none';
    scenery.set(image,layer);
    return layer;
  }
  L.surround=(c,v,fx)=>{
    const w=c.canvas.width,h=c.canvas.height,[lx,ly]=fx.look();
    const tall=w/h<1.17;
    const source=fx.images[tall?'district-tall':'district'];
    if(!source.naturalWidth)return;
    const bg=distant(source);
    const scale=1.07*Math.max(w/bg.width,h/bg.height);
    const dw=bg.width*scale,dh=bg.height*scale;
    const drift=fx.amount('parallax')*.012;
    c.save();
    c.clip(masks[v.scene],'evenodd');
    c.save();
    c.resetTransform();
    c.drawImage(bg,(w-dw)*.5-w*lx*drift,(h-dh)*(tall ? .36 : .5)-h*ly*drift,dw,dh);
    c.restore();
    ground(c,v.scene);
    c.restore();
  };
})();
