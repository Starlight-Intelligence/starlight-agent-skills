const { test } = require("node:test");
const assert = require("node:assert/strict");
const { replay, id } = require("../web/expedition.js");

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
