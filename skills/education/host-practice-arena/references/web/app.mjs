import { validatePack, packDigest, availableOptions, createReceipt, verifyReceipt } from './engine.mjs';

const byId = id => document.getElementById(id);
const workspace = byId('workspace');
const modal = byId('modal');
const catalog = [
  { file: './business-pilot-v1.json' },
  { file: './model-change-v1.json' }
];
const modes = { human: 'Human', agent: 'AI agent', team: 'Human + AI' };
const page = { pack:null, mode:'human', choices:[], stage:'lobby', index:0, busy:false, claim:'' };
const boards = new WeakMap();
const euro = cents => new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR',minimumFractionDigits:0,maximumFractionDigits:2}).format(cents/100);
function node(tag, text, attrs={}) {
  const element = document.createElement(tag);
  if (text !== null && text !== undefined) element.textContent=text;
  for (const [key,value] of Object.entries(attrs)) element.setAttribute(key,value);
  return element;
}
function button(label, action, style='button') {
  const item=node('button',label,{type:'button',class:style});
  item.addEventListener('click',action);
  return item;
}
function region(title,label,position,focus=true) {
  byId('stage-label').textContent=label;
  byId('stage-position').textContent=position;
  workspace.replaceChildren();
  const heading=node('h2',title,{id:'stage-title',tabindex:'-1'});
  if (focus) requestAnimationFrame(()=>{if(heading.isConnected) heading.focus({preventScroll:true});});
  return heading;
}
function download(name,value,mime='application/json') {
  const payload=mime==='application/json'?JSON.stringify(value,null,2)+'\n':value;
  const url=URL.createObjectURL(new Blob([payload],{type:mime}));
  const link=node('a',null,{href:url,download:name});
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function announce(message){byId('notice').textContent=message;}
function currentBoard(){
  if(!boards.has(page.pack)) boards.set(page.pack,new Map());
  return boards.get(page.pack);
}
function routeKey(){
  const ol=byId('route-key');
  ol.replaceChildren(...page.pack.rooms.map((room,index)=>{
    const li=node('li');li.append(node('i',String(index+1).padStart(2,'0')),document.createTextNode(room.title));return li;
  }));
}
function selectPack(pack) {
  page.pack=pack;page.claim='';page.choices=[];page.index=0;page.stage='lobby';
  routeKey();drawLobby(false);drawBoard();
}
function drawLobby(focus=true) {
  page.stage='lobby';
  const heading=region(page.pack.title,'Open challenge','3 decision rooms',focus);
  const grid=node('div',null,{class:'section-grid'});
  const brief=node('div'), setup=node('div',null,{class:'setup'});
  const picker=node('div',null,{class:'selector'});
  const chooser=node('select',null,{id:'challenge-select'});
  for (const [index,entry] of catalog.entries()){
    if(!entry.pack)continue;
    const option=node('option',entry.pack.title,{value:String(index)});option.selected=entry.pack===page.pack;chooser.append(option);
  }
  chooser.addEventListener('change',()=>{selectPack(catalog[Number(chooser.value)].pack);announce('Opened '+page.pack.title+'.');byId('challenge-select').focus({preventScroll:true});});
  picker.append(node('label','Challenge',{class:'caption',for:'challenge-select'}),chooser);
  brief.append(picker,heading,node('p',page.pack.brief,{class:'brief'}));
  const field=node('fieldset'), chips=node('div',null,{class:'modes'});
  field.append(node('legend','Who is playing?'));
  for(const [value,name] of Object.entries(modes)){
    const label=node('label',null,{class:'mode'});
    const input=node('input',null,{type:'radio',name:'mode',value});
    input.checked=value===page.mode;
    input.addEventListener('change',()=>{page.mode=value;});
    label.append(input,node('span',name));chips.append(label);
  }
  field.append(chips);
  const start=button('Enter dungeon →',()=>{page.choices=[];page.claim='';page.index=0;page.stage='run';announce('');drawRoom();});
  start.id='start';
  setup.append(field,start,node('p','For agent runs, the host kit includes a command-line runner.',{class:'dialog-copy'}));
  grid.append(brief,setup);workspace.append(grid);
}
function steps(active) {
  const aside=node('aside',null,{class:'setup route-side','aria-label':'Run progress'});
  const list=node('ol',null,{class:'steps'});
  page.pack.rooms.forEach((room,index)=>{
    const li=node('li',null,index===active?{class:'current','aria-current':'step'}:{});
    li.append(node('span',index<active?'✓':String(index+1),{class:'stepnum'}),document.createTextNode(room.title));
    list.append(li);
  });
  aside.append(node('p','Dungeon route',{class:'caption'}),list);
  return aside;
}
function drawRoom() {
  const pack=page.pack, i=page.index, room=pack.rooms[i];
  const heading=region(room.title,pack.title,'Room '+(i+1)+' / '+pack.rooms.length);
  const grid=node('div',null,{class:'section-grid'});
  const content=node('div');
  content.append(heading,node('p',room.prompt,{class:'question'}));
  const criterion=node('p',null,{class:'callout'});criterion.append(node('strong','Rubric · '),document.createTextNode(room.criterion));content.append(criterion);
  const form=node('form');const choices=node('fieldset',null,{class:'answers'});
  choices.append(node('legend','Choose a decision'));
  for(const option of availableOptions(pack,i,page.choices.slice(0,i))){
    const label=node('label',null,{class:'answer'}), input=node('input',null,{type:'radio',name:'decision',value:option.id,required:''});
    input.checked=page.choices[i]===option.id;
    const face=node('span',null,{class:'choice'}),body=node('span');
    body.append(node('strong',option.label),node('small',option.detail));
    face.append(body);label.append(input,face);choices.append(label);
  }
  const actions=node('div',null,{class:'actions'}), submit=node('button',i===pack.rooms.length-1?'Score this run →':'Next room →',{type:'submit',class:'button',id:'next'});
  const back=button(i?'Previous room':'Back to challenge',()=>{if(page.busy)return;if(i===0){drawLobby();}else{page.index=i-1;drawRoom();}},'quiet');
  actions.append(submit,back);
  form.append(choices);
  if(i===pack.rooms.length-1){
    const note=node('textarea',null,{id:'run-note',maxlength:'800',rows:'2',placeholder:'What did you or your agent change in this attempt?'});
    note.value=page.claim;note.addEventListener('input',()=>{page.claim=note.value;});
    const shell=node('div',null,{class:'note-field'});
    shell.append(node('label','Coaching cue or tool used (optional)',{for:'run-note',class:'caption'}),note,node('small','This note travels with your exported receipt.',{class:'secondary'}));
    form.append(shell);
  }
  form.append(actions);
  const error=node('p','',{class:'issue',role:'alert'});form.append(error);
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(page.busy)return;
    const chosen=new FormData(form).get('decision');if(!chosen)return;
    if(page.choices[i]!==chosen)page.choices.splice(i,Infinity,chosen);
    if(i<pack.rooms.length-1){page.index++;drawRoom();return;}
    page.busy=true;submit.disabled=true;back.disabled=true;
    try{
      const receipt=await createReceipt(pack,{mode:page.mode,choices:[...page.choices],claim:page.claim});
      remember(receipt);page.stage='result';drawResult(receipt);drawBoard();
    }catch(e){error.textContent=e.message;submit.disabled=false;back.disabled=false;}
    finally{page.busy=false;}
  });
  content.append(form);grid.append(content,steps(i));workspace.append(grid);
}
function remember(receipt){
  const board=currentBoard();
  const existing=board.get(receipt.runId);
  if(existing){
    if(existing.mode!==receipt.mode||JSON.stringify(existing.choices)!==JSON.stringify(receipt.choices)||existing.claim!==receipt.claim)throw Error('This run ID already exists with different decisions or attribution.');
    return false;
  }
  if(board.size>=100)throw Error('This tab already contains 100 runs. Export the receipts you need and compare the next group in a fresh tab.');
  board.set(receipt.runId,receipt);return true;
}
function metric(name,value){
  const box=node('div',null,{class:'metric'});box.append(node('dt',name),node('dd',value));return box;
}
function scoreBody(receipt,compact=false){
  const frag=document.createDocumentFragment(), score=receipt.score, e=score.economics;
  frag.append(node('p',score.points+' / '+score.maxPoints,{class:'score-total'}),node('p',modes[receipt.mode]+' · '+page.pack.title+' · v'+page.pack.version,{class:'secondary'}));
  const numbers=node('dl',null,{class:'metrics'});
  numbers.append(metric('Modeled orders',e.units),metric('Unit contribution',euro(e.contributionCents)),metric('Forecast after setup',euro(e.forecastCents)),metric('Cash required / budget',euro(e.requiredCashCents)+' / '+euro(e.budgetCents)));
  frag.append(numbers,node('p','Figures use the assumptions in this challenge. Customer payments and real-world performance need separate evidence.',{class:'dialog-copy'}));
  for (const [index,row] of score.rooms.entries()){
    const entry=node('div',null,{class:'finding'});
    const pick=page.pack.rooms[index].options.find(o=>o.id===receipt.choices[index]);
    entry.append(node('h3',row.title+' · '+row.points+' / '+row.maxPoints),node('p',pick.label,{class:'caption'}),node('p',row.feedback,{class:'feedback'}));
    frag.append(entry);
  }
  const next=node('p',null,{class:'callout'});next.append(node('strong','Next practice · '),document.createTextNode(score.next));frag.append(next);
  if(receipt.claim)frag.append(node('p','Participant note · '+receipt.claim,{class:'dialog-copy'}));
  if(!compact)frag.append(node('p','Export this receipt to enter a host’s round. A host can replay its decisions against this exact pack. The Gaming Passport export contains a reported milestone and the receipt digest; your coaching note stays in the full receipt.',{class:'secondary'}));
  return frag;
}
function pilotBrief(receipt){
  const {score, choices}=receipt, e=score.economics, pack=page.pack;
  // Indent community-authored text as literal Markdown so imported labels remain plain text.
  const quote=value=>String(value).split(/\r\n|\r|\n/).map(line=>'    '+line).join('\n');
  const lines=['# Pilot brief','',quote(pack.title+' · v'+pack.version),'','## Simulation record','',
    'Run ID: '+receipt.runId,'','Participant mode (self-declared): '+modes[receipt.mode],'',
    'Rubric score: '+score.points+' / '+score.maxPoints,'','Challenge digest: '+receipt.packDigest,'',
    'Receipt digest: '+receipt.recordDigest,'','### Decisions and observed rubric outcomes',''];
  score.rooms.forEach((room,i)=>{
    const option=pack.rooms[i].options.find(o=>o.id===choices[i]);
    lines.push(quote(room.title+' · '+room.points+' / '+room.maxPoints+' — '+option.label),'',quote(room.feedback),'');
  });
  lines.push('### Modeled economics ('+e.currency+')','',
    '- Price per order: '+euro(e.priceCents),'- Variable cost per order: '+euro(e.variableCostCents),
    '- Unit contribution: '+euro(e.contributionCents),'- Modeled orders: '+e.units,
    '- Required cash: '+euro(e.requiredCashCents)+' of '+euro(e.budgetCents)+' available',
    '- Forecast contribution after setup: '+euro(e.forecastCents),'',
    'The figures above come from the scenario assumptions. The fields below require separate real-world evidence.','',
    '### Next coaching cue','',quote(score.next),'');
  if(receipt.claim)lines.push('Participant note (self-reported):','',quote(receipt.claim),'');
  lines.push('## Real pilot evidence','','- Offer and owner:','- Independent buyer acceptance, dated evidence and scope:',
    '- Consented customer reference and permitted use:','- Payment received, currency, date and refunds:',
    '- Actual delivery minutes, expense receipts and net contribution:','- Contributor roles, IP ownership claims and license scope:',
    '- Next trial, acceptance criterion and owner:','','## Optional investor diligence','',
    '- Authorized reviewer and sharing permission:','- Verified traction, risks, unresolved claims and independent evidence:',
    '- Decision owner and next diligence step:','','Sharing, publication and funding are separate decisions for the participants and reviewers.','');
  return lines.join('\n');
}
function briefButton(receipt){
  return button('Export pilot brief',()=>download('pilot-brief-'+receipt.runId+'.md',pilotBrief(receipt),'text/markdown;charset=utf-8'),'quiet');
}
function gamingButton(receipt){
  return button('Export to Gaming Passport',()=>{
    const game='Starlight Practice Arena';
    const title=receipt.score.points+'/'+receipt.score.maxPoints+' simulated points · '+receipt.mode+' · receipt '+receipt.recordDigest;
    const sourceKey=['reported','other',game.toLowerCase(),title.toLowerCase()].map(encodeURIComponent).join(':');
    const observation={source:'other',kind:'reported-milestone',game,title,sourceKey};
    download('gaming-milestone-'+receipt.runId+'.json',{schema:'starlight.play.v1',observations:[observation],reviews:[]});
  },'quiet');
}
function drawResult(receipt){
  const heading=region('Your run',page.pack.title,'Run complete');
  const actions=node('div',null,{class:'actions'});
  actions.append(button('Export receipt ↓',()=>download('arena-'+receipt.runId+'.json',receipt)),briefButton(receipt),gamingButton(receipt),button('Replay challenge',()=>{page.index=0;page.claim='';page.choices=[];page.stage='run';drawRoom();},'quiet'),button('Choose challenge',()=>drawLobby(),'quiet'));
  workspace.append(heading,scoreBody(receipt),actions);
}
function openDialog(title){
  byId('modal-title').textContent=title;byId('modal-error').textContent='';
  const box=byId('modal-content');box.replaceChildren();if(!modal.open)modal.showModal();return box;
}
function showRun(receipt){
  const box=openDialog('Run details');
  const actions=node('div',null,{class:'actions'});
  actions.append(button('Export receipt ↓',()=>download('arena-'+receipt.runId+'.json',receipt)),briefButton(receipt),gamingButton(receipt));
  box.append(scoreBody(receipt,true),actions);
}
function drawBoard(){
  const all=Array.from(currentBoard().values()).sort((a,b)=>b.score.points-a.score.points||a.runId.localeCompare(b.runId));
  byId('board-count').textContent=all.length===0?'No runs in this tab':all.length+' distinct run'+(all.length===1?'':'s')+' · self-declared modes';
  const list=byId('board-list');list.replaceChildren();
  for (const r of all){
    const row=node('div',null,{class:'run-row'}), details=node('div');
    details.append(node('strong',modes[r.mode]+' · '+r.score.points+' / '+r.score.maxPoints),node('small',r.runId.slice(0,8)));
    row.append(details,button('View run',()=>showRun(r),'thin'));list.append(row);
  }
}
function importFile(type){
  const isPack=type==='pack';
  const box=openDialog(isPack?'Open a community challenge':'Import a run receipt');
  const caption=isPack?'Choose a JSON challenge to play in this tab. Opening it will leave any unfinished run.':'Choose a receipt from the current challenge and version. Its score and decisions will be checked before it joins the comparison.';
  const file=node('input',null,{id:'local-file',type:'file',accept:'.json,application/json'});
  const load=button(isPack?'Open challenge':'Verify and add',async()=>{
    const selected=file.files[0];if(!selected){byId('modal-error').textContent='Select a JSON file first.';return;}
    load.disabled=true;byId('modal-error').textContent='';
    try{
      if(selected.size>256*1024)throw Error('Choose a JSON file under 256 KiB.');
      const data=JSON.parse(await selected.text());
      if(isPack){
        validatePack(data);
        const digest=await packDigest(data);
        const identical=catalog.find(entry=>entry.digest===digest);
        if(!identical){if(catalog.length>=32)throw Error('This tab already contains 32 challenges. Open a fresh tab for another.');catalog.push({pack:data,digest});}
        selectPack(identical?.pack??data);
        for(const id of ['download-pack','import-pack','import-receipt'])byId(id).disabled=false;
        announce('Opened '+data.title+'.');
      }else{
        const verified=await verifyReceipt(page.pack,data);
        const added=remember(verified);
        drawBoard();announce(added?'Verified and added one run.':'This receipt is already in the comparison.');
      }
      modal.close();
    }catch(e){byId('modal-error').textContent=e instanceof SyntaxError?'This file does not contain valid JSON.':e.message;}
    finally{load.disabled=false;}
  });
  const actions=node('div',null,{class:'actions'});actions.append(load);
  box.append(node('p',caption,{class:'dialog-copy'}),node('label',isPack?'Challenge JSON file':'Receipt JSON file',{for:'local-file',class:'caption'}),file,actions);
}
byId('close').addEventListener('click',()=>modal.close());
byId('import-receipt').addEventListener('click',()=>importFile('receipt'));
byId('import-pack').addEventListener('click',()=>importFile('pack'));
byId('download-pack').addEventListener('click',()=>download(page.pack.id+'-'+page.pack.version+'.json',page.pack));
async function boot(){
  const results=await Promise.allSettled(catalog.map(async entry=>{
    const response=await fetch(entry.file);
    if(!response.ok)throw Error('Challenge unavailable');
    entry.pack=validatePack(await response.json());
    entry.digest=await packDigest(entry.pack);
  }));
  const loaded=catalog.find(e=>e.pack);
  byId('arena').setAttribute('aria-busy','false');
  if(!loaded){
    const heading=region('Challenge unavailable','Practice Arena','',false);
    workspace.append(heading,node('p','Reload to try opening the published challenges again.',{class:'brief'}),button('Reload arena',()=>location.reload()));
    byId('import-pack').disabled=false;
    return;
  }
  selectPack(loaded.pack);
  for(const id of ['download-pack','import-pack','import-receipt'])byId(id).disabled=false;
  if(results.some(r=>r.status==='rejected'))announce('One published challenge could not be loaded. Reload to try it again.');
}
boot();
