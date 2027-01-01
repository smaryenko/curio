// The three reconstructions keep only player inputs in the case draft.
LM.romanDeductions=function({t,g,d,save,dialog,read,marks,markNames,markedText,bid}){
  const el=LM.ui.el,art=name=>LM.romanExhibits.art(name);
  function workbench(title,icon,intro,notes){
    const root=el('div',{class:'evidenceBoard deduction'});
    const lead=el('div',{class:'evidenceLead'});
    lead.append(art(icon),el('span',null,intro));
    const list=el('ul'),status=el('div',{class:'evidenceStatus',role:'status'});
    for(const text of notes){const note=el('li');note.append(markedText(text));list.append(note);}
    const tools=el('div',{class:'workTools'}),actions=el('div',{class:'timelineActions'});
    root.append(lead,list,tools,status,actions);
    function show(label,check,reset){
      actions.append(el('button',{on:reset},t('Reset puzzle','Скинути задачу')),el('button',{class:'primary',on:check},label));
      dialog(title,root,[]);
    }
    return {tools,status,show};
  }
  function villa(){
    const routes=[t('Kitchen','Кухня'),t('Market','Ринок'),t('East gate','Східна брама')];
    const goods=[t('Oil','Олія'),t('Baskets','Кошики'),t('Packing','Пакування')];
    const {tools,status,show}=workbench(t('The gardener’s accounts','Рахунки садівника'),'tablet',
      t('Water has washed two columns clean. Restore the cargo and mark for each delivery. Use each once.',
        'Вода змила два стовпці. Віднови вантаж і знак кожної доставки. Кожен використай один раз.'),[
      t('Cassian’s signed slip · packing','Накладна Кассія · пакування')+' — '+marks[g.insert],
      t('The market receipt still carries this mark','На ринковій квитанції зберігся знак')+' — '+marks[g.shell],
      t('The gardener sent oil to the kitchen. No baskets went through the east gate.',
        'Садівник відправив олію на кухню. Через східну браму не виносили кошиків.')
    ]);
    const values=d.routes??Array(6).fill(-1),fields=[];
    const row=el('div',{class:'routeGrid'});
    row.append(el('b',null,t('Delivery','Доставка')),el('b',null,t('Cargo','Вантаж')),el('b',null,t('Mark','Знак')));
    routes.forEach((route,r)=>{
      row.append(el('span',null,route));
      for(const col of [0,1]){
        const i=2*r+col;
        const field=el('select',{'aria-label':route+' · '+(col?t('Mark','Знак'):t('Cargo','Вантаж'))});
        field.append(el('option',{value:-1},'—'));
        for(const v of g.accounts)field.append(el('option',col?{value:v,'aria-label':markNames[v]}:{value:v},(col?marks:goods)[v]));
        field.value=values[i];
        field.onchange=()=>{
          const next=Number(field.value);
          // Moving a token to a filled cell exchanges the two assignments.
          const prev=values.findIndex((v,j)=>j!==i&&j%2===col&&v===next);
          if(next>=0&&prev>=0)fields[prev].value=values[prev]=values[i];
          values[i]=next;d.routes=values;save();status.textContent='';
        };
        fields.push(field);row.append(field);
      }
    });
    tools.append(row);
    show(t('Restore ledger','Відновити записи'),()=>{
      const expected=[0,g.other,1,g.shell,2,g.insert];
      if(values.includes(-1))status.textContent=t('Fill both columns first.','Спершу заповни обидва стовпці.');
      else if(!expected.every((v,i)=>v===values[i]))status.textContent=t('These deliveries cannot account for both receipts and the gardener’s testimony.','Ці доставки не узгоджуються з обома квитанціями та свідченнями садівника.');
      else{delete d.routes;read('garden');}
    },()=>{delete d.routes;save();villa();});
  }
  function lock(){
    const cuts=['◡','⊔','∨'],names=[t('Round','Круглий'),t('Square','Квадратний'),t('V-cut','Клин')];
    const target=[g.left,g.insert,g.right];
    // Each press advances two wheels modulo three. The three pair moves
    // are independent modulo three, so each setting has one solution mod 3.
    const turns=g.turns;
    const wheels=d.wheels??target.map((v,i)=>(v+6-turns[i]-turns[(i+2)%3])%3);
    const {tools,status,show}=workbench(t('The steward’s clasp','Застібка управителя'),'parcel',
      t('The parcel is fastened with three linked wheels. The two cuts on the Archive tag flank the villa’s cargo mark.',
        'На пакунку застібка з трьома зв’язаними коліщатами. Між вирізами архівної бирки має бути знак вантажу з вілли.'),[
      t('Archive tag','Архівна бирка')+'   '+cuts[g.left]+'  …  '+cuts[g.right]+'     ·     '+t('Villa','Вілла')+'   '+marks[g.insert],
      t('Each lever advances both named wheels by one step.','Кожен важіль зсуває обидва вказані коліщата на крок.'),
      cuts.join(' → ')+' ↻     ·     '+marks.join(' → ')+' ↻'
    ]);
    const faces=el('div',{class:'wheelRow'}),levers=el('div',{class:'timelineActions'});
    function draw(){
      faces.replaceChildren();
      wheels.forEach((v,i)=>{
        const face=el('div');
        face.append(el('small',null,['I','II','III'][i]),el('strong',{role:'img','aria-label':i===1?markNames[v]:names[v]},i===1?marks[v]:cuts[v]));
        faces.append(face);
      });
      status.textContent='';
    }
    ['I + II','II + III','III + I'].forEach((label,i)=>levers.append(el('button',{on:()=>{
      for(const j of [i,(i+1)%3])wheels[j]=(wheels[j]+1)%3;
      d.wheels=wheels;save();draw();
    }},label)));
    tools.append(faces,levers);draw();
    show(t('Open clasp','Відкрити'),()=>{
      if(wheels.every((v,i)=>v===target[i])){delete d.wheels;read('wrap');}
      else status.textContent=t('The clasp holds. Check the two outer cuts and the centre mark.','Застібка тримає. Звір крайні вирізи й центральний знак.');
    },()=>{delete d.wheels;save();lock();});
  }
  function payments(){
    // Two alternative starts and two middle pieces share the same closing receipt.
    // Switching either changes the total by ±1 or ±2, never cancelling.
    const gross=g.fee+2;
    const start=3+g.serial%4,middle=5+g.lot%3;
    const amounts=[start,middle,gross-start-middle,start+(g.serial%2?1:-1),middle+(g.lot%2?2:-2)];
    const seams=['A · B','B · C','C · D','A · B','B · C'];
    const order=[0,1,2,3,4];
    let seed=g.lot*73+g.serial;
    for(let i=4;i>0;i--){const j=seed%(i+1);seed=Math.floor(seed/(i+1));[order[i],order[j]]=[order[j],order[i]];}
    const {tools,status,show}=workbench(t('The missing fee','Прихована плата'),'coins',t('Register · first half received','Книга · першу половину отримано')+'\n'+bid,[
      t('Three receipts record the first half of the fee. The steward tore a letter into slips and wrote on their backs. Tap three in letter order, joining matching edges from A to D.',
        'Три квитанції — перша половина плати. Управитель розірвав лист і записав внески зі звороту. Обери три частини в порядку листа, з’єднуючи однакові літери від A до D.'),
      t('The clerk gave back two denarii in change. The register shows what he kept.',
        'Писар повернув два денарії решти. У книзі зазначено, скільки він залишив собі.')
    ]);
    const selected=d.deposits??[],row=el('div',{class:'timeline'});
    const total=()=>selected.reduce((sum,id)=>sum+amounts[id],0);
    function paint(){
      order.forEach((id,i)=>{
        const button=row.children[i],at=selected.indexOf(id);
        button.setAttribute('aria-pressed',String(at>=0));
        button.dataset.sequence=String(at+1);
      });
      status.textContent=t('Deposits','Внески')+' · '+selected.length+'/3';
    }
    for(const id of order){
      const button=el('button',{on:()=>{
        const i=selected.indexOf(id);
        if(i>=0)selected.splice(i,1);
        else if(selected.length<3)selected.push(id);
        else{status.textContent=t('Deselect a deposit first.','Спершу зніми вибір з одного внеску.');return;}
        d.deposits=selected;save();paint();
      }});
      button.append(art('coins'),el('strong',null,amounts[id]),el('span',null,seams[id]));row.append(button);
    }
    tools.append(row);paint();
    show(t('Reconcile','Звірити'),()=>{
      if(selected.length!==3)status.textContent=t('There were three deposits.','Внесків було три.');
      else if(total()-2!==g.fee||!selected.every((id,i)=>seams[id]===seams[i]))
        status.textContent=t('The letter must fit both the torn edges and the register after change.','Звір стики листа й суму в книзі після повернення решти.');
      else{delete d.deposits;read('fees');}
    },()=>{delete d.deposits;save();payments();});
  }
  return {villa,lock,payments};
};
