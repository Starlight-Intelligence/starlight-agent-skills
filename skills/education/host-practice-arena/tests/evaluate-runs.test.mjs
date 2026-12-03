import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { quoteAnswer, compile, grade } from '../scripts/evaluate-runs.mjs';

const dir = new URL('../examples/quote-bench/', import.meta.url);
const plan = JSON.parse(await readFile(new URL('plan.json', dir)));
const fixture = JSON.parse(await readFile(new URL('cases.json', dir)));
const [workshop, store, transcript, uploads] = fixture.cases;
test('approval, exact cash, rounding and over-budget outcomes', () => {
  assert.equal(quoteAnswer(workshop).decision, 'hold');
  assert.equal(quoteAnswer(store).decision, 'ready');
  assert.equal(quoteAnswer(transcript).pilotResultCents, -584);
  assert.equal(quoteAnswer(uploads).pilotResultCents, 39500);
  assert.equal(quoteAnswer(uploads).decision, 'revise');
});
test('unmatched cases and overflow are rejected', () => {
  const wrong = structuredClone(fixture);
  wrong.assignments.j44 = 'uploads';
  assert.throws(() => compile(plan, wrong), /unmatched/);
  assert.throws(() => quoteAnswer({...workshop, orders:1e7, minutesPerOrder:1e7, hourlyCents:1e7}), /arithmetic range/);
});
test('grade correct, malformed and missing submissions and verify frozen case file', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'starlight-quote-'));
  try {
    const subs = join(temp,'submissions'); await mkdir(subs);
    const p = join(temp,'plan.json'), c = join(temp,'cases.json');
    await writeFile(p, await readFile(new URL('plan.json',dir)));
    await writeFile(c, await readFile(new URL('cases.json',dir)));
    const output = JSON.stringify({attempt:'j44',caseId:'workshop',...quoteAnswer(workshop)});
    await writeFile(join(subs,'j44.json'),output);
    await writeFile(join(subs,'k17.json'),'{broken');
    const scores=await grade(p,c,subs);
    assert.deepEqual(Object.keys(scores.grades).sort(), ['j44','k17']);
    assert.equal(scores.grades.j44.pass,true);
    assert.equal(scores.grades.j44.evidence_sha256,createHash('sha256').update(output).digest('hex'));
    assert.equal(scores.grades.k17.pass,false);
    await writeFile(join(subs,'b62.json'),'{broken');
    await assert.rejects(grade(p,c,subs), /reused/);
    await writeFile(c,JSON.stringify(fixture));
    await assert.rejects(grade(p,c,subs), /Frozen case/);
  } finally { await rm(temp,{recursive:true,force:true}); }
});
