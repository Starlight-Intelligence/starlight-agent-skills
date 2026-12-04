import { createSession, respond, setAssumption, exportSession, exportBrief } from './coach.mjs';

const byId = id => document.getElementById(id);
const fieldLabels = {
  budgetCents:'Available budget', priceCents:'Price per unit', costCents:'Cost per unit',
  units:'Units', setupCents:'Setup cost'
};
const metricLabels = {
  contributionCents:'Contribution per unit',forecastCents:'Forecast result',
  requiredCashCents:'Cash needed',remainingCents:'Budget remaining'
};
const money = new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR',maximumFractionDigits:2,minimumFractionDigits:0});
let session = createSession();
let sources = [];
let mode = 'cloud';
let pending = null;
let controller = null;
let epoch = 0;
let sharedGoal = '';
let lastSharedReply = '';
const form = byId('composer');
const input = byId('message');
const thread = byId('thread');
const draftError = document.createElement('p');
draftError.className = 'inline-error'; draftError.setAttribute('role','alert'); draftError.hidden = true;
byId('compose-area').append(draftError);
const menu = byId('session-tools');
const clearDialog = byId('clear-dialog');

function element(tag, value, attributes = {}) {
  const item = document.createElement(tag);
  if (value !== undefined && value !== null) item.textContent = String(value);
  for (const [name, attr] of Object.entries(attributes)) item.setAttribute(name, String(attr));
  return item;
}
function announce(message) { byId('announcement').textContent = message; }
function numberText(field, value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'Unspecified';
  return field === 'units' ? String(value) : money.format(value / 100);
}
function fact(list, label, value, key) {
  if (value === '' || value === null || value === undefined) return;
  const cell=element('div');
  cell.append(element('dt',label),element('dd',value,key ? {'data-metric':key} : {}));
  list.append(cell);
}
function panel(type, heading) {
  const card=element('section',null,{class:'card','data-card':type});
  if (heading) card.append(element('h3',heading));
  return card;
}
function appendFacts(card, pairs) {
  const list=element('dl',null,{class:'facts'});
  for(const [name,value] of pairs) fact(list,name,value);
  if(list.childElementCount) card.append(list);
}
function withEconomics(card) {
  const wrap=panel('economics','Pilot economics');
  const numbers=card.assumptions || {};
  const metrics=element('dl',null,{class:'metrics'});
  for(const [name,label] of Object.entries(metricLabels)) {
    if(Number.isFinite(card[name])) fact(metrics,label,numberText(name,card[name]),name);
  }
  if(metrics.childElementCount) wrap.append(metrics);
  const assumptions=element('p',null,{class:'provider-note'});
  const known=Object.entries(fieldLabels)
    .filter(([key])=>Number.isFinite(numbers[key]))
    .map(([key,label])=>label+' '+numberText(key,numbers[key]));
  assumptions.textContent = known.length ? known.join(' · ') : 'Add the amounts you know to calculate the pilot.';
  wrap.append(assumptions);
  return wrap;
}
function addEditor(card, numbers) {
  const details=element('details',null,{class:'editor'});
  const summary=element('summary','Edit assumptions');
  const form=element('form');
  const grid=element('div',null,{class:'edit-grid'});
  const fields=[];
  for(const [key,title] of Object.entries(fieldLabels)) {
    const label=element('label',key==='units' ? title : title+' (€)');
    const box=element('input',null,{type:'number',inputmode:key==='units'?'numeric':'decimal',
      min:0,step:key==='units'?'1':'0.01','data-assumption':key,'aria-label':title,placeholder:'Unspecified'});
    box.value=Number.isFinite(numbers[key]) ? String(key==='units' ? numbers[key] : numbers[key]/100) : '';
    fields.push({key,box,initial:box.value});
    label.append(box);grid.append(label);
  }
  const apply=element('button','Update calculation',{type:'submit',class:'compact'});
  const status=element('p','',{class:'inline-error',role:'status'});
  form.append(grid,apply,status);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(pending) {status.textContent='Wait for the current reply before updating an assumption.';return;}
    let next=session;
    const nextSources=sources.slice();
    try {
      for (const {key,box,initial} of fields) {
        if(box.value===initial) continue;
        if(!box.value.trim()) throw Error('Enter a value for every changed assumption.');
        const count=next.turns.length;
        next=setAssumption(next,key,box.value);
        for(let i=count;i<next.turns.length;i++) nextSources.push({type:'local',label:'On-device calculation'});
      }
      if(next===session) {status.textContent='Change an amount to update the calculation.';return;}
      session=next;sources=nextSources;
      render();readLatest();announce('Calculation updated.');
    } catch(error) {status.textContent=error.message || 'Check the values and try again.';}
  });
  details.append(summary,form);card.append(details);
}
function localCard(card, editable) {
  if(!card || typeof card.type!=='string') return null;
  if(card.type==='economics') {
    const wrap=withEconomics(card);
    if(editable) addEditor(wrap,card.assumptions || {});
    return wrap;
  }
  if(card.type==='experiment') {
    const wrap=panel('experiment','Experiment draft');
    appendFacts(wrap,[['Hypothesis',card.hypothesis],['Measure',card.measure],['Threshold',card.threshold],['Next step',card.next]]);
    return wrap;
  }
  if(card.type==='revision') {
    const wrap=panel('revision','What changed');
    const list=element('ul');
    for(const change of card.changes || []) {
      if(!Object.hasOwn(fieldLabels,change.field)) continue;
      list.append(element('li',fieldLabels[change.field]+' · '+ numberText(change.field,change.before)+' → '+numberText(change.field,change.after)));
    }
    if(!list.childElementCount) return null;
    wrap.append(list);return wrap;
  }
  if(card.type==='brief') {
    const wrap=panel('brief','Pilot brief');
    appendFacts(wrap,[['Goal',card.goal],['Next step',card.next]]);
    const button=element('button','Download current brief',{type:'button',class:'compact'});
    button.addEventListener('click',saveBrief);wrap.append(button);
    return wrap;
  }
  if(card.type==='clarification' && card.message) {
    const wrap=panel('clarification','A detail to clarify');
    wrap.append(element('p',card.message));return wrap;
  }
  return null;
}
function validCloud(body) {
  if(!body || body.provider!=='Cloudflare Workers AI' || typeof body.reply!=='string' ||
    !body.reply.trim() || body.reply.length>6500 || typeof body.model!=='string' || body.model.length>200) return null;
  const result={type:'cloud',provider:body.provider,model:body.model,reply:body.reply.trim()};
  const card=body.card;
  if(card && ['experiment','tradeoff','question'].includes(card.kind) &&
     typeof card.title==='string' && card.title.trim() && card.title.length<=200 &&
     Array.isArray(card.items) && card.items.length>0 && card.items.length<=8 &&
     card.items.every(item=>typeof item==='string' && item.trim() && item.length<=600)) {
    result.card={kind:card.kind,title:card.title,items:card.items.slice()};
  }
  return result;
}
function addUser(text) {
  const section=element('article',null,{'data-role':'user',class:'message'});
  section.append(element('div','You',{class:'speaker'}),element('p',text,{class:'user-text'}));
  thread.append(section);
}
function addAssistant(turn, source, last) {
  const isCloud=source.type==='cloud';
  const section=element('article',null,{'data-role':'assistant','data-provider':source.type,class:'message'});
  const speaker=element('div',null,{class:'speaker'});
  speaker.append(element('i',null,{class:'speaker-dot','aria-hidden':true}),document.createTextNode(isCloud?'AI coach':'On-device coach'));
  section.append(speaker,element('p',isCloud?source.reply:turn.reply,{class:'reply'}));
  const cards=element('div',null,{class:'response-cards'});
  const structured=turn.cards || [];
  for(const spec of structured) {
    if(spec.type==='clarification' && (isCloud || spec.message===turn.reply)) continue;
    const node=localCard(spec,last && !pending);
    if(node) cards.append(node);
  }
  if(isCloud && source.card) {
    const spec=source.card;
    const node=panel(spec.kind,spec.title);
    const list=element('ul');for(const item of spec.items) list.append(element('li',item));
    node.append(list);cards.append(node);
  }
  section.append(cards);
  if(isCloud) section.append(element('p','Cloudflare Workers AI · '+source.model,{class:'provider-note'}));
  if(source.label) section.append(element('p',source.label,{class:'provider-note'}));
  thread.append(section);
}
function render() {
  const hasTurns=session.turns.length>0 || !!pending;
  byId('main').className=hasTurns?'thread-open':'empty';
  byId('welcome').hidden=hasTurns;byId('active-title').hidden=!hasTurns;
  thread.replaceChildren();
  session.turns.forEach((turn,index)=>{
    addUser(turn.user);
    addAssistant(turn,sources[index] || {type:'local'},index===session.turns.length-1);
  });
  if(pending) addUser(pending);
  byId('pending').hidden=!pending;
  input.readOnly=!!pending;
  input.placeholder=hasTurns?'Continue the conversation…':'Tell me in your own words…';
  for(const id of ['export-chat','export-brief']) byId(id).disabled=!session.turns.length || !!pending;
  byId('clear-chat').disabled=!hasTurns;
  syncControls();
}
function syncControls() {
  const live=mode==='cloud';
  byId('send').disabled=!!pending || !input.value.trim();
  byId('send-label').textContent=live?'Send to AI coach':'Send locally';
  byId('mode-toggle').disabled=!!pending;
  byId('mode-toggle').textContent=live?'Use on-device coaching':'Use AI coaching';
  byId('mode-name').lastElementChild.textContent=live?'AI coach':'On this device';
  byId('sharing').textContent=live?'Shares your message, prior AI-session goal and last AI reply with Cloudflare Workers AI.':'On-device mode. Messages and calculations stay in this tab.';
}
function readLatest() {
  const entry=thread.querySelector('[data-role="assistant"]:last-child');
  if(entry && entry.getBoundingClientRect().top>innerHeight*.65) entry.scrollIntoView({block:'start'});
}
function download(name,content,type) {
  const url=URL.createObjectURL(new Blob([content],{type}));
  const link=element('a',null,{download:name,href:url});
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);menu.open=false;
}
function saveConversation() {
  if(!session.turns.length) return;
  const log=session.turns.map((turn,i)=>{
    const source=sources[i] || {type:'local'};
    return {user:turn.user,assistant:source.type==='cloud'?source.reply:turn.reply,source:source.type,
      ...(source.type==='cloud'?{provider:source.provider,model:source.model}:{}),
      ...(source.label?{notice:source.label}:{}),cards:turn.cards || [],...(source.card?{suggestion:source.card}:{})};
  });
  download('starlight-conversation.json',JSON.stringify({schema:'starlight.coach.conversation.v1',
    session:exportSession(session),conversation:log},null,2)+'\n','application/json');
}
function saveBrief() {
  if(!session.turns.length) return;
  download('starlight-pilot-brief.md',exportBrief(session),'text/markdown;charset=utf-8');
}
async function send(event) {
  event.preventDefault();
  const message=input.value.trim();
  if(!message || pending) return;
  let next;
  try {next=respond(session,message);} catch(err) {
    draftError.textContent=err.message || 'Please shorten the message and try again.';
    draftError.hidden=false;return;
  }
  draftError.hidden=true;
  const ticket=epoch;
  let source={type:'local',label:'On-device interpretation'};
  if(mode==='cloud') {
    pending=message;render();
    controller=new AbortController();
    const timeout=setTimeout(()=>controller?.abort(),24000);
    try {
      const context={};
      if(sharedGoal) context.goal=sharedGoal;
      if(lastSharedReply) context.previous=lastSharedReply;
      const body={consent:true,message};
      if(Object.keys(context).length) body.context=context;
      const response=await fetch('/api/arena-coach',{method:'POST',mode:'same-origin',credentials:'omit',cache:'no-store',
        headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal});
      if(!response.ok) throw Error(response.status===429?'rate-limit':'unavailable');
      const parsed=validCloud(await response.json());if(!parsed) throw Error('unavailable');
      source=parsed;
      if(ticket!==epoch) return;
      if(!sharedGoal) sharedGoal=message.slice(0,360);
      const cardContext=source.card ? [source.card.title,...source.card.items.map((item,i)=>(i+1)+'. '+item)].join(' ') : '';
      lastSharedReply=[cardContext,source.reply].filter(Boolean).join(' ').slice(0,500);
    } catch(err) {
      source={type:'fallback',label:err.message==='rate-limit'?'AI coach rate limit reached. This reply was prepared on this device.':'AI coach unavailable. This reply was prepared on this device.'};
    } finally {clearTimeout(timeout);}
  }
  if(ticket!==epoch) return;
  controller=null;pending=null;
  session=next;sources.push(source);input.value='';render();readLatest();
  announce(source.type==='cloud'?'AI coach replied.':source.type==='fallback'?source.label:'On-device coach replied.');
}
function clear() {
  epoch++;controller?.abort();controller=null;pending=null;sharedGoal='';lastSharedReply='';
  session=createSession();sources=[];input.value='';draftError.hidden=true;clearDialog.close();menu.open=false;render();input.focus();
  announce('Conversation cleared.');
}
form.addEventListener('submit',send);
input.addEventListener('input',syncControls);
input.addEventListener('keydown',event=>{
  if(event.key==='Enter' && !event.shiftKey && !event.isComposing && event.keyCode!==229 && !event.altKey) {
    event.preventDefault();if(!byId('send').disabled) form.requestSubmit();
  }
});
byId('mode-toggle').addEventListener('click',()=>{
  mode=mode==='cloud'?'local':'cloud';
  if(mode==='local') {sharedGoal='';lastSharedReply='';}
  syncControls();
  announce(mode==='cloud'?'The next send will use Cloudflare Workers AI.':'On-device coaching enabled.');
});
byId('export-chat').addEventListener('click',saveConversation);
byId('export-brief').addEventListener('click',saveBrief);
byId('clear-chat').addEventListener('click',()=>{menu.open=false;clearDialog.showModal();byId('cancel-clear').focus();});
byId('cancel-clear').addEventListener('click',()=>clearDialog.close());
byId('confirm-clear').addEventListener('click',clear);
document.addEventListener('keydown',event=>{if(event.key==='Escape') menu.open=false;});
document.addEventListener('click',event=>{if(!menu.contains(event.target)) menu.open=false;});
render();
