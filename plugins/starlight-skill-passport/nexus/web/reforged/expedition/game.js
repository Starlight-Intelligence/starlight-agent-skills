import { drawScene, ROOM } from './scene.js';
import { fieldRun } from './traverse.js';

const $ = (id) => document.getElementById(id);
const canvas = $('world'),
  ctx = canvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let passport = null;
try {
  passport = window.Nexus.open();
} catch {
  /* Local game remains available without passport storage. */
}
let store;
try {
  store = window.localStorage;
} catch {
  store = {
    getItem: () => null,
    setItem: () => {
      throw Error('Storage unavailable');
    },
  };
}
const run = fieldRun(store, window.NexusExpedition, passport);
const heldKeys = new Set(),
  heldPointers = new Map();
const motion = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
const movementKeys = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  a: 'left',
  s: 'down',
  d: 'right',
};
const pads = [...document.querySelectorAll('[data-move]')];
const pauseDialog = $('pause-menu'),
  craftDialog = $('craft-menu');
const verbs = {
  strike: 'Strike',
  brace: 'Brace',
  cast: 'Cast pulse',
  gather: 'Gather Saltlight',
  collect: 'Collect core',
  craft: 'Use tuning bench',
  cross: 'Open sluice',
  retry: 'Return to lock',
  passport: 'Open field passport',
  observe: 'Read silt',
  wait: '',
  enter: 'Enter lock',
};
const goals = {
  landing: 'Find the silt grazer.',
  approach: 'Reach the silt grazer.',
  first: 'Loosen the silt grazer’s grip.',
  bench: 'Carry the shed core to the southeast bench.',
  heron: 'Follow the needle heron. Brace when its bill lifts.',
  skate: 'Circle west of the ribbon skate and strike its loose seam.',
  last: 'Release the Bellmantle at the north lock.',
  seam: 'Reach the north sluice wheel.',
  complete: 'Bellwater crossing recorded.',
  lost: 'Recover at the north lock.',
};
let contextAction = 'gather',
  last = 0,
  elapsed = 0,
  lastDisplay = 0;

function setText(node, value) {
  if (node.textContent !== value) node.textContent = value;
}
function activeDialog() {
  return pauseDialog.open || craftDialog.open;
}
function updatePads() {
  const dirs = [...heldPointers.values()]
    .map((p) => p.dir)
    .concat([...heldKeys].map((k) => movementKeys[k]));
  for (const b of pads)
    b.setAttribute('aria-pressed', String(dirs.includes(b.dataset.move)));
}
function clearInput() {
  heldKeys.clear();
  heldPointers.clear();
  updatePads();
}
function directions() {
  const active = new Set([...heldPointers.values()].map((p) => p.dir));
  for (const key of heldKeys) active.add(movementKeys[key]);
  return [
    Number(active.has('right')) - Number(active.has('left')),
    Number(active.has('down')) - Number(active.has('up')),
  ];
}
function context(s) {
  if (s.stage === 'bench') return s.collected ? 'craft' : 'collect';
  if (
    s.stage === 'last' &&
    s.record.tool === 'pulseTool' &&
    s.record.charge > 0
  )
    return 'cast';
  return (
    {
      landing: 'gather',
      approach: 'gather',
      first: 'wait',
      last: 'wait',
      seam: 'cross',
      complete: 'passport',
      lost: 'retry',
    }[s.stage] || 'wait'
  );
}
function update() {
  const s = run.status(),
    r = s.record,
    combat = ['first', 'heron', 'skate', 'last'].includes(s.stage);
  contextAction = context(s);
  setText($('vitality'), s.durability + '/3');
  setText($('mana'), r.charge + '/3');
  setText(
    $('cargo'),
    s.collected && r.core
      ? 'Core + crystal'
      : r.tool === 'pulseTool'
        ? 'Tide fork'
        : r.tool === 'guardTool'
          ? 'Sounding cuff'
          : 'Empty',
  );
  setText(
    $('objective'),
    s.stage === 'bench' && !s.collected
      ? 'Collect the shed core at the feeding bed.'
      : goals[s.stage] || '',
  );
  const signal = $('threat');
  const warning = combat && s.clock > 1.8;
  const cue = s.open ? 'Shell open' : 'Shell closed';
  setText(
    signal,
    s.stage === 'heron'
      ? s.open
        ? 'Bill lifted · brace now'
        : 'Bill low · hold position'
      : s.stage === 'skate'
        ? s.open
          ? 'West seam exposed · strike'
          : 'East shield intact'
        : combat
          ? (warning ? 'Wake rising · ' : '') + cue + ' · grip ' + r.hold
          : s.stage === 'seam' || s.stage === 'complete'
            ? 'Channel open'
            : s.stage === 'lost'
              ? 'Line recovered'
              : 'Still water',
  );
  signal.dataset.tone = warning ? 'surge' : s.open ? 'open' : 'idle';
  const meter = $('wake-meter');
  meter.hidden = !combat;
  if (combat) {
    meter.style.setProperty(
      '--phase',
      (Math.min(1, s.clock / 3.6) * 100).toFixed(1) + '%',
    );
    meter.dataset.tone = warning ? 'surge' : 'idle';
  }
  setText($('status'), s.storageError || s.feedback || '');
  setText(
    $('instrument'),
    [s.bearing, combat ? 'Breath ' + r.breath + '/6' : '']
      .filter(Boolean)
      .join(' · '),
  );
  for (const [id, action] of [
    ['pulse', 'strike'],
    [
      'brace',
      s.stage === 'approach' || s.stage === 'landing' ? 'observe' : 'brace',
    ],
  ]) {
    const b = $(id);
    setText(b.querySelector('span'), verbs[action]);
    b.disabled = !combat && !(id === 'brace' && action === 'observe');
  }
  const ib = $('interact');
  ib.disabled = contextAction === 'wait';
  setText(ib.querySelector('span'), ib.disabled ? '' : verbs[contextAction]);
  ib.hidden = ib.disabled;
  $('after-run').hidden = s.stage !== 'complete';
  $('record-again').hidden = s.receiptRecorded;
  if (s.stage === 'complete' && !s.receiptRecorded)
    setText($('objective'), 'Crossing complete. Receipt pending.');
}
function show(dialog) {
  clearInput();
  run.pause(true);
  if (!dialog.open) dialog.showModal();
}
function resume() {
  if (!activeDialog() && !document.hidden) {
    run.pause(false);
    last = 0;
  }
}
function actionWithCue(action) {
  const old = run.status().record;
  run.act(action);
  const next = run.status().record;
  if (old !== next) {
    const cue = {
      strike: 'push',
      cast: 'ring',
      brace: 'brace',
      fork: 'pulseTool',
      cuff: 'guardTool',
      cross: 'cross',
    }[action];
    if (cue) window.NexusSound?.cue(cue);
  }
}
function perform(action) {
  if (activeDialog() || document.hidden) return;
  const s = run.status();
  if (action === 'passport') {
    location.href = '../';
    return;
  }
  if (action === 'craft' && s.nearBench) {
    show(craftDialog);
    return;
  }
  if (action === 'observe') action = 'brace';
  if (action === 'wait') return;
  actionWithCue(action);
  update();
}
for (const button of pads) {
  const dir = button.dataset.move;
  button.addEventListener('pointerdown', (e) => {
    if (activeDialog() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    heldPointers.set(e.pointerId, { dir, time: performance.now() });
    updatePads();
  });
  button.addEventListener('pointerup', (e) => {
    const p = heldPointers.get(e.pointerId);
    if (p && performance.now() - p.time < 48) run.tick(0.05, ...motion[dir]);
    heldPointers.delete(e.pointerId);
    updatePads();
  });
  for (const event of ['pointercancel', 'lostpointercapture'])
    button.addEventListener(event, (e) => {
      heldPointers.delete(e.pointerId);
      updatePads();
    });
  button.addEventListener('click', (e) => {
    if (e.detail === 0 && !activeDialog()) {
      for (let i = 0; i < 3; i++) run.tick(0.04, ...motion[dir]);
      update();
    }
  });
}
$('pulse').onclick = () => perform('strike');
$('brace').onclick = () => perform('brace');
$('interact').onclick = () => perform(contextAction);
$('play-again').onclick = () => {
  perform('retry');
  canvas.focus();
};
$('record-again').onclick = () => perform('receipt');
$('pause').onclick = () => show(pauseDialog);
const sound = $('sound');
sound.disabled = !window.NexusSound?.supported;
sound.onclick = async () => {
  const enabled = await window.NexusSound.toggle();
  sound.setAttribute('aria-pressed', String(enabled));
  sound.textContent = enabled ? 'Sound on' : 'Sound off';
};
$('cancel-craft').onclick = () => craftDialog.close();
for (const d of [pauseDialog, craftDialog]) d.addEventListener('close', resume);
for (const b of document.querySelectorAll('[data-craft]'))
  b.onclick = () => {
    craftDialog.close();
    run.pause(false);
    actionWithCue(b.dataset.craft);
    update();
  };
function keyOf(e) {
  return e.key.length === 1 ? e.key.toLowerCase() : e.key;
}
window.addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey) return;
  const k = keyOf(e);
  if (activeDialog()) return;
  if (k in movementKeys) {
    e.preventDefault();
    heldKeys.add(k);
    updatePads();
    return;
  }
  if (k === 'p' || k === 'Escape') {
    e.preventDefault();
    if (!e.repeat) show(pauseDialog);
    return;
  }
  const action = { j: 'strike', k: 'brace', e: contextAction }[k];
  if (action) {
    e.preventDefault();
    if (!e.repeat) perform(action);
  }
});
window.addEventListener('keyup', (e) => {
  heldKeys.delete(keyOf(e));
  updatePads();
});
window.addEventListener('blur', () => {
  clearInput();
  run.save();
  if (!document.hidden && !activeDialog()) show(pauseDialog);
});
document.addEventListener('visibilitychange', () => {
  clearInput();
  if (document.hidden) {
    run.pause(true);
    run.save();
  } else if (!activeDialog()) show(pauseDialog);
});
window.addEventListener('pagehide', () => {
  clearInput();
  run.save();
});
function resize() {
  const d = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = ROOM.width * d;
  canvas.height = ROOM.height * d;
}
resize();
window.addEventListener('resize', resize);
updatePads();
update();
function frame(now) {
  const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
  last = now;
  if (!document.hidden && !activeDialog()) {
    elapsed += dt;
    run.tick(dt, ...directions());
    drawScene(ctx, run.model(), {
      time: elapsed,
      reducedMotion: reduced.matches,
    });
    if (now - lastDisplay > 80) {
      update();
      lastDisplay = now;
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
