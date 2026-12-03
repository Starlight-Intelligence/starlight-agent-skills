import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, mkdtemp, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createReceipt} from '../references/web/engine.mjs';
import {newAlias, makeSubmission, judgeEntries} from '../references/web/board.mjs';

const packURL = new URL('../references/web/business-pilot-v1.json', import.meta.url);
const boardPath = fileURLToPath(new URL('../references/web/board.mjs', import.meta.url));
const pack = JSON.parse(await readFile(packURL, 'utf8'));
const event = 'guild-open';
const alias = number => 'pilot-' + String(number).padStart(12, '0');
const high = ['desk','concierge','matched-pilot'];
const low = ['riders','guide','votes'];

async function enter(n, mode = 'human', publish = false, choices = high) {
  const receipt = await createReceipt(pack, {mode, choices, claim:'Private practice note ' + n});
  return makeSubmission(pack, event, alias(n), receipt, publish);
}

test('requires valid event identifiers, opaque aliases, and explicit local judging consent', async () => {
  assert.match(newAlias(), /^pilot-[a-f0-9]{12}$/);
  const s = await enter(1);
  assert.deepEqual(s.consent, {judge:true,publish:false});
  await assert.rejects(makeSubmission(pack, event, 'Jane Doe', s.receipt), /alias/i);
  await assert.rejects(makeSubmission(pack, '../other', alias(2), s.receipt), /slug/);
  await assert.rejects(judgeEntries(pack,event,[{...s, consent:{judge:false,publish:true}}]), /consent/i);
  await assert.rejects(judgeEntries(pack,event,[{...s, consent:{judge:true,publish:'yes'}}]), /consent/i);
  await assert.rejects(judgeEntries(pack,event,[{...s, rawEmail:'x'}]), /envelope/i);
});

test('two hosts resolve repeated envelopes deterministically, preserve ties and filter by mode', async () => {
  const entries = await Promise.all([enter(2,'human',true),enter(3,'agent',true,low),enter(1,'team',true)]);
  const a = await judgeEntries(pack,event,entries);
  const b = await judgeEntries(pack,event,[entries[2],entries[0],entries[1],entries[0]]);
  assert.deepEqual(a,b);
  assert.deepEqual(a.standings.map(s=>s.rank), [1,1,3]);
  assert.deepEqual(a.standings.map(s=>s.alias), [alias(1),alias(2),alias(3)]);
  const c = await judgeEntries(pack,event,entries,{mode:'agent'});
  assert.equal(c.count,1);
  assert.equal(c.standings[0].rank,1);
  assert.equal(c.standings[0].points,entries[1].receipt.score.points);
});

test('public report omits nonconsenting people entirely and contains only scoreboard fields', async () => {
  const [hidden, visible] = await Promise.all([enter(1,'human',false),enter(2,'team',true,low)]);
  const pub = await judgeEntries(pack,event,[hidden,visible],{visibility:'public'});
  assert.equal(pub.count,1);
  assert.equal(pub.standings[0].rank,1);
  assert.deepEqual(Object.keys(pub.standings[0]).sort(),['alias','mode','points','maxPoints','rank'].sort());
  for (const token of [alias(1), 'Private practice note', visible.receipt.runId,
                       hidden.receipt.recordDigest,'concierge']) assert.ok(!JSON.stringify(pub).includes(token));
  const empty = await judgeEntries(pack,event,[hidden],{visibility:'public'});
  assert.deepEqual(empty.standings,[]);
});

test('rejects conflicting aliases, withdrawal/consent conflicts and run reuse before cohort filtering', async () => {
  const [a,b] = await Promise.all([enter(1,'human',true),enter(1,'agent',true)]);
  await assert.rejects(judgeEntries(pack,event,[a,b],{mode:'agent'}), /conflicting/);
  const revoke = {...a,consent:{judge:true,publish:false}};
  await assert.rejects(judgeEntries(pack,event,[a,revoke],{visibility:'public'}), /conflicting/);
  await assert.rejects(judgeEntries(pack,event,[a,{...a,alias:alias(2)}]), /two aliases/);
});

test('replays the score, rejects another pack edition, rejects out-of-scope envelopes and excessive input', async () => {
  const item = await enter(3);
  const altered = structuredClone(item);
  altered.receipt.score.points += 1;
  await assert.rejects(judgeEntries(pack,event,[altered]));
  await assert.rejects(judgeEntries({...pack,version:'1.0.1'},event,[item]));
  await assert.rejects(judgeEntries(pack,'different',[item]), /another event/);
  await assert.rejects(judgeEntries(pack,event,Array(201).fill(item)), /1–200/);
  await assert.rejects(judgeEntries(pack,event,[item],{mode:'human??'}), /mode/);
});

test('participant and host CLIs produce separately shareable outputs', async () => {
  const dir = await mkdtemp(join(tmpdir(),'starlight-board-test-'));
  try {
    const item = await enter(7,'agent');
    const receiptFile = join(dir,'run.json'), entryFile = join(dir,'entry.json');
    await writeFile(receiptFile,JSON.stringify(item.receipt));
    const run = (...args) => spawnSync(process.execPath,[boardPath,...args],{encoding:'utf8'});
    const generated = run('alias');
    assert.equal(generated.status,0);
    const submitted = run('submit',fileURLToPath(packURL),event,generated.stdout.trim(),receiptFile);
    assert.equal(submitted.status,0,submitted.stderr);
    await writeFile(entryFile,submitted.stdout);
    const base = [fileURLToPath(packURL),event,'--mode','agent',entryFile];
    const judged = run('judge',...base);
    assert.equal(judged.status,0,judged.stderr);
    assert.equal(JSON.parse(judged.stdout).count,1);
    const published = run('publish',...base);
    assert.equal(published.status,0,published.stderr);
    assert.equal(JSON.parse(published.stdout).count,0);
    await writeFile(entryFile,Buffer.alloc(256 * 1024 + 1));
    assert.notEqual(run('judge',...base).status,0);
  } finally { await rm(dir,{recursive:true,force:true}); }
});
