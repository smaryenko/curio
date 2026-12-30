(function(){
  'use strict';
  const L=LM.levels['the-listening-reef'];
  const t=(en,uk)=>({en,uk});
  L.valveMarks=['●','◆','✦'];
  const cells=Array.from({length:10},(_,i)=>i+1);
  L.sonarCells=cells;
  // Leave room between beats for smaller echoes. Slow water has four-cell gaps.
  const patterns=[];
  function extend(beats){
    if(beats.length===4){patterns.push(beats);return;}
    for(const gap of [2,3]){
      const next=beats.at(-1)+gap;
      if(next<=10)extend([...beats,next]);
    }
  }
  cells.forEach(n=>extend([n]));
  const stops=[4,9,14];
  L.surveyDefaults=()=>({valve:2,rhythm:[2,4,6,8],noise:[3,9,1,7]});

  // V1 draw order and inputs are part of the save format.
  function create(seed,legacy=false){
    const random=LM.runRandomV1(seed);
    function shuffled(list){
      const out=Array.from(list);
      for(let i=out.length-1;i>0;i--){
        const j=Math.floor(random()*(i+1));
        [out[i],out[j]]=[out[j],out[i]];
      }
      return out;
    }
    function legs(){
      const cuts=[0,...shuffled([1,2,3,4,5,6,7,8]).slice(0,3).sort((a,b)=>a-b),9];
      return cuts.slice(1).map((end,i)=>end-cuts[i]);
    }
    const symbols=legacy?L.symbols.slice():shuffled(L.symbols);
    const order=legacy?[2,0,1]:shuffled([0,1,2]);
    const badges=legacy?['✦','◆','●']:shuffled(symbols).slice(0,3);
    const code=order.map(i=>symbols.indexOf(badges[i])).join('');
    const route=[90],north=legs(),east=legs();
    const upFirst=random()<.5;
    for(let i=0;i<4;i++){
      const pair=[[-10,north[i]],[1,east[i]]];
      for(const [delta,count] of upFirst?pair:pair.reverse()){
        for(let j=0;j<count;j++)route.push(route.at(-1)+delta);
      }
    }
    const digits=Array.from({length:100},()=>Math.floor(random()*10));
    const numbers=legacy?[6,9,3]:shuffled([0,1,2,3,4,5,6,7,8,9]).slice(0,3);
    if(numbers.join('')===code){
      numbers[0]=symbols.findIndex((_,n)=>!numbers.includes(n)&&String(n)!==code[0]);
    }
    stops.forEach((s,i)=>digits[route[s]]=numbers[i]);
    const rhythm=shuffled(patterns)[0];
    // Disjoint interference leaves exactly four matches across both traces.
    const noise=shuffled(cells.filter(n=>!rhythm.includes(n))).slice(0,4);
    const experiment=legacy?L.surveyDefaults():{valve:Math.floor(random()*3),rhythm,noise};
    return {...experiment,symbols,order,badges,code,route,digits,receiverOrder:numbers.join('')};
  }
  // Choose a different seed on reset, never adjust the chart using prior state.
  function repeats(c,last){
    return c.valve===last.valve||c.code===last.code||c.receiverOrder===last.receiverOrder||
      c.route[1]===last.route[1]||['symbols','order','badges','rhythm'].some(k=>c[k].join()===last[k].join());
  }
  function attach(f,chart){
    // Runtime-only. JSON saves retain the seed and player inputs.
    Object.defineProperty(f,'chart',{value:chart,enumerable:false,configurable:true});
  }
  L.startRun=(f,prev)=>{
    let seed=Math.floor(Math.random()*4294967296),chart=create(seed);
    while(prev?.chart&&repeats(chart,prev.chart)){
      seed=(seed+1)>>>0;
      chart=create(seed);
    }
    f.seed=seed;
    f.generatorVersion=1;
    attach(f,chart);
    f.trail=[90];
  };
  L.restoreSurvey=f=>{
    // Pre-seed charts cannot be reconstructed. Preserve until the next reset.
    if(f.generatorVersion===1&&Number.isInteger(f.seed))attach(f,create(f.seed));
  };
  function guide(chart){
    const parts=[];
    for(let i=1;i<chart.route.length;i++){
      const arrow=chart.route[i]-chart.route[i-1]===1?'→':'↑';
      if(parts.at(-1)?.arrow===arrow)parts.at(-1).count++;
      else parts.push({arrow,count:1});
    }
    return parts.map(a=>a.arrow+a.count).join('  ');
  }
  function diagram(chart){
    const xy=n=>[78+n%10*36,22+Math.floor(n/10)*36];
    const points=chart.route.map(xy).join(' ');
    const pins=stops.map(i=>{
      const n=chart.route[i],[x,y]=xy(n);
      return '<circle cx="'+x+'" cy="'+y+'" r="20" fill="#ffda91"/><text x="'+x+'" y="'+(y+9)+'" font-size="26" text-anchor="middle" fill="#122538">'+chart.digits[n]+'</text>';
    });
    return L.diagram('<polyline points="'+points+'" fill="none" stroke="#75f2da" stroke-width="8" stroke-linejoin="round"/>'+pins.join(''));
  }
  L.clues.plan.observation=({facts:f})=>{
    const key=f.chart.symbols.map((s,i)=>s+' '+i).join('   ');
    return {text:t('Station key · '+key,'Ключ станції · '+key)};
  };
  L.clues.echo.observation=({facts:f})=>{
    const digits=f.chart.receiverOrder.split('').join(' → ');
    return {image:diagram(f.chart),summary:t(digits,digits),
      text:t('Inlet to vent · '+digits,
        'Від входу до виходу · '+digits)};
  };
  L.survey={create,guide,stops,diagram};
})();
