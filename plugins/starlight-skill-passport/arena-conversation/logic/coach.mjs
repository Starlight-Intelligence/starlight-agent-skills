// Local, deterministic decision notebook. All monetary amounts use integer euro cents.
export const SCHEMA = 'starlight.coach.v1';
export const FIELDS = Object.freeze(['budgetCents','priceCents','costCents','units','setupCents']);
const labels = {budgetCents:'cash budget',priceCents:'price per unit',costCents:'variable cost per unit',units:'number of units',setupCents:'one-time setup cost'};
const MAX_TURNS = 40;
const MAX_TEXT = 1800;
const MAX_CENTS = 1000000000;
const MAX_UNITS = 100000;
const own = (object,key) => Object.prototype.hasOwnProperty.call(object,key);

export function createSession() {
  return {schema:SCHEMA, goal:'', assumptions:{}, experiment:null, notes:[], turns:[], lastField:null};
}

function checkedText(value) {
  if (typeof value !== 'string') throw new Error('Enter a message as text.');
  const clean = value.trim().normalize('NFC');
  if (!clean || clean.length > MAX_TEXT || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(clean)) {
    throw new Error('Enter 1–1800 characters of ordinary text.');
  }
  return clean;
}

function parseValue(raw, field) {
  let s = String(raw).trim().replace(/^(?:€|EUR(?:OS?)?)\s*|\s*(?:€|EUR(?:OS?)?)$/giu,'').trim();
  if (s.length > 24 || !/^\d[\d., '\u00a0\u202f]*$/u.test(s)) return null;
  if (/[ '\u00a0\u202f]/u.test(s)) {
    if (!/^\d{1,3}(?:[ '\u00a0\u202f]\d{3})+(?:[,.]\d{1,2})?$/u.test(s)) return null;
    s = s.replace(/[ '\u00a0\u202f]/gu,'');
  }
  const decimal = s.includes('.') && s.includes(',') ? (s.lastIndexOf('.') > s.lastIndexOf(',') ? '.' : ',') : null;
  if (decimal) {
    const valid = decimal === '.' ? /^\d{1,3}(?:,\d{3})+\.\d{1,2}$/ : /^\d{1,3}(?:\.\d{3})+,\d{1,2}$/;
    if (!valid.test(s)) return null;
    s = decimal === '.' ? s.replace(/,/g,'') : s.replace(/\./g,'').replace(',','.');
  } else if (/[,.]/.test(s)) {
    // A single separator followed by three digits is ambiguous across locales.
    if (!/^\d+[,.]\d{1,2}$/.test(s)) return null;
    s = s.replace(',','.');
  }
  const [whole,fraction=''] = s.split('.');
  if (field === 'units') {
    const units = Number(whole);
    return !fraction && Number.isSafeInteger(units) && units <= MAX_UNITS ? units : null;
  }
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2,'0'));
  return Number.isSafeInteger(cents) && cents <= MAX_CENTS ? cents : null;
}

const definitions = [
  ['setupCents', '(?:one[- ]time (?:setup |launch )?(?:costs?|fee)|fixed costs?|startkosten|einmalkosten|setup(?: costs?| fee)?|set[- ]up(?: costs?)?|launch costs?)'],
  ['budgetCents', '(?:budget|working cash|cash available|cash budget|working capital|cash on hand|available cash|ausgabenlimit|budgetplafond|(?:i |we )(?:have|can spend)|beschikbaar budget)'],
  ['priceCents', '(?:selling price|ticket price|unit price|price per (?:unit|order|seat|ticket|customer)|price|prijs|preis|charge|charging|sell (?:it |them )?for|(?:customers? |studios? |they |will )?pay|selling for|revenue per (?:unit|order|customer)|priced at)'],
  ['costCents', '(?:variable costs?(?: per (?:unit|order|seat|customer))?|(?:unit|delivery|fulfilment|fulfillment) costs?|costs? per (?:unit|order|seat|ticket|customer|sale)|costs? (?:me|us)|costs?|kosten per (?:stuk|eenheid)|kostprijs|stückkosten)'],
  ['units', '(?:number of units|unit count|pilot volume|order volume|quantity|volume|(?:i |we )?(?:will |can |expect to |plan to )?(?:sell|deliver|fulfil|fulfill|ship)|verkoop|absatz|units?|orders?)'],
];
const lead = '(?:\\s+(?:is|are|was|will be|would be|equals?|of|at|to|now|currently|about|roughly|around|up to|by|per item|per unit|per order|from|only|est|estimate)){0,4}\\s*[:=]?\\s*$';
const tail = '^\\s*(?:of\\s+|in\\s+|for\\s+|as\\s+(?:the\\s+|our\\s+|my\\s+)?|as\\s+)?';
const anchors = definitions.map(([field,pattern])=>({
  field, prefix:new RegExp('\\b'+pattern+lead,'iu'), suffix:new RegExp(tail+pattern+'\\b','iu')
}));
const volumeNoun = /^\s*(?:units?|orders?|seats?|subscriptions?|tickets?|bookings?|installations?|batches|workshops?|licenses?|licences?)\b/iu;
const tokenRE = /(?:€\s*|EUR\s*|[$£]\s*|(?:USD|GBP)\s*)?-?\d+(?:[.,]\d+)*(?:(?:[ '\u00a0\u202f]\d{3})(?!\d))*(?:[.,]\d+)?(?:\s*(?:€|EUR(?:OS?)?\b|USD\b|GBP\b|[$£]))?/giu;

function parseAssumptions(text, lastField) {
  const updates = {};
  const doubts = [];
  const tokens = Array.from(text.matchAll(tokenRE));
  for (const [i,token] of tokens.entries()) {
    const raw = token[0];
    const leftEdge = i ? tokens[i-1].index + tokens[i-1][0].length : 0;
    const rightEdge = tokens[i+1]?.index ?? text.length;
    let left = text.slice(leftEdge, token.index).slice(-100);
    let right = text.slice(token.index+raw.length, rightEdge).slice(0,75);
    const currency = /€|EUR|USD|GBP|\$|£/iu.test(raw);
    if (/(?:\bnot|\binstead of|\brather than)\s*$/iu.test(left)) continue;
    const previous = left.toLowerCase();
    // Clauses separated by punctuation or conjunctions belong to another amount.
    left = left.split(/[,;!?\n]|\b(?:and|but|und|en)\b/iu).at(-1);
    right = right.split(/[,;!?\n]|\b(?:and|but|und|en)\b/iu)[0];
    const before = anchors.filter(a=>a.prefix.test(left));
    const after = anchors.filter(a=>a.suffix.test(right));
    let field = before[0]?.field ?? after[0]?.field;
    if (field==='budgetCents' && !currency && /\b(?:i|we) have\s*$/iu.test(left)) field=after[0]?.field;
    if (field==='units' && !currency && /\b(?:increase|reduce|raise|lower)\b/iu.test(left) && /\bby\s*$/iu.test(left)) { doubts.push('Give the new total number of units.'); continue; }
    // In "10 tickets at €25 each" the price is per ticket, while the earlier 10 is quantity.
    if (!field && !currency && volumeNoun.test(right)) field = 'units';
    if ((!field || field==='units') && currency && /^\s*(?:each|per\s+(?:seat|ticket|order|unit|booking|subscription))\b/iu.test(right) && /\bat\s*$/iu.test(left)) field='priceCents';
    if (!field && /\b(?:actually|make it|change it to|correct(?:ion)?|instead|revised? to)\b/iu.test(previous) && lastField) field=lastField;
    // A correction like "price from €30 to €45" uses the second amount.
    if (!field && /^\s*(?:to|now(?:\s+is)?|instead)\s*$/iu.test(left) && i && Object.keys(updates).length===1) field=Object.keys(updates)[0];
    if (!field) {
      if (currency) doubts.push('What does '+raw.trim()+' represent in this pilot? Label it as budget, price, unit cost or setup.');
      continue;
    }
    if (/[$£]|USD|GBP/iu.test(raw)) { doubts.push('The local calculator uses EUR. Supply a euro amount for '+labels[field]+' or keep this figure outside the calculation.'); continue; }
    if (field==='units' && currency) { doubts.push('Specify '+raw.trim()+' as a budget, price or cost. Unit counts do not carry currency.'); continue; }
    if (/\b(?:monthly|annual|yearly)\s+(?:fee|costs?)\b/iu.test(left) || /^\s*(?:\/\s*(?:mo|yr)|per (?:month|year))\b/iu.test(right)) {
      doubts.push('Specify the period and the per-unit or one-time amount to use for this pilot.'); continue;
    }
    if (/[-−]\s*$/u.test(left) || /^\s*(?:[-–]|or)\s*$/iu.test(right) || /^\s*(?:[-–]|or)\s*$/iu.test(left)) {
      doubts.push('Which single value should the working assumption use? A range needs a named scenario.'); continue;
    }
    const value = parseValue(raw,field);
    if (value===null) {
      doubts.push('Write '+labels[field]+' as an unambiguous nonnegative amount, for example '+(field==='units'?'1500 units.':'1500 or 1500,50 EUR.'));
      continue;
    }
    if (/\bby\s*$/iu.test(left)) { doubts.push('Give the new total for '+labels[field]+' so the revision has a clear starting point.'); continue; }
    updates[field]=value;
  }
  return {updates,doubts:[...new Set(doubts)]};
}

function economics(a) {
  const {priceCents:price,costCents:cost,setupCents:setup,units,budgetCents:budget}=a;
  const contribution = price!=null && cost!=null ? price-cost : null;
  const cash = cost!=null && units!=null && setup!=null ? cost*units+setup : null;
  return {type:'economics',assumptions:{...a},contributionCents:contribution,
    forecastCents:contribution!=null && units!=null && setup!=null ? contribution*units-setup : null,
    requiredCashCents:cash, remainingCents:cash!=null && budget!=null ? budget-cash : null};
}

const experimentWords = /\b(?:experiment|hypothes[ie]s|holdout|baseline|threshold|measure|metric|interview|rehearsal|compare(?: two)? (?:models|tools|agents|drafts|approaches)|test (?:my|the|a|our|whether|if)|success means|we'll know|we will know|validate|validation)\b/iu;
const financeWords = /\b(?:margin|price|cost|cash|budget|forecast|revenue|profit|afford|break[- ]even|economics|calculate|viable)\b/iu;
const briefWords = /\b(?:brief|wrap up|summari[sz]e|synthesis|hand[\s-]?off|decision memo|pilot plan|export plan)\b/iu;
const customerWords = /\b(?:buyer|customer|pitch|sell|client|sales|outreach|who (?:pays|buys)|pricing)\b/iu;
const toolWords = /\b(?:model|agent|plugin|mcp|toolchain|llm|automate|automation|deployment)\b/iu;
const creativeWords = /\b(?:design|compose|music|film|record|write|story|artwork|book|art|creative)\b/iu;
const communityWords = /\b(?:community|volunteers?|guild|cooperative|members?|club|neighbou?rs?)\b/iu;
const humanFocus = /\b(?:coach|learn|practice|improve|train|behavior|behaviour|feedback)\b/iu;
const punctuationEnd = /[.!?]+$/u;
function excerpt(s,max=150) {
  const t = s.replace(/\s+/gu,' ').trim();
  return t.length<=max ? t : t.slice(0,max-1).replace(/\s+\S*$/u,'')+'…';
}
function goalFrom(text, session, updates) {
  const revised = /^(?:actually[, ]+)?(?:change (?:my |our |the )?goal to|new (?:goal|idea|topic)\s*[:=]|switch (?:the )?(?:goal|project) to|instead (?:i|we) want to)\s*(.+)$/iu.exec(text);
  if (revised) return excerpt(revised[1].replace(punctuationEnd,''),260);
  if (session.goal) return session.goal;
  if (/^(?:hi|hello|hey|help|start|ok|okay|yes|thanks|hey there)[!. ]*$/iu.test(text)) return '';
  const first = text.split(/[.!?](?:\s+|$)|[;\n]/u)[0].trim();
  if (first.length < 8 || (Object.keys(updates).length && !/\b(?:want|build|sell|help|design|launch|create|offer|improve|prepare|coach|run)\b/iu.test(first))) return '';
  if (briefWords.test(first) && !/\b(?:want to (?:build|create|launch)|my project|for (?:a|my|our))\b/iu.test(first)) return '';
  if (first.endsWith('?') || /^(?:how much|what is my|show (?:the|my)|calculate|set (?:my|the)|edit)\b/iu.test(first)) return '';
  return excerpt(first,260);
}
function named(text,terms) {
  const match = new RegExp('(?:^|[;\\n.]\\s*|,\\s*)('+terms+')\\s*(?::|=|\\bis\\b)\\s*([^;\\n]+)','iu').exec(text);
  return match ? excerpt(match[2].split(/,\s*(?:threshold|metric|measure|hypothesis)\s*[:=]/iu)[0].replace(punctuationEnd,''),180) : '';
}
function trialFrom(text,prior) {
  const t = {...(prior??{hypothesis:'',measure:'',threshold:''})};
  const explicit = named(text,'hypothesis|assumption');
  const whether = /\b(?:test|learn|check|validate|see|find out) (?:whether|if)\s+([^;\n.!?]+)/iu.exec(text);
  if (explicit || whether) t.hypothesis=explicit || excerpt(whether[1],180);
  const measure = named(text,'measure|metric|success measure') || /\b(?:we (?:will|can) measure|i(?:'ll| will) (?:measure|track)|we(?:'ll| will) track)\s+([^;.\n]+)/iu.exec(text)?.[1];
  const threshold = named(text,'threshold|pass rule|success means|target') || /\b(?:at least|at most|fewer than|more than|under)\s+\d+(?:[.,]\d+)?(?:%|\s+percent|\s+[\p{L}]+)(?:\s+(?:of|in|within)\s+[^,;.!?]+)?/iu.exec(text)?.[0];
  if (measure) t.measure=excerpt(measure,180);
  if (threshold) t.threshold=excerpt(threshold,180);
  return t;
}
function nextTrial(x,goal) {
  if (!x?.hypothesis) return 'Which single behavior would change your mind about '+(goal?'this proposal':'the idea')+'?';
  if (!x.measure) return 'What will you count or inspect to judge “'+excerpt(x.hypothesis,85)+'”?';
  if (!x.threshold) return 'What result on '+excerpt(x.measure,75)+' would justify a second attempt?';
  return 'Keep one comparable attempt aside. Who can independently score it against “'+excerpt(x.threshold,85)+'”?';
}
function nextEconomics(a,e) {
  if (a.priceCents==null) return 'How much will one customer pay for one delivery?';
  if (a.costCents==null) return 'What does one delivery cost, including its share of your time?';
  if (e.contributionCents<=0) return 'Each unit would use at least as much cash as it earns. Which price or delivery cost can you change in the next test?';
  if (a.units==null) return 'How many units can you deliver in this pilot?';
  if (a.setupCents==null) return 'How much one-time setup should the pilot carry? Say “setup €0” if there is none.';
  if (a.budgetCents==null) return 'How much cash can you commit before customers pay?';
  if (e.remainingCents<0) return 'The upfront cost exceeds your cash budget. Which would you change first: batch size, setup, or timing of payment?';
  if (e.forecastCents<=0) return 'The pilot fits the cash budget, but it does not recover setup. What is the smallest change you can test with a buyer?';
  return 'The forecast fits these assumptions. Which buyer can confirm the price or place a first paid order?';
}
function nextForGoal(goal,topic) {
  if (toolWords.test(topic)) return 'Which real task should the new tool attempt, and what existing output would you use as its baseline?';
  if (creativeWords.test(topic)) return 'What is the smallest piece someone could experience, and what would they do afterward that you could observe?';
  if (customerWords.test(topic)) return 'Who chooses to pay, and what do they already do when this problem occurs?';
  if (communityWords.test(topic)) return 'Which member experiences this often enough to try it once, and what would you observe afterward?';
  if (humanFocus.test(topic)) return 'Describe one thing the person or agent should do differently on its next attempt. What evidence could a second reviewer inspect?';
  return goal ? 'Who feels the consequence of this decision, and what would you want to see happen differently?' : 'Tell me about a move you are considering, who it affects, or a decision you are stuck on.';
}

function buildReply(session,text,updates,doubts,forcedField=null) {
  if (session.turns.length>=MAX_TURNS) throw new Error('This notebook holds 40 turns. Export it and start a fresh conversation.');
  const goal=goalFrom(text,session,updates);
  const changedGoal=Boolean(session.goal && goal!==session.goal);
  const previous=changedGoal?{}:session.assumptions;
  const assumptions={...previous,...updates};
  let experiment=changedGoal?null:session.experiment;
  const cards=[];
  const changes=Object.entries(updates).filter(([field,value])=>own(previous,field)&&previous[field]!==value).map(([field,after])=>({field,before:previous[field],after}));
  if (changes.length) cards.push({type:'revision',changes});
  const relevantTrial=experimentWords.test(text);
  if (relevantTrial) experiment=trialFrom(text,experiment);
  const econ=economics(assumptions);
  const doingMath=Object.keys(updates).length>0 || financeWords.test(text);
  const wantBrief=briefWords.test(text);
  const isNote=Boolean(goal && session.goal && !changedGoal && !doingMath && !wantBrief && !relevantTrial && !doubts.length && !/[?]$/u.test(text));
  const notes=[...(changedGoal?[]:session.notes??[]),...(isNote?[text]:[])];
  if (doingMath && (Object.keys(assumptions).length || !wantBrief)) cards.push(econ);
  if (relevantTrial) cards.push({type:'experiment',...experiment,next:nextTrial(experiment,goal)});
  if (doubts.length) cards.push({type:'clarification',message:doubts.join(' ')});
  const next = experiment ? nextTrial(experiment,goal) : Object.keys(assumptions).length ? nextEconomics(assumptions,econ) : nextForGoal(goal,goal||text);
  if (wantBrief) cards.push({type:'brief',goal,assumptions:{...assumptions},experiment:experiment?{...experiment}:null,notes:[...notes],next});
  let reply;
  if (doubts.length) reply=(Object.keys(updates).length?'I entered the figures with clear labels. ':'')+doubts[0];
  else if (wantBrief) reply=goal?'Here is the current decision brief. The financial figures are your working assumptions. '+next:'There is no goal in the notebook yet. What decision should this brief support?';
  else if (relevantTrial) reply=experiment?.hypothesis?'We can test “'+excerpt(experiment.hypothesis,100)+'”. '+nextTrial(experiment,goal):'Let’s design a test around an action you can observe. '+nextTrial(experiment,goal);
  else if (doingMath) {
    const intro=changes.length?'I revised '+changes.map(c=>labels[c.field]).join(' and ')+'. ' : Object.keys(updates).length?'I entered your working figures. ':'Here is what the stated figures support. ';
    reply=intro+nextEconomics(assumptions,econ);
  } else if (goal && (!session.goal || changedGoal)) reply='Let’s work on “'+excerpt(goal,130)+'”. '+nextForGoal(goal,goal);
  else if (session.turns.length && goal) {
    // Retain the participant's newly authored detail even when the local coach cannot infer a structured fact.
    const hook=excerpt(text.replace(punctuationEnd,''),100);
    if (/\b(?:signs? off|approv(?:es|er)|owns (?:the )?budget|pays for|decision maker)\b/iu.test(text)) reply='You identified who makes the decision. What would they need to see from one pilot before paying for a second?';
    else if (/\b(?:today|currently|right now|already|uses?|manually)\b/iu.test(text)) reply='That gives us a current workflow to compare against. What does one attempt cost them in time, expense, or rework?';
    else reply='You added “'+hook+'”. '+(toolWords.test(text)||creativeWords.test(text)||customerWords.test(text)||humanFocus.test(text)?nextForGoal(goal,text):'What observation would make you keep or change that move?');
  } else reply=nextForGoal(goal,text);
  const fields=Object.keys(updates);
  const lastField=forcedField??(fields.length===1?fields[0]:fields.length>1||changedGoal?null:session.lastField);
  return {schema:SCHEMA,goal,assumptions,experiment,notes,turns:[...session.turns,{user:text,reply,cards}],lastField};
}

export function respond(session,input) {
  if (!session || session.schema!==SCHEMA || !Array.isArray(session.turns)) throw new Error('Open a local conversation first.');
  const text=checkedText(input);
  const {updates,doubts}=parseAssumptions(text,session.lastField);
  return buildReply(session,text,updates,doubts);
}
const editLabels = {budgetCents:'Budget',priceCents:'Price',costCents:'Variable cost',units:'Units',setupCents:'Setup'};
export function setAssumption(session,field,input) {
  if (!FIELDS.includes(field)) throw new Error('Unknown assumption.');
  if (typeof input!=='number' && typeof input!=='string') throw new Error('Enter a numeric amount.');
  const value=parseValue(String(input),field);
  if (value===null) throw new Error('Enter a nonnegative '+(field==='units'?'whole unit count.':'euro amount with up to two decimal places.'));
  const amount = field==='units'?String(value):'€'+(value/100).toFixed(2);
  return respond(session,editLabels[field]+': '+amount);
}
export function exportSession(session) {
  return {schema:SCHEMA,messages:session.turns.map(turn=>turn.user)};
}
export function restoreSession(source) {
  const input=typeof source==='string'?JSON.parse(source):source;
  if (!input || typeof input!=='object' || Object.keys(input).length!==2 || input.schema!==SCHEMA ||
      !Array.isArray(input.messages) || input.messages.length>MAX_TURNS) throw new Error('Use a Starlight coach transcript with up to 40 messages.');
  return input.messages.reduce((s,term)=>respond(s,term),createSession());
}
function formatAmount(field,v) {
  if (field==='units') return String(v);
  return '€'+(v/100).toFixed(2);
}
export function exportBrief(session) {
  const e=economics(session.assumptions);
  const assumptions=FIELDS.filter(k=>own(session.assumptions,k)).map(k=>'- '+labels[k]+': '+formatAmount(k,session.assumptions[k]));
  const tests=session.experiment;
  const next=tests?nextTrial(tests,session.goal):assumptions.length?nextEconomics(session.assumptions,e):nextForGoal(session.goal,session.goal);
  const quoted=s=>String(s).split(/\r?\n/u).map(l=>'> '+l).join('\n');
  return ['# Pilot brief','', '## Proposed move','',quoted(session.goal||'Goal to be defined.'),'','## Working assumptions','',
    ...(assumptions.length?assumptions:['No financial assumptions recorded.']), '',
    ...(e.forecastCents===null?[]:['Modeled pilot result: '+formatAmount('money',e.forecastCents)+'.','']),
    ...(session.notes?.length?['## Details supplied by the participant','',...session.notes.map(quoted),'']:[]),
    '## Evidence to collect','',quoted(tests?.hypothesis||'Hypothesis to be defined.'),quoted('Measure: '+(tests?.measure||'open')),quoted('Threshold: '+(tests?.threshold||'open')),'',
    '## Next conversation','',quoted(next),'','## Buyer decision','', 'Record a consenting buyer’s actual acceptance, collected payments, refunds and delivery costs here.',''].join('\n');
}
