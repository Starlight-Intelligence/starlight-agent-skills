import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fieldRun, SAVE } from '../web/reforged/expedition/traverse.js';
import { ROOM } from '../web/reforged/expedition/scene.js';
import reducer from '../web/expedition.js';
import nexus from '../web/nexus.js';

function storage(initial = {}) {
  const m = new Map(Object.entries(initial));
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, String(v)),
    key: (i) => [...m.keys()][i],
    get length() {
      return m.size;
    },
  };
}
function navigate(run, point) {
  for (let i = 0; i < 120; i++) {
    const { x, y } = run.model().hero;
    if (Math.hypot(point.x - x, point.y - y) < 4) return;
    run.tick(0.05, point.x - x, point.y - y);
  }
  throw new Error('Target unreachable by this leg');
}
function cool(run) {
  for (let i = 0; i < 8; i++) run.tick(0.05, 0, 0);
}
function clear(run, stage) {
  for (let i = 0; run.status().stage === stage && i < 25; i++) {
    const { open, record } = run.status();
    run.act(
      open
        ? record.tool === 'pulseTool' && record.charge > 0
          ? 'cast'
          : 'strike'
        : 'brace',
    );
    cool(run);
  }
  assert.notEqual(run.status().stage, stage);
}
for (const kit of ['fork', 'cuff']) {
  test('cross, reload and verify a single local award with ' + kit, () => {
    const store = storage({ 'nexus.bellwater.loadout.v1': kit });
    const passport = nexus.open({ storage: store, expedition: reducer });
    let run = fieldRun(store, reducer, passport);
    run.act('interact');
    assert.equal(run.status().stage, 'approach');
    navigate(run, ROOM.grazer);
    run.act('interact');
    clear(run, 'first');
    assert.equal(run.status().stage, 'bench');
    run.act('interact');
    assert.equal(run.status().collected, true);
    navigate(run, ROOM.bench);
    run.act(kit);
    assert.equal(run.status().record.core, 0);
    run = fieldRun(store, reducer, passport);
    assert.equal(
      run.status().record.tool,
      kit === 'fork' ? 'pulseTool' : 'guardTool',
    );
    const previousEdition = JSON.parse(store.getItem(SAVE));
    previousEdition.v = 1;
    delete previousEdition.wildlifeCleared;
    const previousRun = fieldRun(
      storage({ [SAVE]: JSON.stringify(previousEdition) }),
      reducer,
    );
    assert.equal(previousRun.status().stage, 'last');
    assert.equal(previousRun.status().record.tool, run.status().record.tool);
    assert.equal(run.status().stage, 'heron');
    navigate(run, ROOM.heron);
    run.act('strike');
    assert.equal(run.status().stage, 'heron');
    for (let i = 0; i < 38; i++) run.tick(0.05, 0, 0);
    run.act('brace');
    assert.equal(run.status().stage, 'skate');
    run = fieldRun(store, reducer, passport);
    assert.equal(run.status().stage, 'skate');
    navigate(run, { x: ROOM.skate.x + 20, y: ROOM.skate.y });
    run.act('strike');
    assert.equal(run.status().stage, 'skate');
    navigate(run, { x: ROOM.skate.x - 20, y: ROOM.skate.y });
    run.act('strike');
    assert.equal(run.status().stage, 'last');
    navigate(run, ROOM.bellmantle);
    clear(run, 'last');
    navigate(run, ROOM.exit);
    run.act('interact');
    assert.equal(run.status().stage, 'complete');
    const awards = passport.view().achievements;
    assert.equal(awards.length, 1);
    assert.equal(awards[0].evidence, 'local-replay');
    assert.deepEqual(awards[0].trace, JSON.parse(store.getItem(SAVE)).trace);
    fieldRun(store, reducer, passport);
    assert.equal(passport.view().achievements.length, 1);
    assert.deepEqual(
      JSON.parse(
        store.getItem('nexus.bellwater.recipe.v1.' + run.status().record.tool),
      ),
      awards[0].trace,
    );
    run.act('retry');
    assert.equal(run.status().stage, 'landing');
    assert.equal(passport.view().achievements[0].xp, 40);
  });
}
test('water is solid, attacks have range and failed runs can be retried', () => {
  const store = storage(),
    run = fieldRun(store, reducer);
  for (let i = 0; i < 40; i++) run.tick(0.05, 0, -1);
  assert.ok(run.model().hero.y >= 245);
  navigate(run, ROOM.grazer);
  run.act('interact');
  navigate(run, ROOM.bench);
  const before = JSON.stringify(run.status().record);
  run.act('strike');
  assert.equal(JSON.stringify(run.status().record), before);
  navigate(run, ROOM.grazer);
  for (let i = 0; i < 430; i++) run.tick(0.05, 0, 0);
  assert.equal(run.status().stage, 'lost');
  run.act('retry');
  assert.equal(run.status().stage, 'landing');
  assert.equal(run.model().hero.x, ROOM.spawn.x);
});
