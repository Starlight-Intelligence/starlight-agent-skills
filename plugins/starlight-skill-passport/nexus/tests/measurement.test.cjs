const {test} = require('node:test');
const assert = require('node:assert/strict');
const {report} = require('../web/bridges/measurement.js');
const subject = 'private-owner-name';
const view = {
  schemaVersion:'starlight.nexus.v1', identity:{id:subject, name:subject},
  achievements:[], artifacts:[], events:[]
};
function passport(overrides={}) { return {view:() => ({...view, ...overrides})}; }
const obs = {
  schema:'observatory.summary.v1',
  privacy:{promptsIncluded:false, repoNamesIncluded:false, claimQuotesIncluded:false, demo:false},
  generatedAt:'2026-12-04T10:00:00Z', window:{hours:24,from:'2026-12-03T10:00:00Z',to:'2026-12-04T10:00:00Z'}, sources:[{id:'private-file', freshness:'ok', degraded:false}],
  totals:{sessions:7, humanPrompts:94, tokens:12345}
};

test('exposure, seed and synthetic acceptance never count as independent human or agent adoption', () => {
  const value = report(passport({events:Array(25).fill({type:'profile_opened'})}), {performance:null});
  assert.equal(value.profileExposure.openEvents, 25);
  assert.deepEqual(value.adoption, {independentHumans:null, independentAgents:null});
  assert.equal(value.currentArtifacts.distinct, 0);
  assert.equal(value.modelExpenditure, null);
  assert.equal(value.commercialConversion, null);
});
test('accepted domain/evidence and artifact grades are distinct; export excludes identifiers', () => {
  const game = {domain:'gaming', actorId:subject, id:'private-mission', evidence:'local-replay'};
  const creative = {...game, domain:'creative', id:'private-design-review', evidence:'kernel-verified'};
  const artifact = {id:'private-repo', title:subject, evidence:'user-declared'};
  const value = report(passport({achievements:[game,game,{...creative,evidence:'user-declared'},creative,{...game,actorId:'other',id:'wrong'}],
    artifacts:[artifact,{...artifact,evidence:'provider-verified'}]}), {observatory:obs,performance:null});
  assert.equal(value.acceptedOutcomes.total, 2);
  assert.equal(value.acceptedOutcomes.byDomainAndEvidence.gaming['local-replay'], 1);
  assert.equal(value.creativeQuality.reviewerAcceptedProductions, 1);
  assert.equal(value.currentArtifacts.byEvidence['provider-verified'], 1);
  assert.equal(value.currentArtifacts.distinct, 1);
  assert.equal(value.creativeQuality.independentQualityScore,null);
  assert.doesNotMatch(JSON.stringify(value), /private-/);
});
test('Observatory totals stay separate; demo, degraded and stale aggregate values are withheld', () => {
  const run = observatory => report(passport(), {observatory,performance:null});
  assert.deepEqual(run(obs).observatory.totals, obs.totals);
  assert.equal(run(obs).modelExpenditure, null);
  assert.equal(run({...obs,privacy:{...obs.privacy,demo:true}}).observatory.totals, null);
  for (const source of [{freshness:'expired',degraded:false}, {freshness:'ok',degraded:true}, {freshness:'stale'}, {}]) {
    assert.equal(run({...obs,sources:[source]}).observatory.totals,null);
  }
  assert.throws(() => run({...obs,privacy:{...obs.privacy,promptsIncluded:true}}));
  assert.throws(() => run({...obs,totals:{sessions:0,humanPrompts:0,tokens:-3}}));
});
test('browser timing is scoped to the current navigation and omits page URL', () => {
  const perf={getEntriesByType:()=>[{name:'private-url',domContentLoadedEventEnd:18.4,loadEventEnd:0}]};
  const value = report(passport(),{performance:perf});
  assert.deepEqual(value.performance,{scope:'current-browser-navigation',domContentLoadedMs:18,loadMs:null});
  assert.equal(report(passport(),{performance:{getEntriesByType:()=>[]}}).performance,null);
});
