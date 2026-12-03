#!/usr/bin/env node
/** Grade blinded local service-quote work samples for evaluate-practice-evidence. */
import { createHash } from 'node:crypto';
import { lstat, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const idPattern = /^[a-z][a-z0-9-]{0,47}$/;
const releaseDecisions = ['ready', 'hold', 'revise'];
const outputKeys = ['attempt', 'caseId', 'decision', 'unitCostCents', 'contributionCents', 'cashRequiredCents', 'pilotResultCents'];
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

function requireValue(ok, message) { if (!ok) throw new Error(message); }
function object(value) { return value !== null && typeof value === 'object' && !Array.isArray(value); }
function hasFields(value, keys) {
  return object(value) && Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value, k));
}
async function readBounded(file) {
  const meta = await lstat(file);
  requireValue(meta.isFile() && meta.size <= 128 * 1024, 'Input must be a regular file of at most 128 KiB.');
  const data = await readFile(file);
  requireValue(data.byteLength <= 128 * 1024, 'Input grew beyond 128 KiB.');
  return data;
}
function decode(bytes) { return JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes)); }

export function quoteAnswer(c) {
  requireValue(hasFields(c, ['id','title','orders','priceCents','minutesPerOrder','hourlyCents','otherCostPerOrderCents','setupCents','cashCeilingCents','releaseApproved']), 'Unexpected case fields.');
  requireValue(typeof c.id === 'string' && idPattern.test(c.id) && typeof c.title === 'string' && c.title.length <= 120 && c.title.trim(), 'Invalid case label.');
  for (const field of ['orders','priceCents','minutesPerOrder','hourlyCents','otherCostPerOrderCents','setupCents','cashCeilingCents']) {
    requireValue(Number.isSafeInteger(c[field]) && c[field] >= 0 && c[field] <= 1e7, 'Invalid case integer: ' + field);
  }
  requireValue(c.orders > 0 && typeof c.releaseApproved === 'boolean', 'Invalid quantity or approval field.');
  const unitCostCents = Math.floor((c.minutesPerOrder * c.hourlyCents + 30) / 60) + c.otherCostPerOrderCents;
  const contributionCents = c.priceCents - unitCostCents;
  const cashRequiredCents = c.setupCents + c.orders * unitCostCents;
  const pilotResultCents = c.orders * contributionCents - c.setupCents;
  requireValue([cashRequiredCents,pilotResultCents].every(Number.isSafeInteger), 'Case exceeds the safe arithmetic range.');
  let decision = 'revise';
  if (pilotResultCents > 0 && cashRequiredCents <= c.cashCeilingCents) decision = c.releaseApproved ? 'ready' : 'hold';
  return {decision, unitCostCents, contributionCents, cashRequiredCents, pilotResultCents};
}

export function compile(plan, fixture) {
  requireValue(hasFields(plan, ['criterion','scenarios']) && typeof plan.criterion === 'string' && plan.criterion.trim() && object(plan.scenarios), 'Invalid study plan.');
  requireValue(hasFields(fixture,['schema','currency','cases','assignments']) && fixture.schema === 'starlight.quote-bench.v1' && fixture.currency === 'EUR' && Array.isArray(fixture.cases) && fixture.cases.length > 0 && fixture.cases.length <= 500 && object(fixture.assignments), 'Invalid study cases.');
  const cases = new Map();
  for (const c of fixture.cases) {
    const key = quoteAnswer(c);
    requireValue(!cases.has(c.id), 'Duplicate case.'); cases.set(c.id,key);
  }
  const planned = new Map();
  const groups = Object.values(plan.scenarios);
  requireValue(groups.length > 0 && groups.length <= 250, 'Invalid scenario count.');
  for (const pairs of groups) {
    requireValue(Array.isArray(pairs) && pairs.length >= 2 && pairs.length <= 100 && pairs.length === groups[0].length, 'Invalid or unmatched pair counts.');
    for (const pair of pairs) {
      requireValue(Array.isArray(pair) && pair.length === 2, 'Each pair needs two attempts.');
      const matchedCase = fixture.assignments[pair[0]];
      for (const id of pair) {
        requireValue(typeof id === 'string' && idPattern.test(id) && Object.hasOwn(fixture.assignments,id) && !planned.has(id) && cases.has(matchedCase) && fixture.assignments[id] === matchedCase, 'Invalid, duplicate or unmatched attempt.');
        planned.set(id,{caseId:matchedCase, expected:cases.get(matchedCase)});
      }
    }
  }
  requireValue(planned.size === Object.keys(fixture.assignments).length, 'Assignment outside plan.');
  return planned;
}

export async function grade(planFile, casesFile, submissions) {
  const [planBytes,caseBytes] = await Promise.all([readBounded(planFile), readBounded(casesFile)]);
  const spec = decode(planBytes);
  requireValue(typeof spec?.criterion === 'string' && spec.criterion.endsWith('cases-sha256=' + sha256(caseBytes)), 'Frozen case file differs from the plan.');
  const plan = compile(spec, decode(caseBytes));
  const grades = Object.create(null), seen = new Set();
  for (const [attempt, {caseId,expected}] of plan) {
    let evidence;
    try { evidence = await readBounded(join(submissions, attempt + '.json')); }
    catch (err) { if (err.code === 'ENOENT') continue; throw err; }
    const digest = sha256(evidence);
    requireValue(!seen.has(digest),'A submission file was reused across attempts.'); seen.add(digest);
    let output;
    try { output = decode(evidence); } catch { output = null; }
    const pass = hasFields(output,outputKeys) && output.attempt === attempt && output.caseId === caseId &&
      releaseDecisions.includes(output.decision) && Object.entries(expected).every(([k,v])=>output[k] === v);
    grades[attempt] = {pass, evidence_sha256:digest};
  }
  return {plan_sha256:sha256(planBytes), grades};
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const args = process.argv.slice(2);
    requireValue(args.length === 3, 'Usage: node scripts/evaluate-runs.mjs PLAN.json CASES.json SUBMISSIONS_DIRECTORY');
    const inputDir = await lstat(args[2]);
    requireValue(inputDir.isDirectory(), 'Submissions must be a local directory.');
    process.stdout.write(JSON.stringify(await grade(...args), null, 2) + '\n');
  } catch (err) { console.error(err.message); process.exitCode = 1; }
}
