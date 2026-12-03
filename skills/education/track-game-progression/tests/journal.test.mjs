import test from 'node:test';
import assert from 'node:assert/strict';
const {empty,makeClip,makeDrillResult,makeReview,merge,packet}=await import(
  process.env.JOURNAL_MODULE ?? new URL('../references/web/journal.mjs',import.meta.url)
);

const receipt={source:'skyrim',kind:'character-level',title:'Skyrim character level',value:27,sourceKey:'skyrim:character-level:27'};
const skill={source:'skyrim',kind:'skill-level',title:'Smithing',value:42,sourceKey:'skyrim:skill-level:smithing:42'};
const steam={source:'steam',kind:'achievement',title:'First climb',sourceKey:'steam:app:1234:first'};
const clip={source:'xbox',title:'Tapped on the first cue',game:'Synthetic game',url:'https://example.org/replays/123',start:1,end:4};
const score={drillId:'signal-watch',version:1,runId:'4ffbffe4-bc61-4c38-98dd-638904edde67',hits:2,omissions:1,falseStarts:0,correctHolds:3,medianLatencyMs:300};
const check=(...rows)=>merge(empty(),packet(rows));

test('Skyrim rank, title and declared identifier must agree',()=>{
  assert.equal(check(receipt,skill).observations.length,2);
  for (const row of [{...receipt,value:0},{...receipt,value:28},{...skill,value:41},{...skill,title:'Timing'},{...skill,sourceKey:'skyrim:skill-level:timing:42'}]) assert.throws(()=>check(row));
});
test('a duplicate Steam receipt may acquire one canonical unlock time',()=>{
  const timestamp='2024-01-01T00:00:00.000Z';
  assert.deepEqual(check(steam,{...steam,timestamp},steam).observations,[{...steam,timestamp}]);
  for (const value of ['2024-02-31T00:00:00.000Z','1970-01-01T00:00:00.000Z','2024-01-01T00:00:00.500Z','2400-01-01T00:00:00.000Z']) assert.throws(()=>check({...steam,timestamp:value}));
  assert.throws(()=>check({...steam,timestamp},{...steam,timestamp:'2024-12-01T00:00:00.000Z'}));
});
test('clip identity is reproducible and rejects alternate claims or private fields',()=>{
  const row=makeClip(clip);
  assert.deepEqual(check(row,row).observations,[row]);
  assert.throws(()=>check(row,{...row,title:'Different action'}));
  assert.throws(()=>check({...row,filename:'secret.mp4'}));
  assert.throws(()=>makeClip({...clip,url:'javascript:alert(1)'}));
  assert.throws(()=>makeClip({...clip,url:'https://example.org/123?token=secret'}));
  assert.throws(()=>makeClip({...clip,url:null,digest:['a'.repeat(64)]}));
});
test('review conflicts roll back and milestones cannot be promoted to practice',()=>{
  const row=makeClip(clip);
  const review=makeReview({observationKey:row.sourceKey,lane:'timing',role:'player',action:'Tapped on cue',next:'Repeat at same speed'});
  const journal=merge(empty(),packet([row],[review]));
  const original=JSON.stringify(journal);
  assert.deepEqual(merge(journal,packet([row],[review])),journal);
  assert.throws(()=>merge(journal,packet([skill],[{...review,action:'Changed'}])));
  assert.equal(JSON.stringify(journal),original);
  assert.throws(()=>merge(empty(),packet([receipt],[{...review,observationKey:receipt.sourceKey}])));
  assert.throws(()=>merge(empty(),{...packet([row]),platformAuth:'signed'}));
});
test('quest score has bounded totals, stable run ID, no review or identity by implication',()=>{
  const result=makeDrillResult(score);
  assert.deepEqual(check(result,result).observations,[result]);
  assert.deepEqual(check(result).reviews,[]);
  assert.throws(()=>check({...result,sourceKey:'starlight:fake'}));
  assert.throws(()=>check({...result,hits:4}));
  assert.throws(()=>check({...result,cueHistory:[]}));
  assert.throws(()=>makeDrillResult({...score,hits:0,omissions:3}));
});
