const { test } = require("node:test");
const assert = require("node:assert/strict");
const { replay, id, status } = require("../web/expedition.js");

const toBench = ["enter", "observe", "push", "push", "brace", "push"];
const withCuff = [...toBench, "guardTool", "push", "brace", "brace", "push", "cross"];
const withFork = [...toBench, "pulseTool", "ring", "brace", "brace", "ring", "cross"];
const retreat = ["enter", "gather", "push", "brace", "brace", "push", "brace", "brace", "push"];

test("the same versioned expedition can cross using either forged tool", () => {
  assert.equal(id, "arcanea.bellwater.sluice.v1");
  for (const moves of [withCuff, withFork]) {
    const s = replay(moves);
    assert.equal(s.stage, "complete");
    assert.equal(s.hold, 0);
    assert.equal(s.core, 0);
    assert.equal(s.crystals, 0);
    assert.equal(s.reads, 8);
  }
});

test("a saved trace reproduces the state at the tuning bench", () => {
  const s = replay(JSON.parse(JSON.stringify(toBench)));
  assert.equal(s.stage, "bench");
  assert.deepEqual([s.core, s.crystals, s.breath], [1, 1, 6]);
  s.stage = "complete";
  assert.equal(replay(toBench).stage, "bench");
});

test("failed sorties stay lost until a new journal begins", () => {
  assert.equal(replay(retreat).stage, "lost");
  assert.equal(replay(retreat).breath, 0);
  assert.throws(() => replay([...retreat, "enter"]));
  assert.equal(replay([]).stage, "landing");
});

test("an illegal, oversized, or trailing action cannot claim a crossing", () => {
  for (const invalid of [
    ["cross"], ["enter", "guardTool"], [...withCuff, "cross"],
    ["enter", {stage:"complete"}], null, {actions:withCuff}, Array(241).fill("brace")
  ]) assert.throws(() => replay(invalid));
  assert.equal(replay(withFork.slice(0, -1)).stage, "seam");
});

test("discovery reads the actor's existing verified trace without opening or writing a journal", () => {
  const actorId = "human:guest";
  const key = "starlight.nexus.v1:" + actorId + ":" + id;
  let raw = null;
  const storage = {getItem: k => k === key ? raw : null};
  function observe() { return status({passport: {actorId}, storage}); }
  assert.equal(observe().status, "fresh");
  for (const [actions, expected] of [[toBench,"in-progress"],[withFork,"complete"],[retreat,"failed"]]) {
    raw = JSON.stringify({id, actions});
    assert.equal(observe().status,expected);
    assert.equal(observe().actionCount,actions.length);
  }
  raw = JSON.stringify({id,actions:["cross"]});
  assert.deepEqual(observe(), {stage:"landing",actionCount:0,status:"fresh",label:"Bellwater Sluice"});
});
