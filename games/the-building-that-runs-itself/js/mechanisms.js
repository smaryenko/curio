(function(){
  'use strict';
  const L=LM.levels['the-building-that-runs-itself'],{actions,t}=L;
  const same=(a,b)=>a.join()===b.join();
  const range=n=>Array.from({length:n},(_,i)=>i);
  // North, east, south, west. A cell has either two opposite or two adjacent ports.
  const sides=(bend,r)=>[r,(r+(bend?1:2))%4];
  function step(i,d){
    if(d===1&&i%5===4||d===3&&i%5===0)return -1;
    return i+[-5,1,5,-1][d];
  }
  function trace(board,rot,start){
    let i=start*10,entry=3;
    const wet=[];
    while(i>=0&&i<25&&!wet.includes(i)){
      const pair=sides(board.bends[i],rot[i]);
      if(!pair.includes(entry))break;
      wet.push(i);
      const out=pair.find(x=>x!==entry);
      if(i%5===4&&out===1)return {wet,exit:(i-4)/10};
      i=step(i,out);
      entry=(out+2)%4;
    }
    return {wet,exit:-1};
  }
  // Reject boards that also allow a short crossing with the same tile types.
  function shortcut(b,i=b.inlet*10,entry=3,used=[]){
    if(i<0||i>24||used.length>=10||used.includes(i))return false;
    return (b.bends[i]?[1,3]:[2]).some(delta=>{
      const out=(entry+delta)%4;
      if(i===b.outlet*10+4&&out===1)return true;
      return shortcut(b,step(i,out),(out+2)%4,[...used,i]);
    });
  }
  function waterBoard(pick){
    // Work left to right with one vertical run in each column.
    for(;;){
      const inlet=pick(3),outlet=pick(3);
      let row=2*inlet,entry=3;
      const path=[],turns=range(25).map(()=>pick(4)),bends=range(25).map(()=>!!pick(2));
      function add(col,out){
        const i=row*5+col;
        path.push(i);
        bends[i]=Math.abs(entry-out)!==2;
        turns[i]=(entry+1)%4===out?entry:out;
        entry=(out+2)%4;
      }
      for(let col=0;col<5;col++){
        const end=col===4?2*outlet:pick(5);
        while(row!==end){
          const down=end>row;
          add(col,down?2:0);
          row+=down?1:-1;
        }
        add(col,1);
      }
      const b={inlet,outlet,bends,path,turns};
      if(path.length>=11&&path.length<=15&&!shortcut(b))return b;
    }
  }
  // Keep the draw order stable for version 1. No generated targets in localStorage.
  function generate(seed,version=5){
    const random=LM.runRandomV1(seed),pick=n=>Math.floor(random()*n);
    function shuffle(n){
      const pool=range(n);
      return range(n).map(()=>pool.splice(pick(pool.length),1)[0]);
    }
    // Reserve the legacy draws so existing pipe boards, gears and pointers survive.
    shuffle(6);
    const circuits=shuffle(3);
    shuffle(4);shuffle(4);
    const pipe=waterBoard(pick);
    const rotations=range(25).map(()=>pick(4));
    for(const i of pipe.path)rotations[i]=(pipe.turns[i]+1+pick(3))%4;
    const angles=n=>range(n).map(()=>pick(4));
    const sizes=shuffle(3),direction=pick(version===1?2:4),alignment=angles(4),petals=angles(5);
    pick(6); // Preserve the version 3 greenhouse draw.
    const life=shuffle(8).slice(0,3).sort();
    const demand=shuffle(9).slice(0,3).map(n=>n+1);
    // Each dial advances one local gauge. Avoid a solved initial panel.
    let baseline,power;
    do{
      baseline=demand.map(target=>pick(version<5?10:target+1));
      power=circuits.map(id=>demand[id]-baseline[id]);
    }while(power.every(n=>n===0));
    return {circuits,demand,baseline,power,life,pipe,rotations,sizes,direction,alignment,petals};
  }
  function repeats(a,b){
    return ['power','life','alignment','petals'].some(k=>same(a[k],b[k]))||
      same(a.circuits,b.circuits)||same(a.demand,b.demand)||same(a.sizes,b.sizes)||same(a.pipe.path,b.pipe.path)||
      (a.pipe.inlet===b.pipe.inlet&&a.pipe.outlet===b.pipe.outlet);
  }
  function attach(f,plan){
    Object.defineProperty(f,'plan',{value:plan,configurable:true,enumerable:false});
  }
  L.initialFacts={stage:0,found:[],installed:[],bag:[],switches:[0,0,0],adjustments:[0,0,0],readings:[null,null,null],changes:[],testing:false,gears:[],
    direction:0,running:false,flipped:false,revealed:false,choice:null};
  L.startRun=(f,prev)=>{
    let seed=Math.floor(Math.random()*4294967296),plan=generate(seed);
    while(prev?.plan&&repeats(plan,prev.plan))plan=generate(seed=(seed+1)>>>0);
    attach(f,plan);
    Object.assign(f,{seed,generatorVersion:5,rot:plan.rotations.slice(),angles:[0,0,0,0],petals:[0,0,0,0,0]});
    for(const [values,target] of [[f.angles,plan.alignment],[f.petals,plan.petals]]){
      if(same(values,target))values[0]=1;
    }
  };
  L.migrate=(f,_clues,progress)=>{
    // Preserve records first inspected after the local or full restart.
    if(progress?.seen){
      progress.seen=[...new Set(progress.seen.map(key=>key.replace(
        /^(present:(?:model|charter|home|monitor|cylinder):[^:]+:)[12]$/,(_,prefix)=>prefix+'0')))];
    }
    const version=f.generatorVersion||1;
    const plan=generate(f.seed,version);
    // Keep legacy wiring and targets. Only recalibrate impossible starting levels.
    if(version<5){
      plan.circuits.forEach((id,i)=>{
        const high=plan.baseline[id]>plan.demand[id];
        if(high)plan.baseline[id]%=plan.demand[id];
        plan.power[i]=plan.demand[id]-plan.baseline[id];
        if(!f.linearGauge&&(high||plan.baseline[id]+f.switches[i]>9)){
          f.switches[i]=0;
          f.adjustments[i]++;
          f.readings[id]=null;
        }
      });
      f.linearGauge=true;
    }
    attach(f,plan);
    if(f.found.includes('power')){f.testing=true;f.switches=f.plan.power.slice();}
    if((f.generatorVersion||1)<3){
      delete f.dial;delete f.pressed;
      if(f.found.includes('life'))f.changes=f.plan.life.slice();
    }
  };
  L.reading=(f,id)=>{
    if(f.stage)return 5;
    if(!f.testing)return 0;
    return f.plan.baseline[id]+f.switches[f.plan.circuits.indexOf(id)];
  };
  for(const id of range(3)){
    actions['measure'+id]=s=>{
      const f=s.facts;
      if(s.scene!==L.machineRooms[id]||!f.testing||f.stage)return null;
      const dial=f.plan.circuits.indexOf(id);
      f.readings[id]={level:L.reading(f,id),offset:f.switches[dial]};
      return {};
    };
  }
  L.powered=(f,id)=>L.reading(f,id)>0;
  L.flow=f=>range(3).map(i=>trace(f.plan.pipe,f.rot,i));
  L.sides=sides;
  L.needs={power:['marks'],water:['supply'],repair:['drive','sizes'],life:['calendar']};
  function take(f,item){
    f.found.push(item);
    f.bag.push(item);
    return {item};
  }
  function install(f,item){
    f.bag.splice(f.bag.indexOf(item),1);
    f.installed.push(item);
  }
  const fail=(en,uk)=>({note:t(en,uk)});
  const room={power:'energy',repair:'workshop',water:'utilities',life:'greenhouse',photo:'control',main:'entrance'};
  function action(key,id,fn){
    actions[id]=(s,v,ctx)=>{
      const f=s.facts;
      if(s.scene!==room[key]||f.found.includes(key))return null;
      return fn(f,f.plan,ctx.hasClue)||{};
    };
  }
  action('power','startTest',f=>{f.testing=true;});
  for(const i of range(3)){
    action('power','switch'+i,(f,p)=>{
      f.testing=true;
      f.adjustments[i]++;
      const max=9-p.baseline[p.circuits[i]];
      f.switches[i]=f.switches[i]>=max?0:f.switches[i]+1;
    });
    action('repair','gear'+i,f=>{
      const j=f.gears.indexOf(i);
      if(j<0)f.gears.push(i);
      else f.gears.splice(j,1);
    });
  }
  action('repair','reverse',f=>{f.direction=(f.direction+1)%4;});
  for(const i of range(25))action('water','pipe'+i,f=>{f.rot[i]=(f.rot[i]+1)%4;});
  for(const i of range(4)){
    action('main','piece'+i,f=>{
      if(f.stage)return;
      const item=L.quarters[i];
      if(f.bag.includes(item))install(f,item);
      else if(f.installed.includes(item))f.angles[i]=(f.angles[i]+1)%4;
    });
  }
  const unchanged=()=>fail('This area matches the photograph.','Ця ділянка збігається зі світлиною.');
  action('life','unchanged',unchanged);
  for(const i of range(8))action('life','change'+i,(f,p,has)=>{
    if(!has('calendar')||!p.life.includes(i))return unchanged();
    if(!f.changes.includes(i))f.changes.push(i);
    if(f.changes.length===3)return take(f,'life');
    return {note:t('A brass catch slides free.','Латунний засув відмикається.')};
  });
  for(const key of L.quarters){
    if(key==='life')continue;
    action(key,'test-'+key,(f,p)=>{
      if(key==='power'&&!same(f.switches,p.power)){
        const targets=p.circuits.map(id=>p.demand[id]);
        if(same(f.switches,targets)||same(f.switches,p.demand)||f.switches.every(n=>n===0)){
          return fail('The manual shows target readings. Each dial adds to its machine’s starting level. At +0, the gauge shows that starting level.',
            'В інструкції вказано цільові показники. Кожен диск додає поправку до початкового рівня своєї машини. За +0 прилад показує початковий рівень.');
        }
        return fail('The load is wrong. The relay stays open.','Хибне навантаження. Реле не замикається.');
      }
      if(key==='water'){
        f.running=true;
        const flows=L.flow(f);
        if(flows[p.pipe.inlet].exit!==p.pipe.outlet){
          const routes=flows.flatMap(({exit},i)=>L.ports[1][exit]?[L.ports[0][i]+' → '+L.ports[1][exit]]:[]);
          if(!routes.length)return fail('No water reaches a return port.','Вода не доходить до жодного виходу.');
          const line=routes.join(' · ');
          return fail(line+' · No pressure at the seedlings.',line+' · Немає тиску в контурі розсади.');
        }
      }
      if(key==='repair'){
        if(!same(f.gears,p.sizes))return fail('The catch stays shut.','Засув не відкривається.');
        if(f.direction!==p.direction)return fail('The crank stops short.','Ручка застрягає.');
      }
      return take(f,key);
    });
  }
  action('photo','flip',f=>{f.flipped=!f.flipped;});
  for(const i of range(5))action('photo','petal'+i,f=>{
    if(!f.flipped||f.found.includes('pendant'))return;
    f.petals[i]=(f.petals[i]+1)%4;
    if(same(f.petals,f.plan.petals))return take(f,'pendant');
  });
  action('main','start',(f,p)=>{
    if(f.stage||f.installed.length!==4)return;
    if(!same(f.angles,p.alignment))return fail('The four pointers do not line up with the relay diagram.','Покажчики не збігаються зі схемою реле.');
    f.stage=1;
    return {overview:true};
  });
  action('main','reveal',f=>{
    if(f.stage!==1||f.revealed)return;
    f.revealed=true;
    return {clues:['engraving']};
  });
  action('main','restore',(f,p,has)=>{
    if(f.stage!==1||!f.bag.includes('pendant')||!has('engraving'))return;
    install(f,'pendant');
    f.stage=2;
    return {record:'restore',resolution:'shelter',overview:true};
  });
  for(const choice of ['quiet','welcome'])action('main',choice,f=>{
    if(f.stage===2&&!f.choice)f.choice=choice;
  });
})();
