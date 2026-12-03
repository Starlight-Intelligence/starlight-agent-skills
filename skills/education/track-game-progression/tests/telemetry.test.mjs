import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { MAX_LOG_BYTES, MAX_LOG_LINES, parseSkyrimTelemetry, parseSkyrimTelemetryBytes, telemetryObservations } from '../references/web/skyrim/telemetry.mjs';

const row = (id, value) => 'STARLIGHT_SKILL_V1|' + id + '|' + value;

test('selects the last observed level per skill and emits sorted journal rows', () => {
  const log = [
    '\uFEFF[12/03/2026 - 09:15:00PM] ' + row('smithing', 100),
    row('archery', '21.000000'),
    '[12/03/2026 - 21:16:00] ' + row('smithing', 15),
  ].join('\r\n');
  const result = parseSkyrimTelemetryBytes(new TextEncoder().encode(log));
  assert.deepEqual(result, {
    format: 'starlight.skyrim.skill-log.v1', trust: 'player-supplied', observationCount: 3,
    skills: [{ id: 'archery', label: 'Archery', level: 21 }, { id: 'smithing', label: 'Smithing', level: 15 }],
  });
  assert.deepEqual(telemetryObservations(log), [
    { source: 'skyrim', kind: 'skill-level', sourceKey: 'skyrim:skill-level:archery:21', title: 'Archery', value: 21 },
    { source: 'skyrim', kind: 'skill-level', sourceKey: 'skyrim:skill-level:smithing:15', title: 'Smithing', value: 15 },
  ]);
});

test('drops unrelated lines, names, injected text, unknown marker versions and invalid levels', () => {
  const privateText = 'private player identity';
  const bad = [
    'ERROR: ' + privateText, privateText + ' ' + row('smithing', 90),
    row('private-player', 10), row('smithing', '38|' + privateText), row('smithing', -5),
    row('smithing', 101), row('smithing', 0), row('smithing', 35.5), row('constructor', 20),
    'STARLIGHT_SKILL_V2|smithing|50', row('smithing', '1e2'), row('smithing', '1'.repeat(160)),
  ];
  assert.throws(() => parseSkyrimTelemetry(bad.join('\n')), /No supported/);
  const filtered = parseSkyrimTelemetry([...bad, row('speech', 1)].join('\n'));
  assert.deepEqual(filtered.skills, [{ id: 'speech', label: 'Speech', level: 1 }]);
  assert.equal(filtered.observationCount, 1);
  assert.equal(JSON.stringify(filtered).includes(privateText), false);
});

test('bounds bytes and line counts, rejects malformed UTF-8', () => {
  assert.throws(() => parseSkyrimTelemetry('x'.repeat(MAX_LOG_BYTES + 1)), /1 MiB/);
  assert.throws(() => parseSkyrimTelemetry('🦉'.repeat(MAX_LOG_BYTES / 4 + 1)), /1 MiB/);
  assert.throws(() => parseSkyrimTelemetry('\n'.repeat(MAX_LOG_LINES) + row('alchemy', 10)), /20,000 lines/);
  assert.throws(() => parseSkyrimTelemetryBytes(new Uint8Array(MAX_LOG_BYTES + 1)), /1 MiB/);
  assert.throws(() => parseSkyrimTelemetryBytes(new Uint8Array([255])), /UTF-8/);
});

test('the source emitter IDs round trip through the parser, including the two renamed actor values', async () => {
  const psc = await readFile(new URL('../references/web/skyrim/StarlightSkillSnapshot.psc', import.meta.url), 'utf8');
  const pairs = [...psc.matchAll(/WriteSkill\(playerActor, "([A-Za-z]+)", "([a-z]+)"\)/g)];
  assert.equal(pairs.length, 18);
  assert(pairs.some(([, actor, id]) => actor === 'Marksman' && id === 'archery'));
  assert(pairs.some(([, actor, id]) => actor === 'Speechcraft' && id === 'speech'));
  const parsed = parseSkyrimTelemetry(pairs.map(([, , id]) => row(id, 50)).join('\n'));
  assert.equal(parsed.skills.length, 18);
});
