// Fixed draw order for version 1. Only seed, choices and observed record IDs are saved.
LM.romanRun = (function(){
  const reportDay=4;
  const rewards=[[4,5,"gold"],[6,7,"silver"],[8,9,"bronze"]];
  function generate(seed,version=1) {
    if(version!==1) throw Error('Unsupported Roman case version');
    const rng=LM.runRandomV1(seed);
    const number=(start,n)=>start+Math.floor(n*rng());
    function mix(list) {
      for(let i=list.length-1;i>0;i--) {
        const j=number(0,i+1);
        [list[i],list[j]]=[list[j],list[i]];
      }
      return list;
    }
    const serial=number(130,70), closing=number(32,44), empty=number(2,3), load=number(5,4);
    const lot=number(11,60), fee=number(14,32);
    const [shell,insert,other]=mix([0,1,2]);
    const [left,right,extra]=mix([0,1,2]);
    // Keep the old three-item shuffle so existing saves retain their slip order.
    mix([0,1,2]);
    // Independent stream keeps all existing version-one draws stable.
    const extraRandom=LM.runRandomV1(seed^0x524f4d45);
    function shuffle(items){
      for(let i=items.length-1;i>0;i--){
        const j=Math.floor(extraRandom()*(i+1));
        [items[i],items[j]]=[items[j],items[i]];
      }
      return items;
    }
    // All eight combinations occur once. No single detail or pair identifies the order.
    const first=shuffle([...'ABCDEFGH']),last=shuffle([...'KLMNPQRS']);
    const alternate=serial+(extraRandom()<.5?-1:1);
    const fragments=[
      shuffle(first.map((right,i)=>({right,value:i&1?alternate:serial}))),
      shuffle(first.map((left,i)=>({left,right:last[i],value:i&2?other:shell}))),
      shuffle(last.map((edge,i)=>({left:edge,value:i&4?[right,left]:[left,right]})))
    ];
    // Require at least three lever moves, with no fixed opening sequence.
    const turns=shuffle([1,2,Math.floor(extraRandom()*3)]);
    const dayLayout=shuffle([0,1,2,3,4]);
    if(dayLayout.every((v,i)=>i===v))dayLayout.reverse();
    return {
      serial,closing,empty,load,lot,fee,shell,insert,other,left,right,
      fragments,turns,dayLayout,
      slips:mix([[empty,shell],[load,insert],[load+1,other]]),
      accounts:mix([shell,other,insert]),
      packets:mix([[left,right],[left,extra],[extra,right]]),
      rows:mix([[lot,fee],[lot+1,fee],[lot,fee+3]]),
      speech:[0,1,2].map(()=>mix([0,1,2]))
    };
  }
  function fresh(previous) {
    let seed;
    do {seed=crypto.getRandomValues(new Uint32Array(1))[0];}
    while(previous && generate(seed).serial===generate(previous.seed).serial);
    return {seed,version:1,world:{period:'present'},day:1,points:4,id:'magistrate',inside:true,
      discoveries:{},seen:{},puzzle:{arrival:true,cards:[],draft:{},replies:[],prefix:0,errors:0,solved:false}};
  }
  function rules(state) {
    const p=state.puzzle,g=generate(state.seed,state.version);
    const has=id=>p.cards.includes(id);
    const address=()=>has('split')&&has('garden')&&(has('porter')||has('reply'));
    // Previously completed puzzles already contain the witness information.
    const missing=()=>[...(!has('shelf')?['julia']:[]),'shelf','scope',...(!has('split')?['cassian']:[]),'split',...(!has('garden')?['gardener']:[]),'garden','address','wrap','book','fees','objection','late']
      .find(id=>id==='address'?!address():!has(id));
    const canReport=()=>state.inside&&state.id==='magistrate'&&state.day>=reportDay;
    function answer(beat,choice) {
      if(!canReport()||missing()||p.solved||beat!==p.prefix||!g.speech[beat]?.includes(choice)) return;
      if(choice!==0) {
        if(!state.points){state.day++;state.points=4;}
        state.points--;p.errors++;p.prefix=0;p.error=[beat,choice];
      } else if(++p.prefix===3) {
        p.solved=true;p.day=state.day;p.atClosing=p.cards.slice();
        p.coin=rewards.find(([start,end])=>state.day>=start&&state.day<=end)?.[2]??null;
      }
    }
    return {g,has,address,missing,canReport,answer};
  }
  return {fresh,rules,reportDay,rewards};
})();
