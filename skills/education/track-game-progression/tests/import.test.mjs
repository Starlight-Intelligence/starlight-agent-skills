import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const cli = fileURLToPath(new URL('../scripts/import.mjs', import.meta.url));
const fixture = fileURLToPath(new URL('../examples/steam-fixture.json', import.meta.url));
const example = fileURLToPath(new URL('../examples/example-01.md', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], {encoding: 'utf8'});

test('CLI emits the same Steam journal as its worked example and leaves an existing output intact', async t => {
  const temp = await mkdtemp(join(tmpdir(), 'game-practice-'));
  t.after(() => rm(temp, {recursive:true, force:true}));
  const out = join(temp, 'journal.json');
  const result = run('--out', out, 'steam', fixture, '4242');
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(await readFile(out, 'utf8'));
  const expected = JSON.parse((await readFile(example, 'utf8')).match(/```json\n([\s\S]*?)```/)[1]);
  assert.deepEqual(report, expected);
  assert.notEqual(run('--out', out, 'steam', fixture).status, 0);
  assert.deepEqual(JSON.parse(await readFile(out, 'utf8')), expected);
  const merged = run('merge', out, out);
  assert.equal(merged.status, 0, merged.stderr);
  assert.deepEqual(JSON.parse(merged.stdout), expected);
});

test('Papyrus excerpt drops all other lines and parses the last marked base skill level', async t => {
  const temp = await mkdtemp(join(tmpdir(), 'game-log-'));
  t.after(() => rm(temp, {recursive:true, force:true}));
  const log = join(temp, 'selected.txt');
  await writeFile(log, 'Unrelated handle and file path\nSTARLIGHT_SKILL_V1|smithing|42\nSTARLIGHT_SKILL_V1|smithing|18\n');
  const result=run('skyrim-log',log);
  assert.equal(result.status, 0, result.stderr);
  const journal=JSON.parse(result.stdout);
  assert.equal(journal.observations.length, 1);
  assert.equal(journal.observations[0].value, 18);
  assert.equal(journal.reviews.length, 0);
  assert.doesNotMatch(result.stdout, /Unrelated/);
});

test('invalid journal cannot reveal input contents or produce an output', async t => {
  const temp = await mkdtemp(join(tmpdir(), 'bad-passport-'));
  t.after(() => rm(temp, {recursive:true, force:true}));
  const input=join(temp, 'bad.json'), out=join(temp,'out.json');
  await writeFile(input, 'personal-identifier-invalid');
  const result=run('--out',out,'merge',input);
  assert.notEqual(result.status, 0);
  assert.doesNotMatch(result.stderr, /personal-identifier/);
  await assert.rejects(readFile(out), {code:'ENOENT'});
});
