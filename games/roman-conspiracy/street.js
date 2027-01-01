// Coordinates are feet in the city overview. Only the links below are walkable.
(function(){
  const nodes=new Map(),edges=[];
  const random=LM.runRandomV1(Date.now()>>>0);
  const pick=a=>a[Math.floor(random()*a.length)];
  function node(x,y) {
    const key=x+','+y;
    if(!nodes.has(key)) nodes.set(key,{x,y,links:[]});
    return nodes.get(key);
  }
  function street(...points) {
    let a;
    for(const [x,y] of points) {
      const b=node(x,y);
      if(a) {
        a.links.push(b);b.links.push(a);
        edges.push([a,b]);
      }
      a=b;
    }
  }
  const xs=[7,311,625,939,1248],ys=[306,619,932,1246];
  for(const y of ys) street(...xs.map(x=>[x,y]));
  for(const x of xs) street([x,14],...ys.map(y=>[x,y]));
  // Mid-block intersections lead off the main lanes, through the paved squares.
  // The door paths move with the paintings, then join the road below the new tile.
  const shift=LM.romeLayout.shift;
  function branch(id,at,...stops) {
    const dest=LM.romeLayout.address(id);
    const x=xs['ABCD'.indexOf(dest[0])],y=ys[Number(dest[1])-1];
    const join=shift(id,[at,0])[0];
    const a=nodes.get(x+','+y);
    const b=a.links.find(q=>q.y===y&&q.x>join);
    a.links.splice(a.links.indexOf(b),1);
    b.links.splice(b.links.indexOf(a),1);
    edges.splice(edges.findIndex(e=>e[0]===a&&e[1]===b),1);
    street([x,y],[join,y],[b.x,b.y]);
    street([join,y],...stops.map(point=>shift(id,point)));
  }
  function inside(id,...path) {street(...path.map(point=>shift(id,point)));}
  branch('B2',439,[440,566],[471,510],[444,467],[483,442],[496,402]);
  inside('B2',[471,510],[516,497],[532,465],[483,442]);
  branch('C2',767,[773,569],[821,522],[813,481],[791,447]);
  inside('C2',[773,569],[732,531],[735,495],[765,480],[813,481]);
  branch('D2',1121,[1123,554],[1150,531],[1160,491],[1159,447]);
  branch('D1',1083,[1080,244],[1090,205],[1058,171],[1077,136]);
  branch('C1',773,[772,262],[764,215],[744,180],[720,136]);
  branch('A3',146,[147,866],[164,816],[189,767],[212,723]);
  branch('B3',472,[470,870],[497,828],[517,791]);
  branch('C3',800,[799,864],[774,821],[789,771]);
  // Small enclosed courts have local traffic. No links cut through perimeter walls.
  function court(...points) {street(...points,points[0]);}
  inside('A1',[134,141],[149,121],[178,119],[185,146],[164,157],[134,141]);
  court([471,164],[502,173],[536,159],[527,150]);
  court([93,455],[149,416],[166,428],[128,469],[136,514]);
  court([1088,817],[1105,801],[1094,792],[1077,810]);
  court([118,1094],[136,1073],[175,1074],[184,1103],[148,1122]);
  street([395,1196],[407,1170],[427,1159],[461,1159],[482,1171]);
  court([743,1063],[766,1017],[785,1015],[761,1062],[751,1094]);
  court([1041,1087],[1064,1070],[1114,1071],[1132,1080],[1072,1084]);
  // Populate every long lane first. Routing then continues through the whole graph.
  const crowd=[];
  const types=[0,1,2,3,1,0,2,1,0,4,5,6,7];
  const speeds={original:[25,21,19,23,31,34,17,20],forum:[17,22,26,20],nobles:[16,19,18,15]};
  const sizes=[24,23,24,25,9,13,22,14];
  for(const [a,b] of edges) {
    const length=Math.hypot(b.x-a.x,b.y-a.y);
    const count=Math.floor(length/78+random());
    for(let i=0;i<count;i++) {
      const type=pick(types);
      const pack=type>=4?'original':random()<.125?'nobles':random()<.5?'forum':'original';
      const row=pack==='original'?type:Math.floor(random()*4);
      const f=(i+.2+random()*.6)/count;
      const x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f;
      const forward=random()<.5;
      const goal=forward?b:a;
      crowd.push({row,pack,x,y,goal,from:forward?a:b,gx:goal.x,gy:goal.y,
        height:sizes[row]*(.94+.12*random()),speed:speeds[pack][row]*(.78+.45*random()),
        stride:random()*4,heading:Math.atan2(goal.y-y,goal.x-x),delay:0});
    }
  }
  function next(c) {
    const at=c.goal;
    const choices=at.links.filter(n=>n!==c.from);
    // Favour a change of direction, with occasional straight crossings.
    const turns=choices.filter(n=>n.x!==c.from.x&&n.y!==c.from.y);
    c.goal=pick(turns.length&&random()<.76?turns:choices.length?choices:at.links);
    c.from=at;
    const angle=Math.atan2(c.goal.y-at.y,c.goal.x-at.x);
    const lane=1+random()*2;
    c.gx=c.goal.x-Math.sin(angle)*lane;
    c.gy=c.goal.y+Math.cos(angle)*lane;
    if(at.links.length===1||random()<.18) c.delay=c.row<4 ? .15+random()*.55 : .6+random()*3.2;
  }
  // Slow behind someone heading the same way, without blocking on crossing traffic.
  function pace(c) {
    let factor=1;
    const vx=Math.cos(c.heading),vy=Math.sin(c.heading);
    for(const other of c.from.near) {
      if(other===c||other.goal!==c.goal) continue;
      const dx=other.x-c.x,dy=other.y-c.y;
      const ahead=dx*vx+dy*vy;
      if(ahead>0&&ahead<23&&Math.abs(dx*vy-dy*vx)<7)
        factor=Math.min(factor,Math.max(.05,(ahead-9)/14));
    }
    return factor;
  }
  function step(c,dt) {
    if(c.delay>0) {c.delay-=dt;return;}
    const dx=c.gx-c.x,dy=c.gy-c.y,dist=Math.hypot(dx,dy);
    if(dist<3) {next(c);return;}
    const aim=Math.atan2(dy,dx);
    const delta=Math.atan2(Math.sin(aim-c.heading),Math.cos(aim-c.heading));
    c.heading+=delta*Math.min(1,dt*11);
    const step=Math.min(dist,c.speed*pace(c)*dt)*Math.max(0,Math.cos(delta));
    c.x+=Math.cos(c.heading)*step;c.y+=Math.sin(c.heading)*step;
    c.stride+=4*step/(c.height*(c.row<4 ? .83:1.04));
  }
  let previous=0;
  LM.romeStreet=function(screen,scale,time,walker,w,h) {
    const dt=Math.min(.1,time-previous);
    previous=time;
    const visible=[];
    for(const n of nodes.values()) n.near=[];
    for(const c of crowd) c.from.near.push(c);
    for(const c of crowd) {
      if(dt>0) step(c,dt);
      const [x,y]=screen(c.x,c.y);
      if(x< -35*scale||x>w+35*scale||y<0||y>h+30*scale) continue;
      visible.push({c,x,y});
    }
    visible.sort((a,b)=>a.y-b.y);
    for(const {c,x,y} of visible) {
      const pose=LM.romeLife.direction(c.row,c.heading,c.delay>0?1:Math.floor(c.stride)%4);
      pose.pack=c.pack;
      walker(pose,x,y,c.height*scale);
    }
  };
})();
