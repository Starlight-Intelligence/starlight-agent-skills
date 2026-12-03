import {parseSkyrimHeader,parseSteamAchievements,SKYRIM_HEADER_READ_BYTES} from './parse.mjs';
import {MAX_LOG_BYTES,telemetryObservations} from './skyrim/telemetry.mjs';
import {PLATFORMS,LANES,ROLES,empty,packet,merge,makeClip,makeCapture,makeReported,makeReview,seconds,timecode} from './journal.mjs';

const $=id=>document.getElementById(id);
const STORE='starlight.play.journal.v1';
let state=empty(),saved=false,selected='root',visible=20,noticeTimer;
const nodes=[
  {id:'root',name:'Game record',icon:'✧',type:'Journal',purpose:'Your game milestones, reported moments and practice reviews in one private record.',next:'Start with one save, achievement export or clip.',action:'Add evidence'},
  {id:'milestones',name:'Milestones',icon:'◇',type:'Game record',purpose:'Character levels, game achievements and reported milestones. Each entry keeps its source.',next:'Bring in a save or record one milestone you reached.',action:'Record a milestone'},
  {id:'clips',name:'Replays',icon:'▷',type:'Replay library',purpose:'A specific moment from a match, run or training session, with a start and end time.',next:'Choose one replay segment short enough to watch twice.',action:'Add a replay'},
  {id:'timing',name:'Timing',icon:'◷',type:'Practice focus',purpose:'Watch when the cue appeared and when you acted.',next:'Find a clip with a visible cue. Record whether the response came early, on time or late.'},
  {id:'positioning',name:'Positioning',icon:'⌖',type:'Practice focus',purpose:'Review where you stood relative to cover, a target or a teammate.',next:'Choose one decision point. Mark your position and an alternative you could test.'},
  {id:'coordination',name:'Coordination',icon:'⋈',type:'Practice focus',purpose:'Review how a specific call or handoff changed the next action.',next:'Find one call and response. Record the information shared and what followed.'},
];
const sheet=$('sheet'), sheetBody=$('sheet-body');
function el(tag,content,attrs={}) {const e=document.createElement(tag); if(content!==null&&content!==undefined)e.textContent=content;for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);return e;}
function notice(message){clearTimeout(noticeTimer);$('notice').textContent=message;noticeTimer=setTimeout(()=>$('notice').textContent='',6500);}
function nodeReviews(lane){return state.reviews.filter(r=>r.lane===lane);}
function counts(){const clips=state.observations.filter(e=>e.kind==='clip').length;return {root:state.observations.length,milestones:state.observations.length-clips,clips,...Object.fromEntries(Object.keys(LANES).map(id=>[id,new Set(nodeReviews(id).map(r=>r.observationKey)).size]))};}
function renderTree(){
  const n=counts();$('n-milestones').textContent=n.milestones;$('n-clips').textContent=n.clips;$('n-reviews').textContent=state.reviews.length;
  for(const node of nodes){const btn=$('tree-'+node.id);btn.setAttribute('aria-pressed',String(selected===node.id));btn.classList.toggle('on',n[node.id]>0);btn.setAttribute('aria-label',node.name+', '+n[node.id]+(Object.hasOwn(LANES,node.id)?' reviewed clips':' entries'));document.querySelector('[data-path="'+node.id+'"]')?.classList.toggle('on',n[node.id]>0);}
  const node=nodes.find(x=>x.id===selected),practice=Object.hasOwn(LANES,selected);
  $('node-mark').textContent=node.icon;$('node-type').textContent=node.type;$('node-title').textContent=node.name;$('node-purpose').textContent=node.purpose;
  $('node-count').textContent=n[selected]+' '+(practice?'reviewed clip'+(n[selected]===1?'':'s'):n[selected]===1?'entry':'entries');
  $('node-next').textContent=practice&&n[selected]>0?'Next attempt: '+nodeReviews(selected).at(-1).next:node.next;
  $('node-action').textContent=(node.action||'Review a replay')+' →';$('compare').hidden=!practice||n[selected]<2;
}
function buildTree(){for(const node of nodes){const b=el('button',null,{type:'button',id:'tree-'+node.id,class:'node node-'+node.id+(Object.hasOwn(LANES,node.id)?' practice':'')});b.append(el('span',node.icon,{class:'node-icon','aria-hidden':'true'}),el('strong',node.name));b.addEventListener('click',()=>{selected=node.id;renderTree();});$('graph').append(b);}}
function activeFilter(e){const f=$('filter').value;return f==='all'||(f==='clip'&&e.kind==='clip')||(f==='milestone'&&e.kind!=='clip')||(f==='reviewed'&&state.reviews.some(r=>r.observationKey===e.sourceKey));}
function origin(e){
  if(e.kind==='clip')return e.digest?'Private video · player-selected':'Linked replay · player-selected';
  if(e.kind==='capture')return 'Private screenshot · player-reported';
  if(e.kind==='reported-milestone')return 'Player-reported milestone';
  if(e.kind==='character-level')return 'Save header · imported';
  if(e.kind==='skill-level')return 'Skill log · imported';
  if(e.kind==='drill-result')return 'Practice quest · imported result';
  return 'Achievement export · imported';
}
function titleOf(e){return ['character-level','skill-level'].includes(e.kind)?e.title+' · '+e.value:e.title;}
function renderJournal(){
  const holder=$('entries');holder.replaceChildren();const rows=state.observations.filter(activeFilter).slice().reverse();
  if(!rows.length){const box=el('div',null,{class:'empty'}),copy=el('div');box.append(el('strong','◇',{class:'stamp','aria-hidden':'true'}),copy);copy.append(el('h3',state.observations.length?'No matching entries':'Your first entry starts here'),el('p',state.observations.length?'Choose another evidence filter.':'Import a save, record a milestone or mark a moment from play.'));holder.append(box);}
  for(const e of rows.slice(0,visible)){
    const wrap=el('article',null,{class:'entry'}),body=el('div'),tools=el('div',null,{class:'toolrow'});body.append(el('div',(PLATFORMS[e.source]||'Starlight')+' / '+origin(e),{class:'meta'}),el('h3',titleOf(e)));
    let desc=[e.game,e.timestamp?.slice(0,10),e.kind==='clip'?timecode(e.start)+'–'+timecode(e.end):''].filter(Boolean).join(' · ');
    if(e.kind==='drill-result')desc=e.hits+'/3 cue hits · '+e.correctHolds+'/3 correct holds'+(e.medianLatencyMs!==null?' · '+e.medianLatencyMs+' ms median response':'');if(desc)body.append(el('p',desc));if(e.url){const link=el('a','Open replay ↗',{href:e.url,target:'_blank',rel:'noopener noreferrer'});body.append(link);}
    if(e.digest)body.append(el('p','File fingerprint '+e.digest.slice(0,12)+'…'));
    for(const r of state.reviews.filter(r=>r.observationKey===e.sourceKey)){const c=el('div',null,{class:'review'});c.append(el('strong',LANES[r.lane]+' · '+ROLES[r.role]),el('p',r.action),el('p','Next attempt: '+r.next));body.append(c);}
    if(e.kind==='clip'){const btn=el('button','Review →',{class:'textbtn'});btn.onclick=()=>openReview(e.sourceKey,Object.hasOwn(LANES,selected)?selected:'timing');tools.append(btn);}
    if(e.digest){const btn=el('button','Check file',{class:'textbtn'});btn.onclick=()=>openVerify(e);tools.append(btn);}
    wrap.append(body,tools);holder.append(wrap);
  }
  $('more').hidden=rows.length<=visible;
}
function render(){renderTree();renderJournal();$('export').disabled=!state.observations.length;$('save').disabled=saved||!state.observations.length;$('erase').disabled=!state.observations.length&&!saved;$('save').textContent=saved?'Saved on this device':'Save on this device';$('storage-note').textContent=saved?'This browser keeps a local copy and saves your edits. Clear the journal to erase that copy.':'This journal lasts until you close or reload the page. Export it or save it on this device.';}
function commit(incoming){const next=merge(state,incoming),n=next.observations.length-state.observations.length,r=next.reviews.length-state.reviews.length;if(saved){try{localStorage.setItem(STORE,JSON.stringify(next));}catch{throw Error('Device storage is unavailable or full. Export your journal before adding more.');}}state=next;visible=20;$('filter').value='all';render();return n||r?('Added '+[n?n+' evidence '+(n===1?'entry':'entries'):'',r?r+' practice '+(r===1?'review':'reviews'):''].filter(Boolean).join(' and ')+'.'):'Already recorded. Your journal is unchanged.';}
function open(title,html){$('sheet-title').textContent=title;sheetBody.innerHTML=html;$('sheet-status').textContent='';if(!sheet.open)sheet.showModal();}
const field=(label,control)=>'<label class="field"><span>'+label+'</span>'+control+'</label>';
const select=(id,map)=>'<select id="'+id+'">'+Object.entries(map).map(([key,v])=>'<option value="'+key+'">'+v+'</option>').join('')+'</select>';
const txt=(id,max,placeholder='')=>'<input id="'+id+'" maxlength="'+max+'" placeholder="'+placeholder+'" required>';
const actions=label=>'<div class="actions"><button class="btn gold" type="submit">'+label+'</button></div>';
function bind(run){const form=sheetBody.querySelector('form');form.onsubmit=async e=>{e.preventDefault();const submit=form.querySelector('[type=submit]');submit.disabled=true;$('sheet-status').textContent='';try{const accept=incoming=>{if(!sheet.open||!form.isConnected)throw Error('Import cancelled.');return commit(incoming);};const result=await run(accept);if(!sheet.open||!form.isConnected)return;if(result){sheet.close();notice(result);}}catch(err){if(sheet.open&&form.isConnected)$('sheet-status').textContent=err.message||'Could not complete the action.';}finally{submit.disabled=false;}};}
function dataFile(id,limit){const f=$(id).files[0];if(!f)throw Error('Choose a file first.');if(f.size>limit)throw Error('The selected file exceeds the size limit.');return f;}
const fileField=(id,accept,label)=>field(label,'<input type="file" id="'+id+'" accept="'+accept+'" required>');
const decode=async f=>{try{return new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer());}catch{throw Error('Choose a UTF-8 text or JSON file.');}};
function asJSON(s){try{return JSON.parse(s);}catch{throw Error('The selected file is not valid JSON.');}}
async function fingerprint(f){if(!f.size)throw Error('Choose a nonempty capture file.');if(!crypto.subtle)throw Error('Open the HTTPS edition to fingerprint a private file.');return [...new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer()))].map(n=>n.toString(16).padStart(2,'0')).join('');}
const sourceGame=()=>'<div class="row">'+field('Platform',select('platform',PLATFORMS))+field('Game',txt('game',100,'Game title'))+'</div>';
const timeFields=()=>'<div class="row" id="interval">'+field('Start time',txt('start',8,'0:04'))+field('End time',txt('end',8,'0:15'))+'</div>';
const modes='<div class="modes" aria-label="Evidence source">'+[['file','Game file'],['clip','Replay / capture'],['manual','Reported milestone']].map(([k,n])=>'<button data-mode="'+k+'" type="button">'+n+'</button>').join('')+'</div>';
function openAdd(mode='file'){
  let body='';
  if(mode==='file')body=field('Import format',select('format',{save:'Skyrim PC save (.ess)',steam:'Steam achievements (.json)',log:'Skyrim skill log (.log / .txt, experimental)'}))+'<p class="help" id="format-help"></p>'+fileField('file','.ess','Game file')+'<div id="steam-id" hidden>'+field('Steam AppID, when the export omits the game name','<input id="appid" inputmode="numeric" maxlength="10" placeholder="For example 489830">')+'</div><p class="help">Imported records describe the selected file. They carry no platform signature or practice rating.</p>'+actions('Import evidence');
  if(mode==='manual')body=sourceGame()+field('What milestone did you reach?',txt('summary',240,'Example: completed the third arena'))+'<p class="help">A reported milestone records your account of play. No account connection is needed.</p>'+actions('Record milestone');
  if(mode==='clip')body=field('Capture source',select('media',{link:'A clip link I can share',video:'Private video file',image:'Private screenshot'}))+sourceGame()+field('What happened?',txt('summary',240,'Describe one observable moment'))+'<div id="link-field">'+field('Clip link',txt('url',1200,'https://…'))+'</div><div id="local-field" hidden>'+fileField('media-file','video/*,image/*','Private capture · 64 MiB maximum')+'<p class="help">Only a SHA-256 fingerprint is kept. The file and its name stay out of the journal. Reselect the original to check it later.</p></div>'+timeFields()+'<label class="confirm"><input type="checkbox" required>I own this capture or have permission to reference it.</label>'+actions('Add capture');
  open('Add evidence',modes+'<form>'+body+'</form>');for(const b of sheetBody.querySelectorAll('[data-mode]')){b.setAttribute('aria-pressed',String(b.dataset.mode===mode));b.onclick=()=>openAdd(b.dataset.mode);}
  if(mode==='file'){
    const setFormat=()=>{const k=$('format').value;$('steam-id').hidden=k!=='steam';$('file').accept={steam:'.json,application/json',save:'.ess',log:'.log,.txt,text/plain'}[k];$('file').value='';$('format-help').textContent={steam:'Choose a GetPlayerAchievements JSON export (2 MiB maximum). Only unlocked achievements are kept. Your Steam ID and account credentials are unnecessary.',save:'Reads the character level from a supported PC save header. Character names, location, screenshot and save contents stay out of the journal.',log:'Requires the optional Starlight Papyrus exporter. Choose a marked skill log excerpt up to 1 MiB.'}[k];if(k==='log')$('format-help').append(' ',el('a','Exporter setup ↗',{href:'./skyrim/README.md',target:'_blank',rel:'noopener'}));};$('format').onchange=setFormat;setFormat();
    bind(async(accept)=>{const k=$('format').value,f=dataFile('file',k==='save'?Infinity:k==='log'?MAX_LOG_BYTES:2*1024*1024);let rows;
      if(k==='save')rows=[parseSkyrimHeader(new Uint8Array(await f.slice(0,SKYRIM_HEADER_READ_BYTES).arrayBuffer()))];
      else if(k==='steam')rows=parseSteamAchievements(asJSON(await decode(f)),$('appid').value.trim()||undefined);
      else rows=telemetryObservations(await decode(f));
      if(!rows.length)throw Error('No unlocked achievements were present in this export.');return accept(packet(rows));});
  }
  if(mode==='manual')bind(accept=>accept(packet([makeReported({source:$('platform').value,game:$('game').value,title:$('summary').value})])));
  if(mode==='clip'){
    function setMedia(){const k=$('media').value;$('link-field').hidden=k!=='link';$('url').required=k==='link';$('local-field').hidden=k==='link';$('media-file').required=k!=='link';$('media-file').accept=k==='image'?'image/*':'video/*';$('interval').hidden=k==='image';$('start').required=$('end').required=k!=='image';}
    $('media').onchange=setMedia;setMedia();bind(async(accept)=>{const k=$('media').value, row={source:$('platform').value,game:$('game').value,title:$('summary').value};if(k==='link')row.url=$('url').value;else row.digest=await fingerprint(dataFile('media-file',64*1024*1024));if(k==='image')return accept(packet([makeCapture(row)]));row.start=seconds($('start').value);row.end=seconds($('end').value);return accept(packet([makeClip(row)]));});
  }
}
function openReview(key,lane='timing'){
  const clips=state.observations.filter(e=>e.kind==='clip');
  if(!clips.length){openAdd('clip');$('sheet-status').textContent='Record a replay first, then review the moment.';return;}
  open('Review a replay','<form>'+field('Replay','<select id="review-clip"></select>')+'<div class="row">'+field('Practice focus',select('lane',LANES))+field('Review source',select('role',ROLES))+'</div>'+field('Observed action','<textarea id="action" maxlength="320" rows="2" required placeholder="Describe what you can see in this interval."></textarea>')+field('Next attempt','<textarea id="next" rows="2" maxlength="320" required placeholder="Name one repeatable change to try."></textarea>')+'<p class="help">Coach feedback is recorded by the player. The journal does not authenticate a reviewer.</p>'+actions('Save practice review')+'</form>');
  for(const e of clips)$('review-clip').append(el('option',e.title+' · '+timecode(e.start),{value:e.sourceKey}));$('review-clip').value=key||clips.at(-1).sourceKey;$('lane').value=lane;
  bind(()=>{const r=makeReview({observationKey:$('review-clip').value,lane:$('lane').value,role:$('role').value,action:$('action').value,next:$('next').value});selected=r.lane;return commit(packet([], [r]));});
}
function openComparison(lane){
  const rs=nodeReviews(lane),keys=[...new Set(rs.map(r=>r.observationKey))];if(keys.length<2)return;
  open('Compare '+LANES[lane].toLowerCase(),'<p class="help">Compare the same observable action in two intervals. Look for a change in the cue, the response or the outcome.</p><div class="row">'+field('First clip','<select id="left"></select>')+field('Second clip','<select id="right"></select>')+'</div><div id="comparison"></div>');
  for(const id of ['left','right'])for(const key of keys){const e=state.observations.find(x=>x.sourceKey===key);$(id).append(el('option',e.title+' · '+timecode(e.start),{value:key}));}
  $('left').value=keys.at(-2);$('right').value=keys.at(-1);const draw=()=>{const host=$('comparison');host.replaceChildren();if($('left').value===$('right').value){host.textContent='Choose two different intervals.';return;}
    for(const id of ['left','right']){const k=$(id).value,e=state.observations.find(x=>x.sourceKey===k),c=el('article',null,{class:'compare-card'});c.append(el('strong',e.title),el('p',e.game+' · '+timecode(e.start)+'–'+timecode(e.end)));for(const r of rs.filter(x=>x.observationKey===k)){c.append(el('small',ROLES[r.role]),el('p',r.action),el('p','Next attempt: '+r.next));}host.append(c);}};
  $('left').onchange=$('right').onchange=draw;draw();
}
function openVerify(e){open('Check the private file','<form>'+fileField('verify-file','image/*,video/*','Original capture · up to 64 MiB')+'<p class="help">Compare the local file’s bytes to the SHA-256 in this entry.</p>'+actions('Check fingerprint')+'</form>');bind(async()=>{if(await fingerprint(dataFile('verify-file',64*1024*1024))!==e.digest)throw Error('This file does not match the stored fingerprint.');return 'The original capture bytes match this entry.';});}
$('close').onclick=()=>sheet.close();$('add').onclick=()=>openAdd();$('filter').onchange=()=>{visible=20;renderJournal();};$('more').onclick=()=>{visible+=20;renderJournal();};$('compare').onclick=()=>openComparison(selected);
$('node-action').onclick=()=>{if(Object.hasOwn(LANES,selected))openReview(null,selected);else openAdd(selected==='clips'?'clip':'file');};
$('import').onclick=()=>{open('Import a passport','<form>'+fileField('passport-file','.json,application/json','Passport JSON · up to 8 MiB')+'<p class="help">Merge local entries without counting identical evidence twice. Restored declarations keep their supplied labels.</p>'+actions('Merge entries')+'</form>');bind(async(accept)=>accept(asJSON(await decode(dataFile('passport-file',8*1024*1024)))));};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)+'\n'],{type:'application/json'}));const a=el('a',null,{href:url,download:'starlight-gaming-passport.json'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);notice('Passport exported. Keep entries and private clip links with people you trust.');};
$('save').onclick=()=>{try{localStorage.setItem(STORE,JSON.stringify(state));saved=true;render();notice('Saved on this device. Future edits will update this local copy.');}catch{notice('This browser could not save the journal. Use Export passport.');}};
$('erase').onclick=()=>{open('Clear this journal?','<form><p class="help">Remove every entry and review from this tab and its saved device copy. Previously downloaded exports are yours to keep.</p>'+actions('Clear all local entries')+'</form>');bind(()=>{if(saved)localStorage.removeItem(STORE);state=empty();saved=false;selected='root';visible=20;render();return 'Journal cleared.';});};
try{const stored=localStorage.getItem(STORE);if(stored!==null){saved=true;if(stored.length>8*1024*1024)throw Error();state=merge(empty(),asJSON(stored));}}catch{notice('The saved journal could not be read. Import a known export or clear local storage.');}
buildTree();render();
