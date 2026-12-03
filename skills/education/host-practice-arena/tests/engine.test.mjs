import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFileSync,spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { availableOptions,createReceipt,packDigest,scoreRun,validatePack,verifyReceipt } from '../references/web/engine.mjs';

const pack = JSON.parse(await readFile(new URL('../references/web/business-pilot-v1.json',import.meta.url)));
const good = ['desk','concierge','matched-pilot'];
const runId = 'cc77db86-eac9-4a88-994d-a23ac763414a';
const clone = value => structuredClone(value);
const make = (overrides = {}) => createReceipt(pack,{mode:'agent',choices:good,...overrides},runId);
const cli = fileURLToPath(new URL('../scripts/arena.mjs',import.meta.url));
const fixture = fileURLToPath(new URL('../examples/submission.json',import.meta.url));

test('a bounded pilot covers labor, supplies, setup, affordability and working capital', () => {
  assert.equal(validatePack(pack),pack);
  const {points,economics,rooms} = scoreRun(pack,good);
  assert.equal(points,9);
  assert.deepEqual(rooms.map(room => room.points),[3,3,3]);
  assert.deepEqual(economics,{
    currency:'EUR',priceCents:24000,variableCostCents:7500,contributionCents:16500,units:3,
    setupCents:12000,forecastCents:37500,budgetCents:45000,requiredCashCents:34500,withinBudget:true,breakEvenUnits:1
  });
  const expensive = scoreRun(pack,['network','bespoke','matched-pilot']);
  assert.equal(expensive.economics.units,1);
  assert.equal(expensive.economics.requiredCashCents,60500);
  assert.equal(expensive.economics.withinBudget,false);
  assert.equal(expensive.rooms[1].points,1);
  const overCeiling = scoreRun(pack,['desk','bespoke','walkthrough']);
  assert.equal(overCeiling.economics.units,0);
  const loss = scoreRun(pack,['riders','guide','reader-test']);
  assert.equal(loss.economics.forecastCents,-2800);
  assert.equal(loss.economics.breakEvenUnits,null);
  assert.equal(loss.rooms[1].points,1);
});

test('explicit branches reject unreachable answers and route the next coaching cue', () => {
  assert.deepEqual(availableOptions(pack,1,['riders']).map(row => row.id),['concierge','guide']);
  assert.throws(() => scoreRun(pack,['riders','concierge','matched-pilot']),/unavailable/);
  assert.throws(() => availableOptions(pack,2,['riders','bespoke']),/unavailable/);
  assert.throws(() => availableOptions(pack,2,[]),/Prior room choices/);
  assert.throws(() => scoreRun(pack,['desk']),/three rooms/);
  const attempt = scoreRun(pack,['desk','concierge','votes']);
  assert.equal(attempt.next,attempt.rooms[2].next);
});

test('each legal path produces a reproducible feedback result', async () => {
  let count = 0;
  for (const buyer of availableOptions(pack,0)) {
    for (const offer of availableOptions(pack,1,[buyer.id])) {
      for (const evidence of availableOptions(pack,2,[buyer.id,offer.id])) {
        const input = {mode:'human',choices:[buyer.id,offer.id,evidence.id]};
        const receipt = await createReceipt(pack,input,runId);
        assert.deepEqual(await verifyReceipt(pack,JSON.parse(JSON.stringify(receipt))),receipt);
        assert.deepEqual(await createReceipt(pack,input,runId),receipt);
        assert.ok(receipt.score.points >= 0 && receipt.score.points <= 9);
        count++;
      }
    }
  }
  assert.ok(count > 20);
});

test('scores and fixture labels are independent of human, agent and team mode', async () => {
  for (const mode of ['human','team','agent']) {
    const run = await make({mode,claim:'Self report; independent evidence required.'});
    assert.equal((await verifyReceipt(pack,run)).mode,mode);
    assert.equal(run.score.points,9);
    assert.equal(run.claim,'Self report; independent evidence required.');
  }
  await assert.rejects(make({mode:'ranked'}),/mode/);
  await assert.rejects(make({claim:'a'.repeat(801)}),/self-reported note/);
  await assert.rejects(createReceipt(pack,{mode:'human',choices:good},'same'),/UUID/);
});

test('verification rejects score, mode, note, economics, pack, edition and field tampering', async () => {
  const clean = await make();
  for (const edit of [
    r=>{r.score.points=8;}, r=>{r.score.rooms[0].points=0;}, r=>{r.score.economics.forecastCents+=1;},
    r=>{r.mode='human';}, r=>{r.claim='New claim';}, r=>{r.choices[2]='walkthrough';},
    r=>{r.packId='other';}, r=>{r.packVersion='2.0.0';}, r=>{r.packDigest='0'.repeat(64);},
    r=>{r.recordDigest='0'.repeat(64);}, r=>{r.score.extra=1;}, r=>{r.account='unasked';}
  ]) {
    const altered = clone(clean);
    edit(altered);
    await assert.rejects(verifyReceipt(pack,altered));
  }
});

test('a fork has a distinct content digest; reordered JSON remains portable', async () => {
  const reordered = Object.fromEntries(Object.entries(pack).reverse());
  assert.equal(await packDigest(reordered),await packDigest(pack));
  const changed = clone(pack);
  changed.brief += ' Revised scenario.';
  assert.notEqual(await packDigest(changed),await packDigest(pack));
  await assert.rejects(verifyReceipt(changed,await make()),/Pack content/);
  const fork = clone(pack);
  fork.id = 'cooperative-test';
  fork.rooms[0].id = 'owner';
  fork.rooms[1].id = 'trial';
  fork.rooms[2].options.at(-1).when = {owner:['riders'],trial:['guide']};
  assert.equal(scoreRun(fork,['riders','guide','reader-test']).rooms[2].points,3);
});

test('malformed money, duplicate ids and invalid or dead branch conditions fail validation', () => {
  for (const edit of [
    p=>{p.rooms[0].options[0].demand=-1;},p=>{p.rooms[1].options[0].hourlyCents=3.5;},
    p=>{p.rooms[0].options[1].id=p.rooms[0].options[0].id;},p=>{p.rooms[1].id=p.rooms[0].id;},
    p=>{p.rooms[1].options[0].when.buyer=['unknown'];},p=>{p.rooms[1].options[0].when.offer=['bespoke'];},
    p=>{p.rooms[2].options.at(-1).when={buyer:['riders'],offer:['bespoke']};},
    p=>{p.rooms[1].options.forEach(option=>option.when={buyer:['desk']});},
    p=>{p.rooms[0].options[0].href='https://untrusted.example';},p=>{p.rooms[0].options[1].points=8;}
  ]) {
    const bad = clone(pack);
    edit(bad);
    assert.throws(() => validatePack(bad));
  }
});

test('working capital exact boundary and fractional-hour cents follow explicit integer rules', () => {
  const edge = clone(pack);
  edge.budgetCents = 34500;
  assert.equal(scoreRun(edge,good).economics.withinBudget,true);
  edge.budgetCents--;
  assert.equal(scoreRun(edge,good).economics.withinBudget,false);
  const offer = edge.rooms[1].options.find(item => item.id === 'concierge');
  offer.laborMinutes = 1;
  offer.hourlyCents = 30;
  offer.otherCostCents = 0;
  assert.equal(scoreRun(edge,good).economics.variableCostCents,1);
});

test('CLI inspect, perform and replay a receipt; claimed profit edits fail', () => {
  const info = JSON.parse(execFileSync(process.execPath,[cli,'inspect']));
  assert.equal(info.pack.id,pack.id);
  const produced = execFileSync(process.execPath,[cli,'play',fixture]);
  const replay = execFileSync(process.execPath,[cli,'verify','-'],{input:produced});
  assert.deepEqual(JSON.parse(replay),JSON.parse(produced));
  const altered = JSON.parse(produced);
  altered.score.economics.forecastCents = 700000;
  const failure = spawnSync(process.execPath,[cli,'verify','-'],{input:JSON.stringify(altered),encoding:'utf8'});
  assert.equal(failure.status,1);
  assert.match(failure.stderr,/differs from replay/);
  const tooLarge = spawnSync(process.execPath,[cli,'play','-'],{input:'x'.repeat(262145),encoding:'utf8'});
  assert.equal(tooLarge.status,1);
  assert.match(tooLarge.stderr,/256 KiB/);
});
