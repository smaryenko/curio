(function(){
  'use strict';
  const L=LM.levels['the-building-that-runs-itself'],{t}=L;
  L.plates.changes=L.art('greenhouse-changes');
  // Same framing on both plates. Preserve the eight saved discovery indices.
  // Source rectangle followed by the tap target in room coordinates.
  L.details=[
    [130,287,250,181,250,380,t('Blossoms in the left tree','Квіти на лівому дереві')],
    [475,102,115,290,535,322,t('Hanging lamp','Підвісна лампа')],
    [780,361,85,105,820,401,t('Tank gauge','Манометр на баку')],
    [1218,421,101,135,1270,495,t('Gloves on the tool rack','Рукавички на гачку')],
    [584,601,171,166,662,678,t('Watering can in the aisle','Лійка в проході')],
    [402,513,153,148,478,601,t('Lettuce in the front bed','Салат на передній грядці')],
    [960,275,189,159,1055,351,t('Fruit on the right tree','Плоди на правому дереві')],
    [964,556,122,103,1026,605,t('Flowers on the cabinet','Квіти на шафі')]
  ].map(([left,top,w,h,x,y,name])=>({left,top,w,h,x,y,name}));
  // Feather the edges once, then reuse the same artwork in both views.
  function patch(image,d){
    if(d.bitmap)return d.bitmap;
    const {left,top,w,h}=d;
    const tile=document.createElement('canvas');
    tile.width=w;tile.height=h;
    const ctx=tile.getContext('2d');
    ctx.drawImage(image,left,top,w,h,0,0,w,h);
    ctx.globalCompositeOperation='destination-in';
    for(const [a,b] of [[w,0],[0,h]]){
      const edge=ctx.createLinearGradient(0,0,a,b),fade=10/(a+b);
      edge.addColorStop(0,'transparent');edge.addColorStop(fade,'black');
      edge.addColorStop(1-fade,'black');edge.addColorStop(1,'transparent');
      ctx.fillStyle=edge;ctx.fillRect(0,0,w,h);
    }
    return d.bitmap=tile;
  }
  let plate;
  L.drawChanges=(c,f,image)=>{
    if(image)plate=image;
    if(!plate?.naturalWidth)return;
    for(const i of f.plan.life){
      const d=L.details[i];
      c.drawImage(patch(plate,d),d.left,d.top);
    }
  };
})();
