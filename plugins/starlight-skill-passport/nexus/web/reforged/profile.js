'use strict';

const $ = (selector) => document.querySelector(selector);
const sheet = $('#detail');
const content = $('#sheet-body');
const kitKey = 'nexus.bellwater.loadout.v1';
const runKey = 'nexus.bellwater.field-run.v1';
const lore =
  'https://github.com/Arcanea-Labs/arcanea-ai-app/blob/34884f1b79ec32bd66fbb9426191ca11c4b996fa/';
const bellwater = 'https://github.com/Arcanea-Labs/arcanea-ai-app/issues/812';
const kits = {
  fork: {
    name: 'Sounding fork',
    description:
      'The fork reaches a shell at greater range. Its longer reach leaves room to step clear before the wake breaks.',
  },
  cuff: {
    name: 'Survey cuff',
    description:
      'The cuff reaches a shell at close range. Its bracing reduces the danger radius of the breaking wake by about a fifth.',
  },
};
const plates = [
  {
    title: 'Field cartographer',
    image: '../assets/bellwater-cartographer-960.webp',
    alt: 'The brass sounding fork and its keeper beside the half-submerged bell.',
    credit: 'Nexus · Bellwater scenario illustration',
    note: 'An original study for the north lock. The anonymous cartographer is the explorer in this field portrait.',
    url: bellwater,
  },
  {
    title: 'Bellmantle at the intake',
    image: '../assets/bellwater-encounter-960.webp',
    alt: 'A living filter feeder opens fan-shaped copper gills below a bronze bell.',
    credit: 'Nexus · Bellwater encounter illustration',
    note: 'Silt grazers feed under its shell. The fork can turn its returning wave into a safe crossing.',
    url: bellwater,
  },
  {
    title: 'Stay A Little',
    credit: 'Suno · @frankx',
    note: 'Public song captured by the Suno connector on 4 December 2026. Audio stays with the creator on Suno.',
    url: 'https://suno.com/song/1346ee88-26d9-4d48-9178-60d604576b27',
    provider: 'suno',
  },
];
let passport = null;
let currentKit = 'fork';
let capabilityDomain = 'gaming';
let chosenKit = 'fork';
let galleryPosition = 0;
let panel = '';
let oscillatorContext;
let toneTimer;

function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (className) el.className = className;
  return el;
}
function action(text, onClick, cls = 'secondary') {
  const el = element('button', text, cls);
  el.type = 'button';
  el.addEventListener('click', onClick);
  return el;
}
function link(text, destination, cls = 'source') {
  const el = element('a', text, cls);
  const url = new URL(destination, location.href);
  if (url.origin !== location.origin && url.protocol !== 'https:')
    return element('span', text);
  el.href = url.href;
  if (url.origin !== location.origin) {
    el.target = '_blank';
    el.rel = 'noopener noreferrer';
  }
  return el;
}
function row(title, detail, onClick, cls = '') {
  const el = action('', onClick, 'row ' + cls);
  const group = element('span');
  group.append(element('strong', title), element('small', detail));
  const arrow = element('span', '', 'external indicator');
  arrow.setAttribute('aria-hidden', 'true');
  el.append(group, arrow);
  return el;
}
function figure(src, alt, caption) {
  const el = element('figure');
  const image = element('img');
  image.alt = alt;
  image.src = src;
  const label = element('figcaption', caption);
  image.addEventListener('error', () => {
    image.remove();
    label.textContent =
      caption + ' · Image unavailable. The source link remains available.';
  });
  el.append(image, label);
  return el;
}
function warning(message) {
  $('#storage-error').textContent = message;
}
function feedback(message) {
  $('#feedback').textContent = message;
}
function snapshot() {
  try {
    return passport?.view() || null;
  } catch {
    warning(
      'Device records are unavailable. Reopen the passport when storage is accessible.',
    );
    return null;
  }
}
function readKit() {
  try {
    const value = localStorage.getItem(kitKey);
    currentKit = Object.hasOwn(kits, value) ? value : 'fork';
  } catch {
    warning(
      'Device storage is unavailable. Equipment changes cannot be saved.',
    );
  }
  $('#tool-name').textContent = kits[currentKit].name;
  $('#tool-symbol use').setAttribute('href', '#' + currentKit);
  $('#resonance').textContent =
    currentKit === 'fork' ? 'Fork resonance' : 'Cuff resonance';
}
function openPanel(name, title, category) {
  const wasOpen = sheet.open;
  panel = name;
  content.replaceChildren();
  feedback('');
  $('#sheet-title').textContent = title;
  $('#sheet-label').textContent = category;
  if (!wasOpen) sheet.showModal();
  else {
    $('#sheet-title').tabIndex = -1;
    $('#sheet-title').focus({ preventScroll: true });
  }
  sheet.scrollTop = 0;
}
function unavailable() {
  content.append(
    element('p', 'Device records could not be read.'),
    link('Open the passport', '../'),
  );
}
function passportRecord() {
  openPanel('passportRecord', 'Identity record', 'Nexus · Local sample passport');
  const state = snapshot();
  if (!state) {
    unavailable();
    return;
  }
  const subject = state.identity;
  content.append(
    element('h3', subject.name),
    element('p', subject.title),
    element('p', subject.id, 'meta'),
    element('h3', state.catalog.character.name),
    element('p', 'Arcanea representation of ' + subject.name + '. The field cartographer is the explorer shown in the Bellwater illustration.'),
    link('Open Starlight identity', '../#starlight'),
    element('h3', 'Source records'),
  );
  const evidenceLabels = {
    'provider-verified': 'Checked with the provider',
    'connector-snapshot': 'Captured by a connector',
    'user-declared': 'User-supplied reference',
  };
  if (!state.artifacts.length)
    content.append(element('p', 'Save a source in the passport to see its evidence here.'));
  for (const artifact of state.artifacts) {
    const details = element('details', null, 'source-record');
    details.append(
      element('summary', artifact.title),
      element('p', evidenceLabels[artifact.evidence] + ' · ' + artifact.provider),
      element('p', 'Ownership ' + artifact.ownership + ' · License ' + artifact.license, 'meta'),
    );
    if (artifact.url) details.append(link('Open original', artifact.url));
    content.append(details);
  }
  content.append(link('Manage source records', '../#inventory'));
}
function identity() {
  openPanel('identity', 'Field cartographer', 'North lock · Bellwater');
  const plate = element('div', null, 'inspection-plate');
  const image = element('img');
  image.src = '../assets/bellwater-cartographer-960.webp';
  image.alt = plates[0].alt;
  plate.append(image);
  const framing = action('Inspect fork detail', () => {
    const close = plate.classList.toggle('magnified');
    framing.textContent = close
      ? 'Restore full portrait'
      : 'Inspect fork detail';
    framing.setAttribute('aria-pressed', String(close));
    detail.textContent = close
      ? 'Brass tines below the cartographer’s right hand.'
      : 'Bellwater field plate · North lock';
  });
  framing.setAttribute('aria-pressed', 'false');
  const detail = element('p', 'Bellwater field plate · North lock', 'meta');
  content.append(
    plate,
    detail,
    framing,
    element(
      'p',
      'A brass sounding fork hangs at the cartographer’s side. The tide mark on the far wall records the last time the lower passage flooded.',
    ),
  );
  content.append(
    action('Inspect carried equipment', () => equipment()),
    link('Open expedition field notes', bellwater),
  );
}
function guardian(which = 'leyla') {
  const leyla = which === 'leyla';
  openPanel(
    'guardian',
    leyla ? 'Leyla' : 'Veloura',
    leyla ? 'Guardian · Gate of Flow' : 'Godbeast · Gate of Flow',
  );
  const asset = leyla
    ? 'guardians/v4/leyla-hero-v4.webp'
    : 'guardians/v2/veloura-godbeast.webp';
  content.append(
    figure(
      'https://www.arcanea.ai/' + asset,
      leyla
        ? 'Leyla’s face in translucent water and amber glass.'
        : 'Veloura, a winged water serpent, rising from ice.',
      'Arcanea · Official Guardian collection',
    ),
    element(
      'p',
      leyla
        ? 'Leyla guards the second Gate, where creativity and emotion move like water. Veloura is her bonded Godbeast.'
        : 'Veloura is the Godbeast bonded to Leyla at the Gate of Flow. Their bond belongs to Arcanea’s canon.',
    ),
    action(leyla ? 'Inspect Veloura' : 'Return to Leyla', () =>
      guardian(leyla ? 'veloura' : 'leyla'),
    ),
    link(
      'Open canonical source',
      leyla
        ? lore + '.arcanea/lore/guardians/leyla.md'
        : lore + 'apps/web/public/' + asset,
    ),
  );
}
function savedCraft() {
  try {
    const raw = localStorage.getItem(runKey);
    if (!raw) return 'No instrument fitted on this device.';
    const saved = JSON.parse(raw);
    if (saved.v !== 1) throw Error('version');
    const run = NexusExpedition.replay(saved.trace);
    if (run.tool === 'pulseTool')
      return 'Tide fork · A mana charge rings on an open beat.';
    if (run.tool === 'guardTool')
      return 'Sounding cuff · A well-timed brace redirects the returning wave.';
    return 'The current expedition has not fitted an instrument yet.';
  } catch {
    return 'The saved crafting trace could not be verified.';
  }
}
function equipment(values = currentKit) {
  chosenKit = values;
  openPanel('equipment', 'Field equipment', 'Bellwater · Loadout');
  const options = element('div', null, 'choices');
  for (const [id, kit] of Object.entries(kits)) {
    const b = action(kit.name, () => equipment(id));
    b.setAttribute('aria-pressed', String(id === chosenKit));
    options.append(b);
  }
  const selected = kits[chosenKit];
  content.append(
    options,
    element('h3', selected.name),
    element('p', selected.description),
    element('h3', 'Next expedition'),
    element(
      'p',
      kits[currentKit].name +
        ' · A resumed expedition keeps its original field kit.',
      'meta',
    ),
    element('h3', 'Last fitted at the bench'),
    element('p', savedCraft()),
    element(
      'p',
      'Bind a shed core and Saltlight to make a Tide fork or Sounding cuff at the tuning bench. Either field kit can fit either instrument.',
      'meta',
    ),
  );
  const knownRecipes = Object.entries({
    pulseTool: 'Tide fork',
    guardTool: 'Sounding cuff',
  }).flatMap(([id, name]) => {
    try {
      const trace = JSON.parse(
        localStorage.getItem('nexus.bellwater.recipe.v1.' + id),
      );
      if (!Array.isArray(trace)) return [];
      const verified = NexusExpedition.replay(trace);
      return verified.stage === 'complete' && verified.tool === id
        ? [name]
        : [];
    } catch {
      return [];
    }
  });
  if (knownRecipes.length)
    content.append(
      element('h3', 'Recovered recipes'),
      element('p', knownRecipes.join(' · ')),
    );
  if (currentKit !== chosenKit)
    content.append(
      action(
        'Equip ' + selected.name,
        () => {
          try {
            localStorage.setItem(kitKey, chosenKit);
            if (localStorage.getItem(kitKey) !== chosenKit)
              throw Error('write');
            readKit();
            equipment(currentKit);
            feedback('Equipped for the next expedition.');
          } catch {
            feedback(
              'Equipment could not be saved. Your previous kit is still selected.',
            );
          }
        },
        'primary',
      ),
    );
  content.append(
    action('Inspect Gatecraft', () => capabilities('gaming', 0)),
    link('View source field notes', bellwater),
  );
}
const domains = {
  gaming: 'Fieldcraft',
  engineering: 'Engineering',
  education: 'Education',
  creative: 'Creative practice',
};
function capabilities(domain = capabilityDomain, selected = null) {
  capabilityDomain = Object.hasOwn(domains, domain) ? domain : 'gaming';
  openPanel('capabilities', 'Capability tree', 'Nexus · Progression');
  const state = snapshot();
  if (!state) {
    unavailable();
    return;
  }
  const data = state.progress[capabilityDomain];
  const selector = element('select');
  selector.setAttribute('aria-label', 'Capability branch');
  for (const [key, value] of Object.entries(domains)) {
    const opt = element('option', value);
    opt.value = key;
    opt.selected = key === capabilityDomain;
    selector.append(opt);
  }
  selector.addEventListener('change', () => capabilities(selector.value));
  content.append(selector);
  const path = element('div', null, 'path');
  data.mastery.forEach((node, i) =>
    path.append(
      row(
        node.name,
        (node.unlocked ? 'Earned' : 'Locked') + ' · ' + node.threshold + ' XP',
        () => capabilities(capabilityDomain, i),
        node.unlocked ? 'earned' : '',
      ),
    ),
  );
  content.append(path);
  if (selected !== null) {
    const node = data.mastery[selected];
    content.append(
      element('h3', node.name),
      element(
        'p',
        'Prerequisite · ' +
          (selected
            ? data.mastery[selected - 1].name
            : 'First accepted outcome in this branch.'),
      ),
      element(
        'p',
        data.requirement + '. ' + data.accepted + ' accepted on this device.',
      ),
      action('Inspect achievement evidence', () =>
        achievements(capabilityDomain),
      ),
      link('Open passport mastery', '../#mastery'),
    );
  } else content.append(element('p', data.requirement + '.', 'status'));
}
function achievements(domain = null) {
  openPanel(
    'achievements',
    'Achievement evidence',
    'Nexus · Verified outcomes',
  );
  const state = snapshot();
  if (!state) {
    unavailable();
    return;
  }
  const records = state.achievements.filter(
    (a) => !domain || a.domain === domain,
  );
  if (!records.length)
    content.append(
      element(
        'p',
        domain
          ? 'No accepted outcome for this branch on this device.'
          : 'This device has no accepted outcomes yet.',
      ),
      element(
        'p',
        'A completed Bellwater trace is checked by the local replay verifier. Signed professional outcomes are checked separately by the Starlight Kernel.',
      ),
    );
  for (const entry of records)
    content.append(
      row(
        entry.title,
        entry.domain + ' · ' + entry.xp + ' XP · ' + entry.evidence,
        () => award(entry),
      ),
    );
  content.append(
    link('Enter Bellwater', './expedition/', 'primary'),
    link('Open passport evidence', '../#mastery'),
  );
}
function award(entry) {
  openPanel('award', entry.title, 'Achievement · ' + entry.domain);
  content.append(
    element(
      'p',
      entry.evidence === 'local-replay'
        ? 'The Bellwater verifier replayed the complete action trace on this device.'
        : 'Accepted by the trusted Starlight Kernel receipt verifier.',
    ),
    element(
      'p',
      entry.xp +
        ' XP · ' +
        new Date(entry.at).toLocaleDateString() +
        ' · ' +
        entry.scope,
      'meta',
    ),
  );
  if (entry.trace) {
    const details = element('details');
    details.append(
      element('summary', 'Read verified actions'),
      element('p', entry.trace.join(' → '), 'meta'),
    );
    content.append(details);
  }
  if (entry.evidenceURL)
    content.append(link('Open evidence', entry.evidenceURL));
  content.append(
    action('Return to achievement evidence', () => achievements()),
  );
}
function swarm() {
  const state = snapshot();
  openPanel(
    'swarm',
    state?.swarm?.name || 'Swarm relationships',
    'Nexus · Agent swarm',
  );
  if (!state) {
    unavailable();
    return;
  }
  const team = state.swarm;
  content.append(
    element('p', team.description),
    element('p', 'Owner · ' + state.identity.name, 'meta'),
  );
  for (const member of team.members)
    content.append(
      row(member.name, member.role, () => {
        openPanel('member', member.name, 'Swarm · ' + team.name);
        content.append(
          element('p', member.role + ' within ' + team.name + '.'),
          element('p', member.id, 'meta'),
          action('Return to swarm', swarm),
          link('Open swarm source', team.source),
        );
      }),
    );
  content.append(link('Inspect source roster', team.source));
}
function gallery(pos = 0) {
  const state = snapshot();
  const imported = (state?.portfolio || [])
    .filter((a) => a.url !== plates[2].url)
    .map((a) => ({
      title: a.title,
      credit: a.provider + ' · ' + a.evidence,
      note:
        (a.ownerAttribution || 'Creator attribution unspecified') +
        ' · ' +
        a.rights.mode +
        '.',
      url: a.url,
      provider: a.provider,
    }));
  const works = [...plates, ...imported];
  galleryPosition = (pos + works.length) % works.length;
  const work = works[galleryPosition];
  openPanel(
    'gallery',
    work.title,
    'Creative archive · ' + (galleryPosition + 1) + ' / ' + works.length,
  );
  if (work.image) content.append(figure(work.image, work.alt, work.credit));
  else content.append(element('p', work.credit, 'eyeline'));
  content.append(element('p', work.note));
  if (work.url)
    content.append(
      link(
        work.provider === 'suno' ? 'Listen on Suno' : 'Open source',
        work.url,
      ),
    );
  if (
    work === plates[2] &&
    passport &&
    state &&
    !state.portfolio.some((a) => a.url === work.url)
  ) {
    content.append(
      action('Save song reference', () => {
        try {
          passport.importSunoSnapshot();
          gallery(galleryPosition);
          feedback('Reference saved to your passport.');
        } catch {
          feedback('Reference could not be saved on this device.');
        }
      }),
    );
  }
  const browse = element('div', null, 'browse');
  browse.append(
    action('← Previous', () => gallery(galleryPosition - 1)),
    action('Next →', () => gallery(galleryPosition + 1)),
  );
  content.append(browse);
  if (state) content.append(link('Open passport inventory', '../#inventory'));
}
function drawWave() {
  const el = $('.waveform');
  const ns = 'http://www.w3.org/2000/svg';
  const line = document.createElementNS(ns, 'line');
  line.setAttribute('x2', '360');
  line.setAttribute('y1', '22');
  line.setAttribute('y2', '22');
  el.append(line);
  const strokes = document.createElementNS(ns, 'path');
  let d = '';
  for (let i = 0; i < 62; i++) {
    const h =
      4 +
      Math.abs(Math.sin(i * 0.43) * Math.cos(i * 0.123)) * 28 +
      Math.abs(Math.cos(i * 0.233)) * 7;
    const x = 2 + i * 5.83;
    d +=
      'M' + x.toFixed(1) + ' ' + (22 - h / 2).toFixed(1) + 'v' + h.toFixed(1);
  }
  strokes.setAttribute('d', d);
  el.append(strokes);
}
async function tone() {
  clearTimeout(toneTimer);
  $('#tone').classList.remove('sounding');
  void $('#tone').offsetWidth;
  $('#tone').classList.add('sounding');
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    oscillatorContext = oscillatorContext || new Context();
    if (oscillatorContext.state === 'suspended')
      await oscillatorContext.resume();
    const osc = oscillatorContext.createOscillator(),
      amp = oscillatorContext.createGain();
    const t = oscillatorContext.currentTime;
    osc.frequency.value = currentKit === 'fork' ? 285 : 174;
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(0.075, t + 0.025);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    osc.connect(amp);
    amp.connect(oscillatorContext.destination);
    osc.start(t);
    osc.stop(t + 0.72);
    $('#tone-state').textContent = 'Reference tone sounding';
  } catch {
    $('#tone-state').textContent = 'Visual resonance only';
  }
  toneTimer = setTimeout(() => {
    $('#tone-state').textContent = 'Sound reference tone ▷';
  }, 950);
}
$('#inspect').addEventListener('click', identity);
$('#equipment').addEventListener('click', () => equipment());
$('#guardian').addEventListener('click', () => guardian());
$('#tone').addEventListener('click', tone);
$('#close').addEventListener('click', () => sheet.close());
sheet.addEventListener('click', (event) => {
  if (event.target === sheet) {
    const r = sheet.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      sheet.close();
  }
});
const panels = { passportRecord, capabilities, achievements, swarm, gallery };
document
  .querySelectorAll('[data-panel]')
  .forEach((b) => b.addEventListener('click', () => panels[b.dataset.panel]()));
sheet.addEventListener('keydown', (event) => {
  if (panel !== 'gallery') return;
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault();
    gallery(galleryPosition + (event.key === 'ArrowRight' ? 1 : -1));
  }
});
let touch = null;
content.addEventListener(
  'touchstart',
  (e) => {
    touch =
      e.touches.length === 1
        ? [e.touches[0].clientX, e.touches[0].clientY]
        : null;
  },
  { passive: true },
);
content.addEventListener(
  'touchend',
  (e) => {
    if (!touch || panel !== 'gallery') return;
    const dx = e.changedTouches[0].clientX - touch[0],
      dy = e.changedTouches[0].clientY - touch[1];
    touch = null;
    if (Math.abs(dx) > 65 && Math.abs(dy) < 35)
      gallery(galleryPosition + (dx < 0 ? 1 : -1));
  },
  { passive: true },
);
window.addEventListener('storage', () => {
  readKit();
  if (sheet.open && panel === 'equipment') equipment();
});
window.addEventListener('pageshow', readKit);
drawWave();
readKit();
try {
  passport = Nexus.open();
  const state = snapshot();
  if (state)
    $('#identity-note').textContent =
      state.identity.name + ' · ' + state.identity.title + ' · Device passport';
  passport.ready.catch(() =>
    warning(
      'Signed receipts could not be rechecked. Reopen the passport to verify them.',
    ),
  );
} catch {
  warning(
    'Device storage is unavailable. You can still inspect the field plates and explore Bellwater.',
  );
}
