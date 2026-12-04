/* Spatial adapter for the canonical Bellwater reducer. Every entry in trace originates in a player action. */
import { ROOM } from './scene.js';

export const SAVE = 'nexus.bellwater.field-run.v1';
const kitKey = 'nexus.bellwater.loadout.v1';
const near = (p, q, r) => Math.hypot(p.x - q.x, p.y - q.y) <= r;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const openBeat = (s) =>
  (s.stage === 'last' ? [true, false, false, true] : [false, true, true])[
    s.turn % (s.stage === 'last' ? 4 : 3)
  ];
const blocked = (x, y) =>
  x < 8 ||
  x > ROOM.width - 8 ||
  y < 20 ||
  y > ROOM.height - 10 ||
  ROOM.pools.some(
    (p) => x > p.x - 4 && x < p.x + p.w + 4 && y > p.y - 4 && y < p.y + p.h + 4,
  );

export function fieldRun(persist, engine, passport) {
  let kit = 'fork',
    trace = [],
    h = { ...ROOM.spawn, facing: 'right', moving: false };
  let clock = 0,
    feedback = 'Follow the silt trails northeast to the grazer.',
    pulse = null,
    dirty = false,
    sleep = 0;
  let record = engine.replay(trace),
    durability = 3,
    cooldown = 0,
    collected = false,
    finished = false;
  let storageError = '',
    paused = false,
    revision = 0,
    landmark = '';
  const apply = (action) => {
    const next = engine.replay([...trace, action]);
    trace.push(action);
    record = next;
    dirty = true;
    revision++;
  };
  const say = (t) => {
    feedback = t;
    revision++;
  };
  function save() {
    if (!dirty) return;
    try {
      persist.setItem(
        SAVE,
        JSON.stringify({
          v: 1,
          trace,
          hero: { x: h.x, y: h.y },
          kit,
          collected,
          durability,
        }),
      );
      dirty = false;
      storageError = '';
    } catch {
      storageError =
        'Device storage is unavailable. Keep this tab open to finish.';
    }
  }
  function award() {
    if (!finished && record.stage === 'complete' && passport) {
      try {
        passport.acceptExpedition(trace);
        finished = true;
        if (record.tool) {
          try {
            persist.setItem(
              'nexus.bellwater.recipe.v1.' + record.tool,
              JSON.stringify(trace),
            );
          } catch {
            storageError =
              'The crossing was recorded. The separate recipe entry could not be saved.';
          }
        }
      } catch {
        say(
          'Crossing complete. Reopen the field passport to retry the local receipt.',
        );
      }
    }
  }
  function boot() {
    try {
      kit = persist.getItem(kitKey) === 'cuff' ? 'cuff' : 'fork';
      const cached = JSON.parse(persist.getItem(SAVE) || 'null');
      if (cached?.v === 1 && Array.isArray(cached.trace)) {
        const verified = engine.replay(cached.trace);
        const { x, y } = cached.hero || {};
        if (Number.isFinite(x) && Number.isFinite(y) && !blocked(x, y)) {
          h.x = x;
          h.y = y;
        }
        trace = cached.trace.slice();
        record = verified;
        durability = Number.isInteger(cached.durability)
          ? clamp(cached.durability, 0, 3)
          : 3;
        collected = Boolean(
          cached.collected &&
          ['bench', 'last', 'seam', 'complete'].includes(record.stage),
        );
        if (cached.kit === 'fork' || cached.kit === 'cuff') kit = cached.kit;
        if (record.log) feedback = record.log;
        if (record.stage === 'complete') award();
      }
    } catch {
      feedback =
        'A fresh field run is ready. The previous save could not be read.';
    }
  }
  boot();
  const phase = () =>
    durability === 0 || record.stage === 'lost' ? 'lost' : record.stage;
  const combat = () => ['first', 'last'].includes(phase());
  const foe = () => (record.stage === 'last' ? ROOM.bellmantle : ROOM.grazer);
  const reach = () => (kit === 'fork' ? 58 : 39);
  const wakeRadius = () => (kit === 'cuff' ? 27 : 34);
  function start() {
    if (record.stage === 'landing') apply('enter');
  }
  function reset() {
    trace = [];
    record = engine.replay(trace);
    h = { ...ROOM.spawn, facing: 'right', moving: false };
    try {
      kit = persist.getItem(kitKey) === 'cuff' ? 'cuff' : 'fork';
    } catch {}
    durability = 3;
    clock = 0;
    cooldown = 0;
    pulse = null;
    landmark = '';
    collected = finished = false;
    dirty = true;
    save();
    say('Back at the north lock. Follow the silt trails.');
  }
  function move(dx, dy, dt) {
    if (paused || ['complete', 'lost'].includes(phase())) return;
    const mag = Math.hypot(dx, dy);
    h.moving = mag > 0;
    if (!mag) return;
    start();
    const vx = (dx / mag) * dt * 88,
      vy = (dy / mag) * dt * 88;
    if (!blocked(h.x + vx, h.y)) h.x += vx;
    if (!blocked(h.x, h.y + vy)) h.y += vy;
    if (dx) h.facing = dx < 0 ? 'left' : 'right';
    dirty = true;
    if (
      record.stage === 'approach' &&
      landmark !== 'silt' &&
      near(h, ROOM.grazer, 60)
    ) {
      landmark = 'silt';
      say(
        'Two clean arcs cut through the silt. The grazer is feeding. Read its shell, or collect Saltlight.',
      );
    }
    if (
      record.stage === 'bench' &&
      collected &&
      landmark !== 'bench' &&
      near(h, ROOM.bench, 36)
    ) {
      landmark = 'bench';
      say(
        'The keeper has left a brass fitting on the bench. Bind the shed core into a fork or cuff.',
      );
    }
  }
  function tick(dt, dx, dy) {
    if (paused) return;
    dt = Math.min(0.05, Math.max(0, dt));
    move(dx, dy, dt);
    cooldown = Math.max(0, cooldown - dt);
    if (pulse) {
      pulse.age += dt;
      if (pulse.age > 0.34) pulse = null;
    }
    if (combat()) {
      const before = clock;
      clock = (clock + dt) % 3.6;
      if (before < 2.7 && clock >= 2.7 && near(h, foe(), wakeRadius())) {
        durability--;
        pulse = { type: 'hit', x: h.x, y: h.y, age: 0 };
        dirty = true;
        say(
          durability
            ? 'The wake catches you. Back out of its ring before it breaks.'
            : 'Your line pulls you out. Return to the lock to recover.',
        );
        save();
      }
    }
    sleep += dt;
    if (sleep > 0.6) {
      save();
      sleep = 0;
    }
  }
  function act(action) {
    if (paused) return;
    if (action === 'receipt' && phase() === 'complete') {
      award();
      return;
    }
    if (action === 'retry' && ['complete', 'lost'].includes(phase())) {
      reset();
      return;
    }
    if (['lost', 'complete'].includes(phase())) return;
    start();
    const s = record.stage;
    if (s === 'approach') {
      if (!['interact', 'brace', 'gather', 'observe'].includes(action)) return;
      if (!near(h, ROOM.grazer, 62)) {
        say('Reach the silt grazer to read the movement of its plates.');
        return;
      }
      apply(action === 'brace' || action === 'observe' ? 'observe' : 'gather');
      clock = 0;
      say(record.log);
      save();
      return;
    }
    if (combat()) {
      if (trace.length >= 232) {
        durability = 0;
        dirty = true;
        say('The tide has turned. Retreat and begin a new crossing.');
        save();
        return;
      }
      if (!near(h, foe(), reach())) {
        say('The fork cannot reach the shell from here. Move closer.');
        return;
      }
      if (cooldown > 0) return;
      if (!['strike', 'brace', 'cast'].includes(action)) return;
      if (
        action === 'cast' &&
        (record.tool !== 'pulseTool' || record.charge < 1)
      ) {
        say('A crafted tide fork and a mana charge are required.');
        return;
      }
      const input =
        action === 'brace' ? 'brace' : action === 'cast' ? 'ring' : 'push';
      apply(input);
      cooldown = 0.3;
      if (input === 'brace') clock = 0;
      pulse = {
        type: input === 'brace' ? 'brace' : 'pulse',
        x: h.x,
        y: h.y,
        age: 0,
      };
      say(record.log);
      save();
      return;
    }
    if (s === 'bench') {
      if (!collected) {
        if (!['collect', 'interact'].includes(action)) return;
        if (!near(h, ROOM.grazer, 48)) {
          say('The grazer shed a core and Saltlight at its feeding bed.');
          return;
        }
        collected = true;
        dirty = true;
        say('Core and Saltlight collected. The tuning bench is southeast.');
        save();
        return;
      }
      if (!near(h, ROOM.bench, 36)) {
        say('Carry the core to the brass tuning bench.');
        return;
      }
      if (!['fork', 'cuff'].includes(action)) {
        say('Choose a tide fork or sounding cuff at the bench.');
        return;
      }
      apply(action === 'fork' ? 'pulseTool' : 'guardTool');
      clock = 0;
      say(record.log);
      save();
      return;
    }
    if (s === 'seam') {
      if (!['cross', 'interact'].includes(action)) return;
      if (!near(h, ROOM.exit, 30)) {
        say('The channel is clear. Reach the north sluice wheel.');
        return;
      }
      apply('cross');
      save();
      say(record.log);
      award();
    }
  }
  function model() {
    const s = phase();
    const monster = foe();
    const foeType =
      record.stage === 'last' || record.stage === 'seam' || s === 'complete'
        ? 'bellmantle'
        : 'grazer';
    const enemy =
      combat() || ['landing', 'approach'].includes(s)
        ? [
            {
              ...monster,
              type: foeType,
              hp: record.hold || 3,
              wakeRadius: wakeRadius(),
              state:
                clock > 1.8
                  ? 'telegraph'
                  : combat() && openBeat(record)
                    ? 'open'
                    : 'idle',
              progress: clock / 3.6,
            },
          ]
        : [];
    return {
      hero: h,
      enemies: enemy,
      loot: s === 'bench' && !collected ? ROOM.grazer : null,
      gateOpen: ['seam', 'complete'].includes(s),
      effects: pulse
        ? [{ ...pulse, progress: pulse.age / 0.34, radius: reach() }]
        : [],
    };
  }
  function bearing() {
    const stage = phase();
    if (stage === 'complete' || stage === 'lost') return '';
    const target =
      stage === 'last'
        ? ROOM.bellmantle
        : stage === 'seam'
          ? ROOM.exit
          : stage === 'bench' && collected
            ? ROOM.bench
            : ROOM.grazer;
    const radius =
      stage === 'bench'
        ? collected
          ? 36
          : 48
        : stage === 'seam'
          ? 30
          : combat()
            ? reach()
            : 62;
    const dx = target.x - h.x,
      dy = target.y - h.y;
    if (Math.hypot(dx, dy) <= radius) return 'Within reach';
    const compass = [
      'east',
      'southeast',
      'south',
      'southwest',
      'west',
      'northwest',
      'north',
      'northeast',
    ];
    return (
      'Head ' +
      compass[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8]
    );
  }
  return {
    act,
    tick,
    model,
    save,
    pause: (v) => {
      paused = v;
      h.moving = false;
      save();
    },
    status: () => ({
      stage: phase(),
      record,
      kit,
      collected,
      durability,
      feedback,
      storageError,
      revision,
      receiptRecorded: finished,
      clock,
      bearing: bearing(),
      open: combat() && openBeat(record),
      withinReach: near(h, foe(), reach()),
      nearBench: near(h, ROOM.bench, 36),
      paused,
    }),
  };
}
