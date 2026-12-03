import test from 'node:test';
import assert from 'node:assert/strict';
import {SignalWatch, RESPONSE_MS, TRIAL_COUNT} from '../references/web/drill/drill.mjs';

const id = 'b0885920-51f0-4509-a2d9-4e60bc257234';
const unchangedDeck = () => .999;
function run(inputs) {
  const quest = new SignalWatch(unchangedDeck);
  quest.start(0);
  for (const times of inputs) {
    quest.advance(quest.deadline);
    for (const time of times) quest.respond(quest.onset + time);
    quest.advance(quest.deadline);
  }
  return quest.result(id);
}

test('three cues of each type are shuffled; every run starts with a quiet interval', () => {
  const a = new SignalWatch(unchangedDeck), b = new SignalWatch(() => 0);
  a.start(10);
  b.start(10);
  assert.notDeepEqual(a.deck, b.deck);
  for (const quest of [a, b]) {
    assert.equal(quest.phase, 'waiting');
    assert.equal(quest.deck.length, TRIAL_COUNT);
    assert.equal(quest.deck.filter(cue => cue === 'go').length, 3);
    assert.ok(quest.deadline > 10);
    assert.equal(quest.respond(20), false);
    quest.advance(20);
    assert.equal(quest.phase, 'waiting');
  }
});

test('six cues produce exact counts and a numeric even-sample median; extra presses are ignored', () => {
  const metrics = run([[250, 275], [], [550], [250, 350], [], []]);
  assert.deepEqual(metrics, {
    drillId:'signal-watch', version:1, runId:id, hits:2, omissions:1,
    falseStarts:1, correctHolds:2, medianLatencyMs:400
  });
});

test('late, premature and deadline responses are excluded; zero hits have no latency', () => {
  const metrics = run([[-1], [RESPONSE_MS], [RESPONSE_MS + 1], [], [], []]);
  assert.equal(metrics.hits, 0);
  assert.equal(metrics.omissions, 3);
  assert.equal(metrics.correctHolds, 3);
  assert.equal(metrics.medianLatencyMs, null);
});

test('returns median of three uneven unsorted hits and distinguishes all false starts', () => {
  const metrics = run([[600], [70], [200], [50], [0], [150]]);
  assert.equal(metrics.medianLatencyMs, 200);
  assert.equal(metrics.hits, 3);
  assert.equal(metrics.falseStarts, 3);
  assert.equal(metrics.correctHolds, 0);
});

test('cancellation discards an unfinished run; advancing hidden time cannot finish it', () => {
  const quest = new SignalWatch(unchangedDeck);
  assert.equal(quest.phase, 'idle');
  assert.throws(() => quest.result(id));
  quest.start(0);
  quest.advance(quest.deadline);
  quest.respond(quest.onset + 50);
  quest.cancel();
  quest.advance(60_000);
  assert.equal(quest.phase, 'interrupted');
  assert.equal(quest.respond(60_000), false);
  assert.throws(() => quest.result(id));
  quest.start(70_000);
  assert.equal(quest.index, 0);
  assert.equal(quest.phase, 'waiting');
  assert.equal(quest.latencies.length, 0);
});
