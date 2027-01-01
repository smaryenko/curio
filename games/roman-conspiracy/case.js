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
    const sealPieces=mix([0,1,2]);
    sealPieces.splice(serial%3,0,3);
    // At most one fixed piece guarantees at least two swaps.
    if(sealPieces.filter((piece,i)=>piece===i).length>1){
      const fixed=sealPieces.findIndex((piece,i)=>piece===i);
      const last=sealPieces.indexOf(3);
      [sealPieces[fixed],sealPieces[last]]=[3,fixed];
    }
    return {
      serial,closing,empty,load,lot,fee,shell,insert,other,left,right,
      sealPieces,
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
