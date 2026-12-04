import test from 'node:test';
import assert from 'node:assert/strict';
import {createSession, respond, exportSession, restoreSession, setAssumption, exportBrief} from '../logic/coach.mjs';

const say=(messages)=>messages.reduce((session,m)=>respond(session,m),createSession());
const last=s=>s.turns.at(-1);
const card=(s,type)=>last(s).cards.find(c=>c.type===type);

test('an arbitrary authored idea and subsequent operational detail survive in the brief',()=>{
  const s=say(['I want to sell a repair subscription to Utrecht ceramics studios',
    'The studio manager signs off and currently sends invoices by text.',
    'Show my pilot brief']);
  assert.match(s.goal,/Utrecht ceramics studios/);
  assert.match(s.turns[1].reply,/who makes the decision/);
  assert.match(exportBrief(s),/manager signs off/);
  assert.equal(card(s,'brief').notes.length,1);
  assert.deepEqual(s.assumptions,{});
});
test('five independently entered assumptions drive actual economics and a revision',()=>{
  const base=say(['Price €90 per order, variable cost €30 per order, setup €120, 8 orders, and budget €500']);
  const initial=card(base,'economics');
  assert.equal(initial.contributionCents,6000);
  assert.equal(initial.forecastCents,36000);
  assert.equal(initial.requiredCashCents,36000);
  assert.equal(initial.remainingCents,14000);
  const updated=respond(base,'Change the price to €110 per order');
  assert.equal(card(updated,'economics').forecastCents,52000);
  assert.deepEqual(card(updated,'revision').changes,[{field:'priceCents',before:9000,after:11000}]);
  assert.equal(base.assumptions.priceCents,9000);
});
test('international currency formatting and editable fields share the same replay path',()=>{
  const s=say(['Budget €1.500,50; prijs 12,50 EUR, kostprijs €4,25 en 5 units',
    'setup €0']);
  assert.equal(s.assumptions.budgetCents,150050);
  assert.equal(card(s,'economics').forecastCents,4125);
  assert.equal(setAssumption(s,'priceCents','25,75').assumptions.priceCents,2575);
  assert.deepEqual(restoreSession(JSON.stringify(exportSession(s))),s);
  assert.equal(say(['Budget 1,500.25 EUR']).assumptions.budgetCents,150025);
  assert.equal(say(['Budget 1 500,50 EUR']).assumptions.budgetCents,150050);
  assert.throws(()=>setAssumption(s,'units','1.5'));
});
test('missing, non-euro, ambiguous, negative and period-sensitive inputs stay out of the forecast',()=>{
  const absent=say(['Price €45, 2 orders']);
  assert.equal(card(absent,'economics').forecastCents,null);
  assert.equal(card(absent,'economics').requiredCashCents,null);
  for (const input of ['budget €1,200','price €10 or €30','budget USD 40',
    'our monthly cost is €50','unit cost is -€10','Setup €-8','we spent €8']) {
    const s=say([input]);
    assert.deepEqual(s.assumptions,{});
    assert.ok(card(s,'clarification'),input);
  }
  assert.deepEqual(say(['I have 5 years to plan this']).assumptions,{});
  assert.deepEqual(say(['4 units at €9 each']).assumptions,{units:4,priceCents:900});
});
test('economics follow-up identifies a cash shortfall, a unit loss, or a missing setup',()=>{
  const short=say(['Budget €2, price €20, cost €5, units 3, setup €1']);
  assert.equal(card(short,'economics').remainingCents,-1400);
  assert.match(last(short).reply,/exceeds your cash budget/);
  assert.match(last(say(['price €5, cost €10'])).reply,/as much cash/);
  assert.equal(card(say(['units 3, price €25, cost €5']),'economics').forecastCents,null);
});
test('a real experiment can be entered across turns and a new goal resets its numerical context',()=>{
  const a=say(['Build a tune library for local choirs','Budget €100',
    'Test whether choirs renew; measure: renewals','threshold: 3 choirs']);
  assert.equal(a.experiment.hypothesis,'choirs renew');
  assert.equal(a.experiment.measure,'renewals');
  assert.equal(a.experiment.threshold,'3 choirs');
  const b=respond(a,'New goal: help sound engineers stage a concert');
  assert.equal(b.goal,'help sound engineers stage a concert');
  assert.deepEqual(b.assumptions,{});
  assert.equal(b.experiment,null);
});
test('plain text only, bounded log, replay does not trust foreign numeric state or HTML',()=>{
  const s=say(['I want to print <script> on ceramic bowls']);
  assert.equal(typeof last(s).reply,'string');
  assert.ok(!('html' in last(s)));
  assert.throws(()=>respond(s,'\u0000'));
  assert.throws(()=>respond(s,'x'.repeat(1801)));
  assert.throws(()=>restoreSession({...exportSession(s),assumptions:{budgetCents:100}}));
  assert.throws(()=>restoreSession({schema:'starlight.coach.v1',messages:Array(41).fill('hello')}));
  assert.deepEqual(say(['price €0','actually make it €15']).assumptions,{priceCents:1500});
});
