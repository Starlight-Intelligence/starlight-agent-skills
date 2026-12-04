'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const Nexus = require('../web/nexus.js');
const expedition = require('../web/expedition.js');
const providers = require('../web/providers/adapters.js');
const winning = ['enter','observe','push','push','brace','push','guardTool','push','brace','brace','push','cross'];
const payload = {sha:Nexus.snapshot.sha, html_url:Nexus.snapshot.url, commit:{message:Nexus.snapshot.title, committer:{date:Nexus.snapshot.date}}};
function storage() {
  const data = new Map();
  return {get length(){ return data.size; }, key:n=>[...data.keys()][n], getItem:k=>data.get(k)??null,
    setItem:(k,v)=>data.set(k,String(v)), removeItem:k=>data.delete(k)};
}
function setup(opts) {
  const store = storage();
  const p = Nexus.open({storage:store, expedition, providers, ...opts});
  return {p,store};
}
test('opening the profile persists one scoped editable swarm; stale, duplicate and foreign writes fail', () => {
  const {p,store} = setup();
  assert.match(store.getItem(Nexus.prefix+'swarm'),/product-architect/);
  const s=p.view().swarm;
  assert.equal(s.members.length,4);
  assert.equal(p.saveSwarm({...s,name:'Observatory crew'}).revision,1);
  assert.throws(()=>p.saveSwarm({...s, name:'old'}), /another tab/);
  assert.throws(()=>p.saveSwarm({...s,ownerId:'human:other'}), /different profile/);
  assert.throws(()=>p.saveSwarm({...s,revision:1,members:[s.members[0],s.members[0]]}), /unique/);
  assert.equal(Nexus.open({storage:store}).view().swarm.name,'Observatory crew');
  store.setItem('starlight.nexus.v1:human:other:swarm',JSON.stringify({name:'other'}));
  assert.equal(p.view().swarm.name,'Observatory crew');
});
test('game completion independently replayed, XP is idempotent, gaming guild and mastery isolated', () => {
  const {p,store}=setup();
  assert.throws(()=>p.acceptExpedition(['cross']));
  assert.throws(()=>p.acceptExpedition(['enter']),/Complete/);
  assert.equal(p.acceptExpedition(winning).xp,40);
  p.acceptExpedition(winning);
  const state=Nexus.open({storage:store,expedition}).view();
  assert.equal(state.achievements.length,1);
  assert.equal(state.progress.gaming.xp,40); assert.equal(state.progress.engineering.xp,0);
  assert.equal(state.progress.gaming.mastery[0].unlocked,true);
  assert.deepEqual(state.progress.gaming.mastery[1].requires,[state.progress.gaming.mastery[0].id]);
  assert.equal(state.guild.level,2);
});
test('forged local XP, domain changes, unsigned receipts and edits to a saved trace cannot grant professional or game XP',async()=>{
  const {p,store}=setup();
  const valid=p.acceptExpedition(winning); const key=Nexus.prefix+'award:'+valid.id;
  store.setItem(key,JSON.stringify({...valid,domain:'engineering',xp:9999}));
  store.setItem(Nexus.prefix+'award:signed:fake',JSON.stringify({id:'fake',xp:999,evidence:'kernel-verified',actorId:Nexus.actorId}));
  let state=p.view(); assert.equal(state.progress.engineering.xp,0); assert.equal(state.progress.gaming.xp,40);
  store.setItem(key,JSON.stringify({...valid,trace:['enter']}));assert.equal(p.view().progress.gaming.xp,0);
  await assert.rejects(p.importAcceptedReceipt({id:'fake'}),/unavailable/); assert.equal(p.view().achievements.length,0);
});
test('signed policy integration recomputes credits and invalidates a mutated cached receipt',async()=>{
  const good={id:'receipt:test:signed',body:'accepted'};
  // Isolate the state boundary. Separate Kernel cryptographic tests exercise the real verifier.
  const kernel={verify:async(raw,actor)=>{assert.deepEqual(raw,good);assert.equal(actor,Nexus.actorId);
    return {id:raw.id, domain:'engineering',at:'2026-12-04T00:00:00Z',title:'Accepted engineering job'};}};
  const {p,store}=setup({kernel});await p.importAcceptedReceipt(good);await p.importAcceptedReceipt(good);
  assert.equal(p.view().progress.engineering.xp,60);assert.equal(p.view().progress.education.xp,0);
  store.setItem(Nexus.prefix+'award:signed:'+good.id,JSON.stringify({id:good.id,receipt:{...good,body:'tampered'}}));
  const fresh=Nexus.open({storage:store,kernel});await fresh.ready;assert.equal(fresh.view().progress.engineering.xp,0);
});
test('authoritative source metadata, selected local file and pinned snapshots have distinct evidence',async()=>{
  let called=0;
  const {p}=setup({fetch:async(url,options)=>{
    called++; assert.equal(url,'https://api.github.com/repos/frankxai/skills/commits/'+Nexus.snapshot.sha);
    assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');
    return {ok:true,json:async()=>payload};
  }});
  assert.equal(p.importFile(payload).evidence,'user-declared');assert.equal(p.importSnapshot().evidence,'connector-snapshot');
  const ref=await p.importGitHub(Nexus.snapshot.url);assert.equal(called,1);
  assert.equal(ref.evidence,'provider-verified');assert.equal(ref.rights.redistribute,false);
  assert.equal(p.importSnapshot().evidence,'provider-verified');assert.equal(p.view().artifacts.length,1);
  assert.equal(p.view().progress.engineering.xp,0);
  p.forgetArtifact(ref.id);assert.equal(p.view().artifacts.length,0);
});
test('live import rejects noncanonical host, redirections, mismatched object, partial SHA and confidential query',async()=>{
  let calls=0;const {p}=setup({fetch:async()=>{calls++;return {ok:true,json:async()=>({...payload,sha:'1'.repeat(40)})};}});
  for(const url of [Nexus.snapshot.url.replace('github.com','example.org'),Nexus.snapshot.url+'?access_token=secret',
    Nexus.snapshot.url.replace('github.com','u:p@github.com'),Nexus.snapshot.url.slice(0,-2)]) await assert.rejects(p.importGitHub(url));
  assert.equal(calls,0);await assert.rejects(p.importGitHub(Nexus.snapshot.url),/does not match/);
  assert.equal(p.view().artifacts.length,0);
});
test('Suno native, portable projection and pinned capture deduplicate; no creative XP or distribution claims',()=>{
  const {p}=setup();const ref=p.importSunoSnapshot();
  assert.equal(ref.title,'Stay A Little');assert.equal(ref.source.visibility,'public');
  const raw={schemaVersion:'nexus.artifact-import.v1',provider:'suno',title:'User supplied',url:ref.url,kind:'audio',evidence:'provider-verified'};
  assert.equal(p.importFile(raw).evidence,'connector-snapshot');assert.equal(p.view().portfolio.length,1);
  assert.equal(p.view().progress.creative.xp,0);assert.equal(p.view().portfolio[0].license,'Unspecified');
  assert.throws(()=>p.importFile({...raw,url:ref.url+'/private-token'}));
  assert.throws(()=>p.importFile({...raw,provider:'canva',url:'https://www.canva.com/design/row/private-bearer/view'}));
  assert.throws(()=>p.importFile({...raw,provider:'gencreator'}));
  assert.equal(p.exportPassport().artifacts.length,1);assert.equal(p.measurements().humanAdoption,null);
  assert.ok(!JSON.stringify(p.measurements()).includes('Stay A Little'));
});
test('selected private conversation keeps metadata, discards message bodies; missing storage writes fail loudly',()=>{
  const {p}=setup();const id='1346ee88-26d9-4d48-9178-60d604576b27';
  const ref=p.importFile({provider:'chatgpt',record:{id,title:'Private study',mapping:{secret:'never save this field'}}});
  assert.equal(ref.visibility,'private');assert.equal(ref.ownership,'unverified');
  assert.ok(!JSON.stringify(p.exportPassport()).includes('never save this field'));
  assert.throws(()=>Nexus.open({storage:{...storage(),setItem(){throw Error('quota');}}}),/could not be saved/);
});
test('a malformed telemetry record does not invalidate the profile or imply public adoption',()=>{
  const {p,store}=setup();store.setItem(Nexus.prefix+'event:broken','{');
  store.setItem(Nexus.prefix+'event:wrong-type','{"type":"profile_opened","at":42}');
  p.record('profile_opened');assert.equal(p.measurements().profileOpens,1);
  assert.equal(p.measurements().commercialConversion,null);assert.throws(()=>p.record('purchase_confirmed'));
});
