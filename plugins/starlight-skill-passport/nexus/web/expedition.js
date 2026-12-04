/* The Bellwater Sluice. A passport adapter for the Aetherforge field expedition.
 * Source: https://github.com/Arcanea-Labs/arcanea-ai-app/pull/813
 * Canon review: https://github.com/Arcanea-Labs/arcanea-ai-app/issues/812
 * Embedded below: the original engine's initial/beat/choices/step exports,
 * the original procedural field plate and the 1.0.0 Bellwater encounter data.
 * The expedition is a playable scenario pending canon review.
 * Engine module SHA-256: 833e8e2a2d9b46c7f7995d0ec8315cf202f2712428887190cc2ac284a6b2cd81
 * Plate module SHA-256: 434a38cdaf064b4150c782349f84817e9bf11bd1f1afbaca4dcc69738c1220ae
 */
(function attachExpedition(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.NexusExpedition = api;
})(globalThis, function createExpedition(root) {
"use strict";
const id = "arcanea.bellwater.sluice.v1";
const pack = {
  "version": "1.0.0",
  "namespace": "bellwater",
  "title": "The Bellwater Sluice",
  "subtitle": "Below the tide line, a drowned bell is still keeping time. The people upstream have one tide left.",
  "approach": "Follow the salt line down to the old intake. Something has drawn two clean arcs across the silt.",
  "crossing": "When the bell falls quiet, a dry passage opens beside the water. Across it, the keeper lifts her lamp. The houses upstream will have water tonight. Across the dry corridor, water has reached the first step at Lantern Landing.",
  "rules": {
    "mana": "bellwater.mana",
    "core": "bellwater.core",
    "first": "bellwater.grazer",
    "last": "bellwater.keeper",
    "pulseTool": "bellwater.fork",
    "guardTool": "bellwater.brace",
    "destination": "bellwater.crossing",
    "firstPattern": [
      "closed",
      "open",
      "open"
    ],
    "lastPattern": [
      "open",
      "closed",
      "closed",
      "open"
    ]
  },
  "cues": {
    "closed": "The shell folds. A white line of water rises against the stone.",
    "open": "The plates part. Water slips between them in narrow threads."
  }
};

const initial = () => ({
  stage: "landing",
  breath: 6,
  charge: 0,
  core: 0,
  crystals: 0,
  tool: null,
  turn: 0,
  hold: 0,
  reads: 0,
  route: null,
  log: "",
});
function beat(p, s) {
  const pattern =
    s.stage === "last" ? p.rules.lastPattern : p.rules.firstPattern;
  return pattern[s.turn % pattern.length];
}
function choices(s) {
  switch (s.stage) {
    case "landing":
      return ["enter"];
    case "approach":
      return ["observe", "gather"];
    case "first":
    case "last":
      return s.tool === "pulseTool" && s.charge > 0
        ? ["brace", "push", "ring"]
        : ["brace", "push"];
    case "bench":
      return ["pulseTool", "guardTool"];
    case "seam":
      return ["cross"];
    default:
      return [];
  }
}
function step(p, state, action) {
  if (!choices(state).includes(action))
    throw Error("That action is unavailable.");
  const s = { ...state };
  switch (action) {
    case "enter":
      return { ...s, stage: "approach", log: p.approach };
    case "observe":
    case "gather":
      return {
        ...s,
        stage: "first",
        hold: 3,
        route: action,
        breath: action === "observe" ? 6 : 5,
        charge: action === "gather" ? 2 : 0,
        turn: action === "observe" ? 1 : 0,
        log:
          action === "observe"
            ? "You wait for an opening. The first beat is yours."
            : "The bed shifts. You bank two charges at the cost of one breath.",
      };
    case "pulseTool":
    case "guardTool":
      if (!s.core || !s.crystals)
        throw Error("The bench requires one core and one crystal.");
      return {
        ...s,
        stage: "last",
        tool: action,
        core: s.core - 1,
        crystals: s.crystals - 1,
        hold: 6,
        turn: 0,
        charge: Math.max(s.charge, 1),
        log: "The fitting takes the pattern. One charge is ready.",
      };
    case "cross":
      return { ...s, stage: "complete", log: p.crossing };
  }
  const open = beat(p, s) === "open";
  if (action === "brace") {
    if (!open) {
      s.charge = Math.min(3, s.charge + 1);
      s.reads++;
      const returnWave = s.tool === "guardTool";
      if (returnWave) s.hold -= 2;
      s.log = returnWave
        ? "The cuff returns the wave. Grip −2. Charge banked."
        : "You catch the pressure. One charge banked.";
    } else s.log = "You hold steady. The opening passes.";
  } else if (!open) {
    s.breath = Math.max(0, s.breath - 2);
    if (action === "ring") s.charge--;
    s.log = "Pressure catches you exposed. Breath −2.";
  } else {
    const strength = action === "ring" ? 3 : 1;
    if (action === "ring") s.charge--;
    s.hold -= strength;
    s.reads++;
    s.log = "The grip gives. Grip −" + strength + ".";
  }
  s.turn++;
  if (s.breath === 0)
    return {
      ...s,
      stage: "lost",
      log: "Your safety line pulls you back. The movement you saw is now in your field notes.",
    };
  if (s.hold <= 0 && s.stage === "first")
    return {
      ...s,
      hold: 0,
      stage: "bench",
      core: 1,
      crystals: 1,
      log: "The grazer slips free. In its feeding bed you find a shed core and one crystal.",
    };
  if (s.hold <= 0)
    return {
      ...s,
      stage: "seam",
      hold: 0,
      log: "The last grip releases. A passage opens.",
    };
  return s;
}

// An original drawn plate. The aperture between the two valves encodes the current tell.
function draw(canvas, open, wing, complete, large = false) {
  const W = 860,
    H = 660;
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d");
  const css = getComputedStyle(canvas),
    color = (k) => css.getPropertyValue("--arc-" + k).trim();
  const dark = color("story-night"),
    paper = color("story-paper"),
    gold = color("gold-medium"),
    teal = color("brand-atlantean-teal");
  c.fillStyle = dark;
  c.fillRect(0, 0, W, H);
  function line(points, ink, alpha, width = 1) {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.strokeStyle = ink;
    c.globalAlpha = alpha;
    c.lineWidth = width;
    c.stroke();
    c.globalAlpha = 1;
  }
  for (let j = 0; j < 92; j++) {
    const y = 60 + j * 6.3,
      points = [];
    for (let x = -6; x <= W + 6; x += 5) {
      const f = Math.exp(-((x - 440) ** 2) / 93000);
      points.push([
        x,
        y +
          f *
            (27 * Math.sin(x * 0.01 + j * 0.06) +
              19 * Math.cos(j * 0.11 + x * 0.017)) +
          5 * Math.sin(x * 0.026 + j * 0.21),
      ]);
    }
    line(points, teal, 0.07 + 0.065 * (1 + Math.sin(j * 0.51)));
  }
  const cx = 440,
    cy = large ? 390 : 445,
    scale = (wing ? 0.83 : 1) * (large ? 1.18 : 1);
  function sample(a, r, side) {
    const t = (a * Math.PI) / 180,
      spread = (open ? 28 : 5) * side,
      flute = Math.pow(0.5 + 0.5 * Math.cos(a * (wing ? 0.51 : 0.72)), 2);
    const edge = (0.77 + 0.25 * Math.sin(t) + 0.042 * flute) * r;
    return [
      cx + spread + Math.cos(t) * edge * 287 * scale,
      cy - Math.sin(t) * edge * 310 + side * 10 * Math.cos(t) * r,
    ];
  }
  for (const side of [-1, 1]) {
    const from = side < 0 ? 91 : 17,
      to = side < 0 ? 165 : 89,
      points = [[cx + side * 3, cy]];
    for (let a = from; a <= to; a += 0.5) points.push(sample(a, 1, side));
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fillStyle = dark;
    c.fill();
    for (let j = 1; j <= 88; j++) {
      const pts = [];
      for (let a = from; a <= to; a += 0.6) pts.push(sample(a, j / 88, side));
      line(
        pts,
        j % 7 === 0 ? gold : paper,
        j % 7 === 0 ? 0.67 : 0.19,
        j % 7 === 0 ? 1.65 : 0.85,
      );
    }
    for (let a = from; a <= to; a += 1.4) {
      const pts = [];
      for (let r = 0.04; r <= 1; r += 0.018) pts.push(sample(a, r, side));
      line(pts, gold, 0.18 + 0.19 * Math.cos(a * 0.7) ** 2, 0.8);
    }
  }
  if (large) {
    for (let i = -22; i <= 22; i++) {
      const pts = [];
      const length = 85 + 45 * Math.cos(i * 0.14);
      for (let n = 0; n <= 30; n++) {
        const t = n / 30;
        pts.push([
          cx + i * 6 + Math.sin(t * 6 + i * 0.25) * t * 15,
          cy - 17 + t * length,
        ]);
      }
      line(pts, i % 4 === 0 ? gold : paper, i % 4 === 0 ? 0.65 : 0.32);
    }
  }
  for (let n = 0; n < 8; n++) {
    const pts = [];
    for (let x = 145; x < 735; x += 4)
      pts.push([x, 478 + n * 3 + Math.sin(x * 0.021 + n * 0.35) * 4]);
    line(pts, paper, 0.14);
  }
  const x = open ? 445 : 433,
    y = open ? 256 : 280;
  line(
    [
      [x, y],
      [x + 85, y - 65],
      [725, y - 65],
    ],
    gold,
    0.77,
  );
  c.font = "17px monospace";
  c.fillStyle = paper;
  c.fillText(complete ? "PASSAGE" : open ? "OPEN" : "FOLDED", 635, y - 76);
}

const limit = 240;
const stages = {
  landing: ["Bellwater Sluice", pack.subtitle],
  approach: ["The blind intake", "Two clean arcs cross the silt. Read the feeding bed for a clean opening, or gather Saltlight for two charges at the cost of one breath."],
  first: ["Silt pleat", "Loosen the grazer’s hold to reach the tuning bench."],
  bench: ["The tuning bench", "A shed Echo husk and a Saltlight crystal fit one tool. The Tide fork spends a charge for three steps on an open beat. The Sounding cuff moves two steps when you brace on a folded beat."],
  last: ["Bellmantle", "Move the filter feeder alive. Your new tool carries the rhythm of the first encounter."],
  seam: ["The dry seam", "The Bellmantle lets go. Across the water the keeper raises her lamp. The stair is clear."],
  complete: ["Lantern Landing", "The keeper lowers her lamp. Fresh water reaches the lowest house. The Bellmantle lives to filter another tide."],
  lost: ["Back on the line", "The safety line pulls you clear. The bell still rings. You can take another run at the stair."]
};
const labels = {
  enter: "Descend the stair", observe: "Read the silt", gather: "Gather Saltlight", brace: "Brace",
  push: "Push", ring: "Ring the fork", pulseTool: "Forge Tide fork", guardTool: "Fit Sounding cuff", cross: "Cross the passage"
};
const stageOrder = ["approach", "first", "bench", "last", "seam"];
const stepNames = ["Approach", "Grazer", "Forge", "Bellmantle", "Crossing"];
const mounted = new WeakMap();
function replay(actions) {
  if (!Array.isArray(actions) || actions.length > limit) throw Error("Invalid Bellwater action history.");
  let state = initial();
  for (const action of actions) state = step(pack, state, action);
  return state;
}
function element(tag, className, value) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (value !== undefined) el.textContent = value;
  return el;
}

function mount(node, options = {}) {
  if (!node || typeof node.replaceChildren !== "function") throw Error("Supply an expedition container.");
  if (mounted.has(node)) return mounted.get(node);
  const passport = options.passport || root.Nexus;
  const key = "starlight.nexus.v1:" + (passport?.actorId || "human:frank-riemer") + ":" + id;
  let store, saveNotice = "", receiptNotice = "", receipt = null;
  try { store = options.storage || root.localStorage; } catch { /* Browser storage is optional. */ }
  let actions = [], state = initial();
  if (store) {
    try {
      const raw = store.getItem(key);
      if (raw) {
        const journal = JSON.parse(raw);
        if (journal.id !== id) throw Error();
        state = replay(journal.actions);
        actions = journal.actions.slice();
      }
    } catch {
      saveNotice = "The field journal could not be read. A fresh expedition is ready.";
    }
  } else saveNotice = "Progress is held for this visit.";
  function save() {
    try {
      if (!store) throw Error();
      store.setItem(key, JSON.stringify({id, actions}));
      saveNotice = "";
    } catch { saveNotice = "The field journal is held for this visit. Storage is unavailable."; }
  }

  const book = element("article", "bellwater-book");
  book.setAttribute("aria-label", "Bellwater Sluice expedition");
  const figure = element("figure", "bellwater-figure");
  const canvas = element("canvas", "bellwater-plate");
  canvas.setAttribute("aria-hidden", "true");
  const caption = element("figcaption", "bellwater-caption");
  figure.append(canvas, caption);
  const body = element("div", "bellwater-body");
  const progress = element("ol", "bellwater-track");
  progress.setAttribute("aria-label", "Expedition route");
  const title = element("h3", "bellwater-title");
  title.tabIndex = -1;
  const story = element("p", "bellwater-story");
  const stats = element("p", "bellwater-stats");
  const cue = element("p", "bellwater-cue");
  const feedback = element("p", "bellwater-feedback");
  const buttons = element("div", "bellwater-actions");
  const notice = element("p", "bellwater-save");
  notice.setAttribute("role", "status");
  body.append(progress, title, story, stats, cue, feedback, buttons, notice);
  book.append(figure, body);
  node.replaceChildren(book);
  let previousDraw = null;
  function accept() {
    if (state.stage !== "complete") return;
    try {
      if (!passport || typeof passport.acceptExpedition !== "function") throw Error();
      receipt = passport.acceptExpedition(actions.slice());
      if (!receipt || !Number.isFinite(receipt.xp)) throw Error();
      receiptNotice = "Crossing recorded · " + receipt.xp + " gaming XP. One award per passport.";
      node.dispatchEvent(new CustomEvent("nexus:progress", {bubbles: true, detail: receipt}));
    } catch {
      receipt = null;
      receiptNotice = "Your crossing is complete. The passport receipt is pending.";
    }
  }
  function render(focus = false) {
    const s = state;
    const [heading, description] = stages[s.stage];
    const stageIndex = s.stage === "complete" ? 5 : stageOrder.indexOf(s.stage);
    const fight = ["first", "last"].includes(s.stage);
    const open = fight && beat(pack,s) === "open";
    title.textContent = heading;
    story.textContent = description;
    stats.textContent = fight ? "Breath " + s.breath + "/6    ·    Grip " + s.hold + "    ·    Charge " + s.charge : "";
    cue.textContent = fight ? (open ? "Open plates. Push to loosen the grip." : "Folded plates. Brace to bank the wave.") : "";
    feedback.textContent = ["landing","complete","lost","approach"].includes(s.stage) ? "" : s.log;
    caption.textContent = fight ? heading + "  /  " + (open ? "open plates" : "folded plates") : s.stage === "complete" ? "Field plate  /  passage opened" : "Field plate  /  Bellwater Sluice";
    const drawKey = [open,s.stage==="first",s.stage==="complete",s.stage==="last"].join(",");
    if (drawKey !== previousDraw) {
      draw(canvas,open,s.stage==="first",s.stage==="complete",s.stage==="last");
      previousDraw = drawKey;
    }
    progress.replaceChildren(...stepNames.map((name, index) => {
      const item = element("li", index < stageIndex ? "done" : index === stageIndex ? "current" : "", name);
      if (index === stageIndex) item.setAttribute("aria-current","step");
      return item;
    }));
    function button(text, action, secondary = false) {
      const b = element("button", secondary ? "bellwater-secondary" : "", text);
      b.type = "button";
      b.onclick = action;
      return b;
    }
    const controls = actions.length >= limit ? [] : choices(s).map((move,index) => button(labels[move], () => {
      state = step(pack, state, move);
      actions.push(move);
      save();
      if (state.stage === "complete") accept();
      render(true);
    }, index > 0));
    if (s.stage === "complete" && !receipt && passport) {
      controls.push(button("Record crossing", () => { accept(); render(true); }));
    }
    if (s.stage === "complete" || s.stage === "lost" || actions.length >= limit) {
      controls.push(button(s.stage === "complete" ? "Walk the stair again" : "Try the stair again", () => {
        actions = []; state = initial(); receipt = null; receiptNotice = ""; save(); render(true);
      }, s.stage==="complete"));
    }
    buttons.replaceChildren(...controls);
    notice.textContent = [receiptNotice,saveNotice,actions.length >= limit && !["lost","complete"].includes(s.stage) ? "Field journal full. A new run is available." : ""].filter(Boolean).join(" ");
    for (const el of [cue, feedback, stats, notice]) el.hidden = !el.textContent;
    if (focus) title.focus({preventScroll:true});
  }
  if (state.stage === "complete") accept();
  render();
  const handle = Object.freeze({ getState: () => replay(actions), getActions: () => actions.slice() });
  mounted.set(node, handle);
  return handle;
}
return Object.freeze({id, replay, mount});
});
