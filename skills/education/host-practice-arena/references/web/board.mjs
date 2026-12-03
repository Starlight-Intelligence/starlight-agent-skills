// Offline community competition judge. See HOSTING.md for participant and host usage.
import { randomBytes } from 'node:crypto';
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validatePack, verifyReceipt } from './engine.mjs';

const SUBMISSION = 'starlight.arena.submission.v1';
const MODES = ['human', 'agent', 'team'];
const MAX_ENTRIES = 200;
const MAX_BYTES = 256 * 1024;
const DEFINITIONS = {
  private: 'starlight.arena.judgment.v1',
  public: 'starlight.arena.standings.v1',
};

function exactKeys(value, keys) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

function checkEvent(event) {
  if (typeof event !== 'string' || !/^[a-z][a-z0-9-]{0,47}$/.test(event)) {
    throw new Error('Use a public event slug of 1–48 lowercase letters, digits and hyphens.');
  }
}

function checkAlias(alias) {
  if (typeof alias !== 'string' || !/^pilot-[0-9a-f]{12}$/.test(alias)) {
    throw new Error('Generate a fresh event alias with the alias command.');
  }
}

export function newAlias() {
  return 'pilot-' + randomBytes(6).toString('hex');
}

export async function makeSubmission(pack, event, alias, receipt, publish = false) {
  checkEvent(event);
  checkAlias(alias);
  if (typeof publish !== 'boolean') throw new Error('Publication consent must be a boolean.');
  const checked = await verifyReceipt(pack, receipt);
  return {schema: SUBMISSION, event, alias, consent: {judge: true, publish}, receipt: checked};
}

function checkSubmission(item, event) {
  if (!exactKeys(item, ['schema', 'event', 'alias', 'consent', 'receipt']) || item.schema !== SUBMISSION) {
    throw new Error('Expected an arena submission envelope.');
  }
  if (item.event !== event) throw new Error('Submission belongs to another event.');
  checkAlias(item.alias);
  if (!exactKeys(item.consent, ['judge', 'publish']) || item.consent.judge !== true
      || typeof item.consent.publish !== 'boolean') {
    throw new Error('Explicit consent to judge and a yes/no publication choice are required.');
  }
}

// A run and event alias may appear together multiple times (e.g. two hosts exchange the
// same envelope). Conflicting copies must be resolved by their issuer before adjudication.
export async function judgeEntries(pack, event, entries, {visibility = 'private', mode = 'all'} = {}) {
  validatePack(pack);
  checkEvent(event);
  if (!Object.hasOwn(DEFINITIONS, visibility)) throw new Error('Unknown report visibility.');
  if (mode !== 'all' && !MODES.includes(mode)) throw new Error('Unknown participation mode.');
  if (!Array.isArray(entries) || !entries.length || entries.length > MAX_ENTRIES) {
    throw new Error('Supply 1–200 explicitly shared submissions.');
  }
  const byAlias = new Map();
  const byRun = new Map();
  let packDigest;
  for (const entry of entries) {
    checkSubmission(entry, event);
    const receipt = await verifyReceipt(pack, entry.receipt);
    const prior = byAlias.get(entry.alias);
    if (prior && (prior.digest !== receipt.recordDigest || prior.publish !== entry.consent.publish)) {
      throw new Error('An alias has conflicting runs or consent. Resolve it before judging.');
    }
    if (byRun.has(receipt.runId) && byRun.get(receipt.runId) !== entry.alias) {
      throw new Error('A run ID appears under two aliases. Resolve it before judging.');
    }
    packDigest = receipt.packDigest;
    byAlias.set(entry.alias, {
      alias: entry.alias, publish: entry.consent.publish, mode: receipt.mode, points: receipt.score.points,
      digest: receipt.recordDigest, maxPoints: receipt.score.maxPoints,
    });
    byRun.set(receipt.runId, entry.alias);
  }
  // Rank only the requested cohort and audience. Private participation cannot alter a
  // public entrant's position or leak through rank gaps, counts or hidden excerpts.
  const eligible = [...byAlias.values()].filter(row => (mode === 'all' || row.mode === mode)
    && (visibility === 'private' || row.publish));
  eligible.sort((a, b) => b.points - a.points || (a.alias < b.alias ? -1 : a.alias > b.alias ? 1 : 0));
  let rank = 0;
  const standings = eligible.map((row, index) => {
    if (index === 0 || row.points !== eligible[index - 1].points) rank = index + 1;
    return {rank, alias: row.alias, mode: row.mode, points: row.points, maxPoints: row.maxPoints};
  });
  return {
    schema: DEFINITIONS[visibility], event, packDigest, mode, visibility,
    scoring: 'replayed-simulation', tiePolicy: 'equal points share a rank; next rank skips tied places',
    count: standings.length, standings,
  };
}

export async function readTextFile(path) {
  // Avoid waiting on named pipes. A handle-based size/read check bounds each JSON input.
  const handle = await open(path, constants.O_RDONLY | constants.O_NONBLOCK);
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size > MAX_BYTES) throw new Error('Inputs must be regular JSON files up to 256 KiB.');
    const buffer = Buffer.alloc(MAX_BYTES + 1);
    let bytes = 0;
    while (bytes <= MAX_BYTES) {
      const chunk = await handle.read(buffer, bytes, buffer.length - bytes, null);
      if (!chunk.bytesRead) break;
      bytes += chunk.bytesRead;
    }
    if (bytes > MAX_BYTES) throw new Error('Input exceeds 256 KiB.');
    return buffer.toString('utf8', 0, bytes);
  } finally {
    await handle.close();
  }
}

export async function readJson(path) {
  return JSON.parse(await readTextFile(path));
}

const HELP = `Usage (Node.js 22+)
  node board.mjs alias
  node board.mjs submit PACK.json EVENT ALIAS RECEIPT.json [--publish-alias]
  node board.mjs judge PACK.json EVENT [--mode human|agent|team] ENTRY.json ...
  node board.mjs publish PACK.json EVENT [--mode human|agent|team] ENTRY.json ...

submit authorizes local judging. --publish-alias also permits an event-scoped scoreboard entry.
judge prints private standings. publish prints a shareable scoreboard of opted-in aliases.
All output is stdout. The CLI performs no network calls.`;

async function main([command, ...args]) {
  if (command === '--help' || command === '-h') { console.log(HELP); return; }
  if (command === 'alias' && !args.length) { console.log(newAlias()); return; }
  let output;
  if (command === 'submit' && (args.length === 4 || (args.length === 5 && args[4] === '--publish-alias'))) {
    const [pack, event, alias, receipt] = args;
    output = await makeSubmission(await readJson(pack), event, alias, await readJson(receipt), args.length === 5);
  } else if ((command === 'judge' || command === 'publish') && args.length >= 3) {
    const [file, event, ...paths] = args;
    const mode = paths[0] === '--mode' ? paths.splice(0, 2)[1] : 'all';
    if (!paths.length || paths.length > MAX_ENTRIES || paths.some(path => path.startsWith('--'))) {
      throw new Error('Supply 1–200 submission paths after the optional mode filter.');
    }
    const pack = await readJson(file);
    const entries = [];
    for (const path of paths) entries.push(await readJson(path));
    output = await judgeEntries(pack, event, entries, {mode, visibility: command === 'publish' ? 'public' : 'private'});
  } else {
    throw new Error(HELP);
  }
  console.log(JSON.stringify(output, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
}
