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
  landing: ["Bellwater Sluice", "I can hear the drowned bell from my kitchen. Help me clear the intake before the tide turns."],
  approach: ["The blind intake", "I found two arcs in the silt. Something has been feeding here. The crystals are still warm."],
  first: ["Silt pleat", "I can feel the grazer through the line. Its shell rises and falls with the water."],
  bench: ["The tuning bench", "The grazer left its husk behind. Hold it to the light. The ridges fit either of these brass settings."],
  last: ["Bellmantle", "There. Inside the bell. I need that animal moving and I need it alive."],
  seam: ["The dry seam", "I can see your lamp now. The Bellmantle has let go. Take the dry stair while it holds."],
  complete: ["Lantern Landing", "I opened the tap at the lowest house myself. Fresh water. I’ll take the next watch."],
  lost: ["Back on the line", "I have your rope. Breathe. The shell folded before the wave hit. Watch for that line of white water."]
};
const objectives = {
  landing: ["Clear the watercourse", "Follow the feeding bed to the drowned bell and move its keeper alive."],
  approach: ["Choose an approach", "An undisturbed bed offers a safer first beat. Saltlight gives your tool a head start."],
  first: ["Free the grazer", "Bring its grip to zero. The wave advances after each move."],
  bench: ["Set the echo husk", "One shed core and one crystal. Your fitting determines how you move the Bellmantle."],
  last: ["Release the Bellmantle", "Work its grip down to zero. Your fitting now changes the strength of a move."],
  seam: ["Make the crossing", "The sluice is open. Cross to the keeper to record the expedition in your passport."],
  complete: ["The crossing is yours", "The keeper has water, and the Bellmantle lives to filter another tide."],
  lost: ["Recover your breath", "A push or a ring against folded plates costs two breath. Brace when the next wave builds."]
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

function journal(options) {
  const actorId = options.passport?.actorId || root.Nexus?.actorId || "human:frank-riemer";
  const key = "starlight.nexus.v1:" + actorId + ":" + id;
  let store, actions = [], state = initial(), notice = "";
  try { store = options.storage || root.localStorage; } catch { /* Optional device journal. */ }
  if (store) {
    try {
      const raw = store.getItem(key);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved.id !== id) throw Error();
        state = replay(saved.actions);
        actions = saved.actions.slice();
      }
    } catch {
      notice = "The field journal could not be read. A fresh expedition is ready.";
    }
  } else notice = "Progress is held for this visit.";
  return {key, store, actions, state, notice};
}
function summary(state, actions) {
  let status = actions.length ? "in-progress" : "fresh";
  if (state.stage === "complete") status = "complete";
  else if (state.stage === "lost" || actions.length >= limit) status = "failed";
  return {stage: state.stage, actionCount: actions.length, status, label: stages[state.stage][0]};
}
function status(options = {}) {
  const {state, actions} = journal(options);
  return summary(state, actions);
}
function tacticalNote(move, s, open) {
  switch (move) {
    case "enter": return "Take the keeper’s line to the blind intake.";
    case "observe": return "Keep all six breath. Begin on an open beat.";
    case "gather": return "Bank two charges. Spend one breath and face a folded shell.";
    case "guardTool": return "A good brace returns the wave for two grip.";
    case "pulseTool": return "Spend a charge on an open beat to take three grip.";
    case "cross": return "Bring the dry stair back into use.";
    case "ring": return open ? "Spend one charge. Release three grip." : "Spend one charge and lose two breath.";
    case "push": return open ? "Release one grip while the plates are apart." : "The closed shell throws you back. Lose two breath.";
    case "brace":
      if (open) return "Hold position. This opening will pass.";
      if (s.tool === "guardTool") return "Return the wave. Release two grip and bank a charge.";
      return s.charge < 3 ? "Catch the wave and bank one charge." : "Hold through the wave. Your charges are full.";
  }
}
function svgElement(tag, attributes = {}) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}
function pressureReading(s) {
  const pattern = s.stage === "first" ? pack.rules.firstPattern : pack.rules.lastPattern;
  const length = pattern.length;
  const beats = Array.from({length}, (_, i) => pattern[(s.turn + i) % length]);
  const panel = element("section", "bw-pressure");
  panel.setAttribute("aria-label", "Pressure forecast");
  const head = element("div", "bw-pressure-head");
  head.append(element("span", "", "Pressure forecast"), element("span", "", "Beat " + (s.turn + 1)));
  const svg = svgElement("svg", {viewBox: "0 0 320 38", preserveAspectRatio: "none", "aria-hidden": "true"});
  const y = beat => beat === "closed" ? 7 : 30;
  const centers = beats.map((b, i) => ({x: (i + 0.5) * 320 / length, y: y(b)}));
  let path = "M 0 " + centers[0].y;
  centers.forEach((point, i) => {
    const prev = centers[Math.max(0, i - 1)];
    const mid = (prev.x + point.x) / 2;
    path += ' C ' + mid + ' ' + prev.y + ', ' + mid + ' ' + point.y + ', ' + point.x + ' ' + point.y;
  });
  path += " H 320";
  svg.append(svgElement("path", {d:path + " V 38 H 0 Z",class:"bw-tide-fill"}),
    svgElement("path", {d:path, class:"bw-tide-line"}));
  centers.forEach((point,i) => svg.append(svgElement("circle", {cx:point.x, cy:point.y, r:i ? 2.6 : 4, class:i ? "bw-next-point" : "bw-now-point"})));
  const legend = element("ol", "bw-beats");
  legend.setAttribute("aria-label", "Upcoming beats");
  beats.forEach((b, i) => {
    const name = b === "open" ? "Open" : "Folded";
    const time = i === 0 ? "Now" : i === 1 ? "Next" : "+" + i;
    const item = element("li", i === 0 ? "current" : "");
    item.append(element("span","",time), element("strong","", name));
    legend.append(item);
  });
  panel.append(head, svg, legend);
  return panel;
}
function vital(name, value, max) {
  const el = element("div", "bw-vital");
  const nameplate = element("span", "bw-vital-name", name);
  const number = element("span", "bw-vital-value", value + "/" + max);
  const bar = element("span", "bw-units");
  bar.setAttribute("aria-hidden", "true");
  for (let i = 0; i < max; i++) bar.append(element("i", i < value ? "active" : ""));
  el.append(nameplate, number, bar);
  return el;
}

function mount(node, options = {}) {
  if (!node || typeof node.replaceChildren !== "function") throw Error("Supply an expedition container.");
  if (mounted.has(node)) return mounted.get(node);
  const passport = options.passport || root.Nexus;
  const saved = journal(options);
  let actions = saved.actions, state = saved.state, saveNotice = saved.notice, receiptNotice = "", receipt = null;
  function save() {
    try {
      saved.store.setItem(saved.key, JSON.stringify({id,actions}));
      saveNotice = "";
    } catch { saveNotice = "Saving is unavailable. The field journal is held for this visit."; }
  }

  const book = element("article", "bellwater-book");
  book.setAttribute("aria-label", "Bellwater Sluice expedition");
  const figure = element("div","bw-scene");
  const img = element("img", "bw-scene-art");
  img.alt = "";
  img.width = 1440;
  img.height = 810;
  const craftPlate = element("canvas","bw-craft-plate");
  craftPlate.setAttribute("aria-hidden","true");
  let frameKey = "", craftDrawn = false;
  const frames = {
    cartographer: {widths:[540,960], alt:"A cartographer watches the drowned bell from the stair at Bellwater."},
    encounter: {widths:[540,960,1440], alt:"Bellmantle opens copper gills beneath the tilted bell."},
    landing: {widths:[540,960], alt:"At Lantern Landing, the keeper raises an amber lamp as fresh water runs down the steps and a resident cups it in both hands."}
  };
  function setFrame(stage) {
    if (stage === "bench") {
      img.hidden = true;
      craftPlate.hidden = false;
      if (!craftDrawn) { draw(craftPlate,true,true,false,false); craftDrawn = true; }
      return;
    }
    img.hidden = false;
    craftPlate.hidden = true;
    if (stage === frameKey) return;
    frameKey = stage;
    const source = stage === "complete" ? "landing" :
      ["first","last","seam"].includes(stage) ? "encounter" : "cartographer";
    const frame = frames[source];
    const path = width => "assets/bellwater-" + source + "-" + width + ".webp";
    img.alt = stage === "first" ? "A small plated grazer combs the limestone at the water’s edge." : frame.alt;
    img.sizes = stage === "first" ? "(min-width: 860px) 150vw, 300vw" : "(min-width: 860px) 54vw, 100vw";
    img.srcset = frame.widths.map(width => path(width) + " " + width + "w").join(", ");
    img.src = path(960);
  }
  const overlay = element("div","bw-scene-copy");
  const speaker = element("p","bw-dispatch", "Draw keeper · Field dispatch");
  const title = element("h3","bellwater-title");
  title.tabIndex = -1;
  const story = element("p","bw-voice");
  overlay.append(speaker,title,story);
  figure.append(img,craftPlate,overlay);
  const body = element("div","bellwater-body");
  const progress = element("ol","bellwater-track");
  progress.setAttribute("aria-label","Expedition route");
  const objective = element("h4","bw-objective");
  const brief = element("p","bw-brief");
  const tactics = element("div","bw-tactics");
  const feedback = element("p","bw-feedback");
  const announcement = element("span","bw-a11y");
  announcement.setAttribute("aria-live","polite");
  announcement.setAttribute("aria-atomic","true");
  const buttons = element("div","bellwater-actions");
  const notice = element("p","bellwater-save");
  notice.setAttribute("role","status");
  const notes = element("details","bw-notes");
  const disclosure = element("summary","","Keeper’s field notes");
  const notesBody = element("div","bw-notes-body");
  const plate = element("canvas", "bellwater-plate");
  plate.setAttribute("aria-hidden","true");
  const notesText = element("p","");
  notesBody.append(plate,notesText);
  if (root.NexusSound?.supported) {
    const sound = element("button","bw-sound",root.NexusSound.enabled ? "Mute field sound" : "Enable field sound");
    sound.id = "field-sound";
    sound.type = "button";
    sound.setAttribute("aria-pressed",String(Boolean(root.NexusSound.enabled)));
    sound.onclick = async () => {
      try {
        const enabled = await root.NexusSound.toggle();
        sound.textContent = enabled ? "Mute field sound" : "Enable field sound";
        sound.setAttribute("aria-pressed",String(Boolean(enabled)));
      } catch {
        sound.textContent = "Field sound unavailable";
        sound.disabled = true;
      }
    };
    notesBody.append(sound);
  }
  notes.append(disclosure,notesBody);
  body.append(progress,objective,brief,tactics,feedback,buttons,notice,notes,announcement);
  book.append(figure,body);
  node.replaceChildren(book);
  let lastPlate = "";
  function updatePlate() {
    if (!notes.open) return;
    const fight = state.stage === "first" || state.stage === "last";
    const args = [fight && beat(pack,state) === "open", state.stage === "first", state.stage === "complete", state.stage === "last"];
    const key = args.join("-");
    if (key !== lastPlate) { draw(plate,...args); lastPlate = key; }
  }
  notes.addEventListener("toggle",updatePlate);
  function accept() {
    if (state.stage !== "complete") return;
    try {
      receipt = passport.acceptExpedition(actions.slice());
      if (!receipt || !Number.isFinite(receipt.xp)) throw Error();
      receiptNotice = "Crossing recorded · " + receipt.xp + " gaming XP. One award per passport.";
      node.dispatchEvent(new CustomEvent("nexus:progress",{bubbles:true,detail:receipt}));
    } catch {
      receipt = null;
      receiptNotice = "The crossing is complete. The passport receipt is pending.";
    }
  }
  function advance(move) {
    const old = state.stage;
    state = step(pack,state,move);
    actions.push(move);
    save();
    try { root.NexusSound?.cue(move,state.stage); } catch { /* Optional sound never interrupts a move. */ }
    if (state.stage === "complete") accept();
    render(old === state.stage ? move : true);
    if (root.matchMedia && !root.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (old !== state.stage) {
        overlay.animate?.([{opacity:.55,transform:"translateY(5px)"},{opacity:1,transform:"translateY(0)"}], {duration:190,easing:"ease-out"});
      } else {
        const point = tactics.querySelector(".bw-now-point");
        point?.animate?.([{opacity:.4},{opacity:1}], {duration:170,easing:"ease-out"});
      }
    }
    signal();
  }
  function signal() {
    node.dispatchEvent(new CustomEvent("nexus:expedition",{bubbles:true,detail:summary(state,actions)}));
  }
  function control(label, detail, handler, move = "") {
    const button = element("button", "bw-action");
    button.type = "button";
    button.setAttribute("aria-label",label);
    if (move) button.dataset.move = move;
    button.append(element("strong","",label));
    if (detail) {
      const desc = element("span","bw-action-detail",detail);
      desc.id = "bw-move-" + (move || "other");
      button.setAttribute("aria-describedby",desc.id);
      button.append(desc);
    }
    button.onclick = handler;
    return button;
  }
  function reset() {
    state = initial(); actions = []; receipt = null; receiptNotice = "";
    save(); render(true); signal();
  }
  function render(focus) {
    const s = state;
    const fight = s.stage === "first" || s.stage === "last";
    const open = fight && beat(pack,s) === "open";
    const [name,voice] = stages[s.stage];
    const [goal,instruction] = objectives[s.stage];
    book.dataset.stage = s.stage;
    setFrame(s.stage);
    book.dataset.beat = fight ? (open ? "open" : "closed") : "";
    title.textContent = name;
    story.textContent = "“" + voice + "”";
    objective.textContent = goal;
    brief.textContent = instruction;
    const current = s.stage === "complete" ? stageOrder.length : s.stage === "lost" ? (s.tool ? 3 : 1) : stageOrder.indexOf(s.stage);
    progress.replaceChildren(...stepNames.map((label, i) => {
      const item = element("li", i < current ? "done" : i === current ? "current" : "", label);
      if (i === current) item.setAttribute("aria-current","step");
      return item;
    }));
    tactics.replaceChildren();
    if (fight) {
      const vitals = element("div","bw-vitals");
      vitals.append(vital("Breath",s.breath,6),vital("Grip",s.hold,s.stage === "last" ? 6 : 3),vital("Charge",s.charge,3));
      tactics.append(vitals,pressureReading(s));
    }
    const resultText = {
      bench: "Recovered · Echo husk and Saltlight crystal",
      seam: "Bellmantle grip released · Dry passage open",
      complete: s.route === "observe" ? "The feeding bed is intact." : "The disturbed feeding bed needs one more tide to settle."
    };
    feedback.textContent = resultText[s.stage] || (fight ? s.log : "");
    feedback.hidden = !feedback.textContent;
    const controls = actions.length >= limit ? [] : choices(s).map(move => control(labels[move],tacticalNote(move,s,open),() => advance(move),move));
    if (s.stage === "complete") {
      if (receipt) {
        const mastery = element("a","bw-mastery","View gaming mastery");
        mastery.href = "#mastery";
        if (options.onMastery) mastery.onclick = ev => { ev.preventDefault(); options.onMastery(); };
        controls.push(mastery);
      } else if (passport) controls.push(control("Record crossing","",()=>{accept();render(true);}));
    }
    if (s.stage === "complete" || s.stage === "lost" || actions.length >= limit) {
      controls.push(control(s.stage === "complete" ? "Walk the stair again" : "Try the stair again","",reset));
    }
    buttons.replaceChildren(...controls);
    notice.textContent = [receiptNotice,saveNotice,actions.length >= limit && !["lost","complete"].includes(s.stage) ? "Journal full. Start a new run to continue." : ""].filter(Boolean).join(" ");
    notice.hidden = !notice.textContent;
    const tool = s.tool === "guardTool" ? "Sounding cuff" : s.tool === "pulseTool" ? "Tide fork" : null;
    const tell = fight ? pack.cues[open ? "open" : "closed"] : "White lines on the water mark a folded shell. A split reflection marks an opening.";
    notesText.textContent = [tell,tool ? "Equipped · " + tool + "." : "",actions.length ? "Moves in this run · " + actions.length + "." : ""].filter(Boolean).join(" ");
    if (focus) announcement.textContent = fight ? name + ". " + s.log + " Next move: " + (open ? "open plates." : "folded plates.") + " Breath " + s.breath + ", grip " + s.hold + ", charge " + s.charge + "." : "";
    updatePlate();
    if (focus) {
      const target = typeof focus === "string" && controls.find(button => button.dataset.move === focus);
      (target || title).focus({preventScroll:true});
    }
  }
  if (state.stage === "complete") accept();
  render();
  const handle = Object.freeze({getState:() => replay(actions), getActions:() => actions.slice(), getStatus:() => summary(state,actions)});
  mounted.set(node,handle);
  return handle;
}
return Object.freeze({id,replay,mount,status});
});
