// Fixed-size illustrations. The neighbouring text carries the same information.
LM.romanExhibits={
  art(name){
    const i=['seal','jars','tablet','slip','parcel','coins','balance','letter','ledger'].indexOf(name);
    const art=LM.ui.el('span',{class:'evidenceArt','aria-hidden':'true'});
    art.style.backgroundPosition=(i%3)*50+'% '+Math.floor(i/3)*50+'%';
    return art;
  },
  board(image,caption,items){
    const el=LM.ui.el,board=el('div',{class:'evidenceBoard'});
    const lead=el('div',{class:'evidenceLead'});
    lead.append(this.art(image),el('span',null,caption));
    const row=el('div',{class:'evidenceRow'});
    const status=el('div',{class:'evidenceStatus',role:'status'});
    for(const item of items){
      const card=el(item.pick?'button':'div',{class:'evidenceCard'});
      card.append(this.art(item.art));
      if(item.weights){
        for(const [label,value] of item.weights){
          const field=el('span',{class:'slipWeight'});
          field.append(el('span',null,label),el('strong',null,value));
          card.append(field);
        }
      }else card.append(el('strong',null,item.code),el('span',null,item.label));
      if(item.name)card.setAttribute('aria-label',item.name);
      if(item.pick)card.onclick=()=>{
        for(const node of row.children)node.classList.remove('miss');
        const error=item.pick();
        if(typeof error==='string'){
          card.classList.add('miss');
          status.textContent=error;
        }
      };
      row.append(card);
    }
    board.append(lead,row,status);
    return board;
  },
  courier(){
    const scene=document.createElement('div');
    scene.className='courierScene';
    scene.setAttribute('aria-hidden','true');
    scene.innerHTML='<i class="runner"></i><i class="doorway"></i><i class="signedSlip"></i>';
    return scene;
  }
};
