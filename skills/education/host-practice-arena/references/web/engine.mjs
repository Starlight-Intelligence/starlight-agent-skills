// The same rules run in browsers and Node. A pack supplies data, never executable code.
const PACK_SCHEMA = 'starlight.arena.pack.v1';
const RUN_SCHEMA = 'starlight.arena.run.v1';
const MODES = new Set(['human', 'agent', 'team']);
const ID = /^[a-z][a-z0-9-]{0,63}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const HASH = /^[0-9a-f]{64}$/;
const COMMON = ['id','label','detail','feedback','next'];
const MONEY_LIMIT = 100_000_000;

function check(condition, message) {
  if (!condition) throw new Error(message);
}
function object(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && [Object.prototype, null].includes(Object.getPrototypeOf(value));
}
function fields(value, required, optional = []) {
  check(object(value), 'Expected a JSON object.');
  for (const name of required) check(Object.hasOwn(value, name), 'Missing field: ' + name);
  const known = new Set([...required, ...optional]);
  for (const name of Object.keys(value)) check(known.has(name), 'Unknown field: ' + name);
}
function text(value, field, max, min = 1) {
  check(typeof value === 'string' && value.trim().length >= min && value.length <= max
    && !/[\u0000-\u0008\u000b-\u001f\u007f]/.test(value), 'Invalid text: ' + field);
}
function identifier(value, field) {
  check(typeof value === 'string' && ID.test(value), 'Invalid identifier: ' + field);
}
function integer(value, field, max, min = 0) {
  check(Number.isSafeInteger(value) && value >= min && value <= max, 'Invalid integer: ' + field);
}
function selectorIndex(name, rooms, index) {
  const named = rooms.slice(0,index).findIndex(room => room.id === name);
  if (named >= 0) return named;
  if (name === 'buyer' && index >= 1) return 0;
  if (name === 'offer' && index >= 2) return 1;
  return -1;
}
function optionsAt(pack, index, choices) {
  return pack.rooms[index].options.filter(option => Object.entries(option.when ?? {})
    .every(([name, ids]) => ids.includes(choices[selectorIndex(name, pack.rooms, index)])));
}
function validateConditions(option, index, rooms) {
  if (!Object.hasOwn(option, 'when')) return;
  const selectors = [...rooms.slice(0,index).map(room => room.id), ...['buyer','offer'].slice(0,index)];
  fields(option.when, [], selectors);
  check(Object.keys(option.when).length > 0, 'An option condition needs a selector.');
  for (const [name, ids] of Object.entries(option.when)) {
    const priorIds = rooms[selectorIndex(name, rooms, index)].options.map(item => item.id);
    check(Array.isArray(ids) && ids.length > 0 && ids.length <= priorIds.length
      && ids.every(id => priorIds.includes(id)) && new Set(ids).size === ids.length,
    'Unknown or repeated option in condition: ' + name);
  }
}

export function validatePack(pack) {
  fields(pack, ['schema','id','version','title','brief','currency','budgetCents','rooms'], ['publisher','description']);
  check(pack.schema === PACK_SCHEMA, 'Unsupported arena pack schema.');
  identifier(pack.id, 'pack id');
  check(typeof pack.version === 'string' && /^[0-9]{1,4}\.[0-9]{1,4}\.[0-9]{1,4}$/.test(pack.version), 'Expected a three-part pack version.');
  check(pack.currency === 'EUR', 'This edition supports integer EUR cents.');
  text(pack.title, 'pack title', 160);
  text(pack.brief, 'brief', 3000);
  for (const key of ['publisher','description']) if (key in pack) text(pack[key], key, 1600);
  integer(pack.budgetCents,'budgetCents',MONEY_LIMIT);
  check(Array.isArray(pack.rooms) && pack.rooms.length === 3, 'A business arena needs three rooms.');
  const roomIds = new Set();
  for (const [index, room] of pack.rooms.entries()) {
    fields(room,['id','title','prompt','criterion','options']);
    identifier(room.id,'room id');
    check(!roomIds.has(room.id),'Duplicate room id.');
    roomIds.add(room.id);
    text(room.title,'room title',140);
    text(room.prompt,'room prompt',2200);
    text(room.criterion,'room criterion',1500);
    check(Array.isArray(room.options) && room.options.length >= 2 && room.options.length <= 12, 'Each room needs 2 to 12 options.');
    const optionIds = new Set();
    for (const option of room.options) {
      const numbers = index === 1
        ? ['priceCents','laborMinutes','hourlyCents','otherCostCents','setupCents','capacity']
        : index === 0 ? ['points','ceilingCents','demand'] : ['points'];
      fields(option,[...COMMON,...numbers],index === 0 ? [] : ['when']);
      identifier(option.id,'option id');
      check(!optionIds.has(option.id), 'Duplicate option id: ' + option.id);
      optionIds.add(option.id);
      for (const key of ['label','detail','feedback','next']) text(option[key],key,key === 'label' ? 200 : 2200);
      for (const key of numbers) {
        const limit = key === 'points' ? 3 : ['demand','capacity'].includes(key) ? 1000 : key === 'laborMinutes' ? 60000 : MONEY_LIMIT;
        integer(option[key],key,limit);
      }
      validateConditions(option,index,pack.rooms);
    }
  }
  const reachable = [new Set(), new Set(), new Set()];
  function trace(index, choices) {
    const options = optionsAt(pack,index,choices);
    check(options.length > 0, 'A decision path has no available option.');
    for (const option of options) {
      reachable[index].add(option.id);
      if (index < 2) trace(index + 1,[...choices,option.id]);
    }
  }
  trace(0,[]);
  for (const [index, room] of pack.rooms.entries()) {
    check(reachable[index].size === room.options.length,'Unreachable option in room: ' + room.id);
  }
  return pack;
}

function selected(pack, choices) {
  const past = [];
  return choices.map((id,index) => {
    const option = optionsAt(pack,index,past).find(row => row.id === id);
    check(option,'Choice is unavailable in room ' + (index + 1) + '.');
    past.push(id);
    return option;
  });
}

export function availableOptions(pack, roomIndex, choices = []) {
  validatePack(pack);
  integer(roomIndex,'room index',2);
  check(Array.isArray(choices) && choices.length >= roomIndex && choices.length <= 3, 'Prior room choices are required.');
  const prior = choices.slice(0,roomIndex);
  selected(pack,prior);
  return optionsAt(pack,roomIndex,prior);
}

function economicsOf(pack, buyer, offer) {
  const laborCents = Math.round(offer.laborMinutes * offer.hourlyCents / 60);
  const variableCostCents = laborCents + offer.otherCostCents;
  const units = offer.priceCents <= buyer.ceilingCents ? Math.min(buyer.demand,offer.capacity) : 0;
  const contributionCents = offer.priceCents - variableCostCents;
  const requiredCashCents = offer.setupCents + variableCostCents * units;
  return {
    currency:pack.currency, priceCents:offer.priceCents, variableCostCents, contributionCents, units,
    setupCents:offer.setupCents, forecastCents:units * contributionCents - offer.setupCents,
    budgetCents:pack.budgetCents, requiredCashCents, withinBudget:requiredCashCents <= pack.budgetCents,
    breakEvenUnits:contributionCents > 0 ? Math.ceil(offer.setupCents / contributionCents) : null
  };
}

export function scoreRun(pack, choices) {
  validatePack(pack);
  check(Array.isArray(choices) && choices.length === 3,'Choose one option in each of the three rooms.');
  const selectedOptions = selected(pack,choices);
  const [buyer,offer] = selectedOptions;
  const economics = economicsOf(pack,buyer,offer);
  const fundedOrders = economics.units > 0 && economics.withinBudget;
  const offerPoints = Number(economics.contributionCents > 0) + Number(fundedOrders)
    + Number(fundedOrders && economics.forecastCents > 0);
  const rooms = selectedOptions.map((option,index) => ({
    id:pack.rooms[index].id, title:pack.rooms[index].title, points:index === 1 ? offerPoints : option.points,
    maxPoints:3, feedback:option.feedback, next:option.next
  }));
  // Stable choice of the earliest weak decision makes repeat feedback reproducible.
  const weakest = rooms.reduce((a,b) => b.points < a.points ? b : a);
  const next = weakest.points < 3 ? weakest.next : rooms[2].next;
  return {points:rooms.reduce((total,room) => total + room.points,0),maxPoints:9,rooms,economics,next};
}

// Canonicalize only validated JSON. The digest identifies semantic pack content
// independently of indentation and object property order.
function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (object(value)) return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
  return JSON.stringify(value);
}
async function digest(value) {
  const bytes = await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(value)));
  return [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2,'0')).join('');
}
export async function packDigest(pack) {
  return digest(validatePack(pack));
}
function sameValue(actual, expected) {
  if (Array.isArray(expected)) return Array.isArray(actual) && actual.length === expected.length
    && expected.every((entry,i) => sameValue(actual[i],entry));
  if (object(expected)) return object(actual) && Object.keys(actual).length === Object.keys(expected).length
    && Object.keys(expected).every(key => Object.hasOwn(actual,key) && sameValue(actual[key],expected[key]));
  return actual === expected;
}

export async function createReceipt(pack, submission, runId = globalThis.crypto.randomUUID()) {
  fields(submission,['mode','choices'],['claim']);
  check(MODES.has(submission.mode),'Choose human, agent or team mode.');
  check(typeof runId === 'string' && UUID.test(runId),'Expected a lowercase random v4 run UUID.');
  const mode = submission.mode;
  const claim = Object.hasOwn(submission,'claim') ? submission.claim : '';
  text(claim,'self-reported note',800,0);
  // Snapshot both views before awaiting the digest so a caller cannot mutate them mid-run.
  const choices = Array.isArray(submission.choices) ? [...submission.choices] : submission.choices;
  const score = scoreRun(pack,choices);
  const hash = digest(pack);
  const record = {schema:RUN_SCHEMA,packId:pack.id,packVersion:pack.version,packDigest:await hash,
    runId,mode,choices,claim,score};
  return {...record,recordDigest:await digest(record)};
}

export async function verifyReceipt(pack, receipt) {
  fields(receipt,['schema','packId','packVersion','packDigest','runId','mode','choices','claim','score','recordDigest']);
  check(receipt.schema === RUN_SCHEMA,'Unsupported arena receipt schema.');
  check(receipt.packId === pack?.id && receipt.packVersion === pack?.version,'Receipt belongs to another edition.');
  check(typeof receipt.packDigest === 'string' && HASH.test(receipt.packDigest)
    && typeof receipt.recordDigest === 'string' && HASH.test(receipt.recordDigest),'Invalid receipt digest.');
  const expected = await createReceipt(pack,{mode:receipt.mode,choices:receipt.choices,claim:receipt.claim},receipt.runId);
  check(expected.packDigest === receipt.packDigest,'Pack content has changed since this run.');
  check(sameValue(receipt.score,expected.score),'Claimed score or forecast differs from replay.');
  check(expected.recordDigest === receipt.recordDigest,'Receipt contents differ from the recorded digest.');
  return expected;
}
