import test from 'node:test';
import assert from 'node:assert/strict';
import handoff from '../web/bridges/memory.js';

const row = {
  type:'artifact', id:'artifact:chatgpt:private-identifier', provider:'chatgpt', kind:'conversation',
  title:'A PRIVATE name', url:'https://chatgpt.com/c/private-id', ownerAttribution:'secret-handle',
  notes:'DENY [[secret vault]]',raw_content:'do not copy', tenant_id:'spoofed', license:'private contract',
  evidence:'provider-verified', sip_attestation:{verified_by:'fabricated'}
};

test('one opt-in Memory file is detached from source identity, authority and content', () => {
  const a = handoff.prepare(row, 'memory');
  const b = handoff.prepare(row, 'memory');
  const data = JSON.parse(a.text);
  assert.equal(data.provider,'chatgpt'); assert.equal(data.kind,'conversation');
  assert.deepEqual(Object.keys(data).sort(),['format','id','kind','preparedAt','provider']);
  assert.notEqual(data.id,JSON.parse(b.text).id);
  assert.doesNotMatch(a.text,/PRIVATE|private-id|vault|tenant|secret|attestation|contract|https:|verified/i);
  assert.match(a.filename,/^nexus-memory-[a-f0-9-]+\.json$/);
});

test('host must bind the authenticated tenant; replay of one packet yields the same record', () => {
  const p = JSON.parse(handoff.prepare(row,'memory').text);
  assert.throws(() => handoff.bindMemoryTenant(p));
  assert.throws(() => handoff.bindMemoryTenant({...p,tenant_id:'client supplied'}, {tenant_id:'host'}));
  assert.throws(() => handoff.bindMemoryTenant({...p,preparedAt:'2026-02-30T00:00:00.000Z'}, {tenant_id:'host'}));
  const r = handoff.bindMemoryTenant(p,{tenant_id:'tenant:example'});
  assert.equal(r.tenant_id,'tenant:example');
  assert.equal(r.privacy_class,'private'); assert.equal(r.trust,0);
  assert.equal(r.retention_policy,'rolling_90d'); assert.equal(r.provenance[0].transform,'redacted');
  assert.deepEqual(r,handoff.bindMemoryTenant(p,{tenant_id:'tenant:example'}));
});

test('Atlas outputs a separately opted-in sealed metadata projection with no attestation or outbound links', () => {
  const note = handoff.prepare({...row,kind:'private-kind: injected\n---'},'atlas');
  assert.match(note.text,/^---\ntype: observation\nstatus: draft\nprivacy_class: private-shareable/);
  assert.match(note.text,/ChatGPT reference/i);
  assert.doesNotMatch(note.text,/private-id|secret-handle|secret vault|PRIVATE name|https:|sip_attestation|private-kind|\[\[/);
  assert.match(note.filename,/^nexus-chatgpt-[a-f0-9-]+\.md$/);
});

test('only one recognized passport artifact enters either bridge', () => {
  for (const r of [null,[row],{...row,provider:'constructor'},{...row,id:'artifact:suno:bad'},{...row,type:'achievement'}]) {
    assert.throws(() => handoff.prepare(r,'atlas'));
  }
  assert.throws(() => handoff.prepare(row, 'publish'));
});

test('GenCreator handoffs disclose the approved artifact kind without a source digest or protected workspace', () => {
  const source = 'sha256:' + 'f'.repeat(64);
  const selected = {...row, provider:'gencreator', kind:'book', id:'artifact:gencreator:' + source, externalId:source, workspaceId:'private-workspace'};
  const packet = JSON.parse(handoff.prepare(selected,'memory').text);
  assert.equal(packet.kind,'book');
  assert.match(handoff.bindMemoryTenant(packet,{tenant_id:'test'}).summary,/GenCreator book/);
  const note = handoff.prepare(selected,'atlas').text;
  assert.match(note,/GenCreator book reference/);
  for (const text of [JSON.stringify(packet),note]) assert.doesNotMatch(text,/sha256|private-workspace|PRIVATE name|private-id/);
});
