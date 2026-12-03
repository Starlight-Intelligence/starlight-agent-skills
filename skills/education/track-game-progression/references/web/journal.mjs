import {telemetryObservations} from './skyrim/telemetry.mjs';
export const SCHEMA = 'starlight.play.v1';
export const PLATFORMS = {xbox:'Xbox',playstation:'PlayStation',quest:'Meta Quest',steam:'Steam',skyrim:'Skyrim',other:'Other'};
export const LANES = {timing:'Timing',positioning:'Positioning',coordination:'Coordination'};
export const ROLES = {player:'Player reflection',coach:'Reported coach feedback'};
export const MAX_OBSERVATIONS = 10000;
export const MAX_REVIEWS = 2000;
const KINDS = ['character-level','skill-level','achievement','reported-milestone','clip','capture','drill-result'];
const allowedKeys = (obj, keys) => Object.keys(obj).every(k => keys.includes(k));
const plain = x => x !== null && typeof x === 'object' && !Array.isArray(x);
function fail(message) { throw new Error(message); }
function text(value, label, max=240) {
  if (typeof value !== 'string' || !value.trim() || [...value].length>max || /[\p{Cc}\p{Cs}\p{Bidi_Control}]/u.test(value)) fail('Check '+label+' and its length.');
  return value.trim();
}
const slug = s => s.trim().normalize('NFC').toLowerCase();
function identity(parts) { return parts.map(k => encodeURIComponent(String(k))).join(':'); }
export function clipURL(input) {
  const raw = text(input,'the clip link',1200);
  let url;
  try { url = new URL(raw); } catch { fail('Enter a complete HTTPS clip link.'); }
  if (url.protocol!=='https:' || url.username || url.password || !url.hostname.includes('.')) fail('Use a public HTTPS clip link without login details.');
  const allowedQuery=['v','video','id','clip'];
  for (const key of url.searchParams.keys()) if (!allowedQuery.includes(key)) fail('Remove tracking or private query parameters from the clip link. Use the timecode fields for the moment.');
  url.hash=''; url.searchParams.sort();
  if (url.pathname==='/' && !url.search) fail('Choose a specific clip or video.');
  return url.toString();
}
export function seconds(input) {
  const s = typeof input==='string' ? input.trim() : '';
  if (!/^\d{1,2}:[0-5]\d(?:\:[0-5]\d)?$/.test(s)) fail('Use m:ss or h:mm:ss for each timecode.');
  const value=s.split(':').reduce((n,part) => n*60+Number(part),0);
  if (value>86400) fail('Timecodes must be within 24 hours.');
  return value;
}
export function timecode(n) {
  const sec=String(n%60).padStart(2,'0'), min=Math.floor(n/60);
  return min>=60 ? Math.floor(min/60)+':'+String(min%60).padStart(2,'0')+':'+sec : min+':'+sec;
}
function platform(value) { if (!Object.hasOwn(PLATFORMS,value)) fail('Choose a listed platform.'); return value; }
export function makeClip({source,game,title,url,digest,start,end}) {
  source=platform(source); game=text(game,'the game name',100); title=text(title,'the observed action');
  if (Boolean(url)===Boolean(digest)) fail('Choose one clip link or private file.');
  if (digest && (typeof digest!=='string'||!/^[0-9a-f]{64}$/u.test(digest))) fail('The file fingerprint must be lowercase SHA-256.');
  if (url) url=clipURL(url);
  if (!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<=start||end>86400) fail('End time must follow the start, within 24 hours.');
  return {source,kind:'clip',game,title,...(url?{url}:{digest}),start,end,sourceKey:identity(['clip',url || digest,start,end])};
}
export function makeCapture({source,game,title,digest}) {
  source=platform(source); game=text(game,'the game name',100); title=text(title,'the observed milestone');
  if (typeof digest!=='string'||!/^[0-9a-f]{64}$/u.test(digest)) fail('The file fingerprint must be lowercase SHA-256.');
  return {source,kind:'capture',game,title,digest,sourceKey:identity(['capture',digest])};
}
export function makeReported({source,game,title}) {
  source=platform(source); game=text(game,'the game name',100); title=text(title,'the milestone');
  return {source,kind:'reported-milestone',game,title,sourceKey:identity(['reported',source,slug(game),slug(title)])};
}
const DRILL_FIELDS=['drillId','version','runId','hits','omissions','falseStarts','correctHolds','medianLatencyMs'];
export function makeDrillResult(input) {
  const {drillId,version,runId,hits,omissions,falseStarts,correctHolds,medianLatencyMs}=input;
  const score=[hits,omissions,falseStarts,correctHolds];
  if (drillId!=='signal-watch'||version!==1||typeof runId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(runId)||
      score.some(n=>!Number.isInteger(n)||n<0||n>3)||hits+omissions!==3||falseStarts+correctHolds!==3||
      (hits===0?medianLatencyMs!==null:!Number.isInteger(medianLatencyMs)||medianLatencyMs<0||medianLatencyMs>2400)) fail('Invalid Signal Watch session result.');
  return {source:'starlight',kind:'drill-result',title:'Signal Watch',sourceKey:'starlight:signal-watch:1:'+runId,drillId,version,runId,hits,omissions,falseStarts,correctHolds,medianLatencyMs};
}
function validateObservation(x) {
  if (!plain(x) || !KINDS.includes(x.kind)) fail('The passport includes an unknown observation.');
  const base=['source','kind','title','sourceKey'];
  if (x.kind==='drill-result') {
    if (!allowedKeys(x,[...base,...DRILL_FIELDS])) fail('Unexpected drill fields.');
    const output=makeDrillResult(x);
    if (x.source!==output.source||x.title!==output.title||x.sourceKey!==output.sourceKey) fail('Drill result identity mismatch.');
    return output;
  }
  platform(x.source);
  if (['clip','reported-milestone','capture'].includes(x.kind)) {
    const clip=x.kind==='clip';
    if (!allowedKeys(x,[...base,'game',...(clip?['url','digest','start','end']:x.kind==='capture'?['digest']:[])])) fail('Unexpected clip or milestone fields.');
    const output=clip?makeClip(x):x.kind==='capture'?makeCapture(x):makeReported(x);
    if (output.sourceKey!==x.sourceKey) fail('Evidence identifier does not match its contents.');
    return output;
  }
  const level=['character-level','skill-level'].includes(x.kind);
  if ((level && x.source!=='skyrim') || (!level && x.source!=='steam') || !allowedKeys(x,[...base,...(level?['value']:['timestamp'])])) fail('Inconsistent game-source fields.');
  const title=text(x.title,'the achievement name',256), sourceKey=text(x.sourceKey,'the evidence identifier',4200);
  if (!sourceKey.startsWith(x.source+':')) fail('The game-source identifier is invalid.');
  if (!level && !/^steam:(?:app:[1-9][0-9]{0,9}|game:[^:]+):[^:]+$/u.test(sourceKey)) fail('The Steam evidence ID must use a game or app namespace.');
  const result={source:x.source,kind:x.kind,title,sourceKey};
  if (level) {
    if (!Number.isSafeInteger(x.value)||x.value<0||x.value>4294967295) fail('Invalid game level.');
    if (x.kind==='character-level' && (x.value<1||sourceKey!=='skyrim:character-level:'+x.value||title!=='Skyrim character level')) fail('The Skyrim level and its identifier must agree.');
    if (x.kind==='skill-level') {
      const parts=/^skyrim:skill-level:([a-z]+):([0-9]+)$/u.exec(sourceKey);
      if (!parts || x.value!==Number(parts[2])) fail('The Skyrim skill and its identifier must agree.');
      const [expected]=telemetryObservations('STARLIGHT_SKILL_V1|'+parts[1]+'|'+x.value);
      if (expected.title!==title||expected.sourceKey!==sourceKey) fail('The Skyrim skill label is invalid.');
    }
    result.value=x.value;
  }
  if (x.timestamp!==undefined) {
    const millis=typeof x.timestamp==='string'?Date.parse(x.timestamp):NaN;
    if (!Number.isFinite(millis)||millis<=0||millis>4294967295000||millis%1000!==0||new Date(millis).toISOString()!==x.timestamp) fail('Invalid unlock timestamp.');
    result.timestamp=x.timestamp;
  }
  return result;
}
export function makeReview({observationKey,lane,role,action,next}) {
  if (!Object.hasOwn(LANES,lane)||!Object.hasOwn(ROLES,role)) fail('Choose a practice lane and review source.');
  return {observationKey:text(observationKey,'the clip reference',4200),lane,role,action:text(action,'the reviewed action',320),next:text(next,'the next attempt',320)};
}
export const empty = () => ({schema:SCHEMA,observations:[],reviews:[]});
export function merge(current, incoming) {
  if (!plain(incoming)||!allowedKeys(incoming,['schema','observations','reviews'])||incoming.schema!==SCHEMA||!Array.isArray(incoming.observations)||!Array.isArray(incoming.reviews)) fail('Choose a valid Starlight Gaming Passport JSON export.');
  if (incoming.observations.length>MAX_OBSERVATIONS || incoming.reviews.length>MAX_REVIEWS) fail('This passport exceeds its entry limit.');
  const obs=new Map(current.observations.map(x=>[x.sourceKey,x]));
  const reviews=new Map(current.reviews.map(r=>[identity([r.observationKey,r.lane,r.role]),r]));
  for (const raw of incoming.observations) {
    const e=validateObservation(raw), previous=obs.get(e.sourceKey);
    if (previous && JSON.stringify(previous)!==JSON.stringify(e)) {
      if (e.kind==='achievement'&&previous.title===e.title && (!e.timestamp||!previous.timestamp)) {
        if (e.timestamp) obs.set(e.sourceKey,e);
      } else fail('These entries use the same evidence ID with different details. Keep the original, or restore the alternate export in a fresh session.');
    } else if (!previous) obs.set(e.sourceKey,e);
  }
  for (const raw of incoming.reviews) {
    if (!plain(raw)||!allowedKeys(raw,['observationKey','lane','role','action','next'])) fail('Unexpected review fields.');
    const r=makeReview(raw);
    if (obs.get(r.observationKey)?.kind!=='clip') fail('Every practice review must reference a clip in this passport.');
    const key=identity([r.observationKey,r.lane,r.role]);
    if (reviews.has(key)&&JSON.stringify(reviews.get(key))!==JSON.stringify(r)) fail('A review already exists for this clip, focus and reviewer role with different notes. Choose a new clip or compare the existing review.');
    reviews.set(key,r);
  }
  if (obs.size>MAX_OBSERVATIONS || reviews.size>MAX_REVIEWS) fail('This passport exceeds its entry limit.');
  const next={schema:SCHEMA,observations:[...obs.values()],reviews:[...reviews.values()]};
  // Keep every supported export restorable by the browser's size-bounded importer.
  if (new TextEncoder().encode(JSON.stringify(next,null,2)).length+1>8*1024*1024) fail('This passport exceeds the 8 MiB export limit.');
  return next;
}
export const packet = (observations=[],reviews=[]) => ({schema:SCHEMA, observations,reviews});
