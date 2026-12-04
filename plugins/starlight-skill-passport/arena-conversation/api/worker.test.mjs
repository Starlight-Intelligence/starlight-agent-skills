import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker,{MODEL,shapeAnswer} from './worker.mjs';

const edge = 'https://starlight-skill-passport.frankxai.workers.dev';
const vercel = 'https://starlight-skill-passport.vercel.app';
const output = {reply:'How will the crews return the cups?',cardKind:'none',cardTitle:'',cardItems:[]};
function makeEnvironment(options={}) {
  const calls={ai:[],clients:[],sites:[],reservations:0};
  return {calls,env:{
    ASSETS:{fetch:async()=>new Response('static asset')},
    ARENA_USAGE:{prepare:query=>({first:async()=>{
      assert.match(query,/WHERE used<100 RETURNING used/);
      if(options.counterOffline) throw new Error('offline');
      calls.reservations++;
      return calls.reservations <= (options.allowance ?? 100) ? {used:calls.reservations} : null;
    }})},
    AI:{run:async (model,prompt)=>{calls.ai.push({model,prompt});if(options.error)throw new Error('private details');return {response:options.output??output};}},
    ARENA_LIMIT:{limit:async({key})=>{calls.clients.push(key);return {success:options.client!==false};}},
    ARENA_SITE_LIMIT:{limit:async({key})=>{calls.sites.push(key);return {success:options.site!==false};}}
  }};
}
function request(body,settings={}) {
  return new Request(edge+'/api/arena-coach',{method:'POST',headers:{Origin:vercel,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.9',...settings.headers},body:typeof body==='string'?body:JSON.stringify(body)});
}
test('requires explicit consent, correct types and minimal context before inference',async()=>{
  const {calls,env}=makeEnvironment();
  for(const body of [{message:'hi'},{consent:false,message:'hi'},{consent:true,message:' '},{consent:true,message:'x'.repeat(1801)},{consent:true,message:'hi',extra:1},{consent:true,message:'hi',context:{previous:'x'.repeat(501)}},{consent:true,message:'hi',context:{unrelated:'secret'}}]){
    assert.equal((await worker.fetch(request(body),env)).status,400);
  }
  assert.equal((await worker.fetch(request('[]'),env)).status,400);
  assert.equal((await worker.fetch(request('{broken'),env)).status,400);
  assert.equal(calls.ai.length,0); assert.equal(calls.clients.length,0);
});
test('rejects oversized bytes, wrong media type and disallowed origins',async()=>{
  const {calls,env}=makeEnvironment();
  assert.equal((await worker.fetch(request('x'.repeat(13000)),env)).status,413);
  assert.equal((await worker.fetch(request('{}',{headers:{'Content-Length':'13000'}}),env)).status,413);
  assert.equal((await worker.fetch(request('{}',{headers:{'Content-Type':'text/plain'}}),env)).status,415);
  const refused=await worker.fetch(request('{}',{headers:{Origin:'https://unrelated.example'}}),env);
  assert.equal(refused.status,403);assert.equal(refused.headers.has('access-control-allow-origin'),false);
  assert.equal(calls.ai.length,0);
});
test('serves static paths and handles scoped native/Vercel origins and preflight',async()=>{
  const {calls,env}=makeEnvironment();
  const asset=await worker.fetch(new Request(edge+'/gaming/'),env);
  assert.equal(await asset.text(),'static asset');
  for(const origin of [edge,vercel]) {
    const pre=await worker.fetch(new Request(edge+'/api/arena-coach',{method:'OPTIONS',headers:{Origin:origin}}),env);
    assert.equal(pre.status,204);assert.equal(pre.headers.get('access-control-allow-origin'),origin);
  }
  assert.equal((await worker.fetch(new Request(edge+'/api/arena-coach',{headers:{Origin:edge}}),env)).status,405);
  assert.equal(calls.ai.length,0);
});
test('sends only consented bounded fields and returns a real-provider-tagged typed card',async()=>{
  const {calls,env}=makeEnvironment({output:{reply:'Time the load-in through the door.',cardKind:'experiment',cardTitle:'Riser test',cardItems:['Record setup time','Check clear width']}});
  const data={consent:true,message:'  Our choir shares risers.  ',context:{goal:'Quicker load-in',previous:'The venue has one door.'}};
  const answer=await worker.fetch(request(data,{headers:{Cookie:'private-cookie'}}),env);
  assert.equal(answer.status,200);assert.equal(answer.headers.get('cache-control'),'no-store');
  assert.deepEqual((await answer.json()).card,{kind:'experiment',title:'Riser test',items:['Record setup time','Check clear width']});
  const sent=calls.ai[0];assert.equal(sent.model,MODEL);assert.equal(sent.prompt.max_tokens,350);
  assert.equal(sent.prompt.response_format.type,'json_schema');
  assert.deepEqual(JSON.parse(sent.prompt.messages[1].content),{message:'Our choir shares risers.',context:data.context});
  assert.match(calls.clients[0],/^[a-f0-9]{64}$/);assert.deepEqual(calls.sites,['arena-chat-v1']);
  assert.equal(shapeAnswer({response:JSON.stringify(output)}).card,undefined);
});
test('both limits and missing configuration fail closed; upstream errors disclose no input',async()=>{
  for(const options of [{client:false},{site:false}]) {
    const {calls,env}=makeEnvironment(options);
    const res=await worker.fetch(request({consent:true,message:'Our test.'}),env);
    assert.equal(res.status,429);assert.equal(res.headers.get('retry-after'),'60');assert.equal(calls.ai.length,0);
  }
  const {env}=makeEnvironment({error:true});
  const failed=await worker.fetch(request({consent:true,message:'Field data.'}),env);
  assert.equal(failed.status,502);assert.doesNotMatch(await failed.text(),/private details|Field data/);
  delete env.ARENA_SITE_LIMIT;
  assert.equal((await worker.fetch(request({consent:true,message:'test'}),env)).status,503);
});
test('rejects unrecognized component types, excess generated strings and unsolicited actions',()=>{
  assert.throws(()=>shapeAnswer({response:{...output,cardKind:'html'}}));
  assert.throws(()=>shapeAnswer({response:{...output,reply:'x'.repeat(2000)}}));
  assert.throws(()=>shapeAnswer({response:{...output,action:'publish'}}));
  assert.throws(()=>shapeAnswer({response:{...output,cardKind:'experiment',cardTitle:'test',cardItems:[]}}));
});

test('daily reservations are mandatory, shared and consumed before any inference',async()=>{
  const {calls,env}=makeEnvironment({allowance:2});
  const results=await Promise.all([1,2,3].map(i=>worker.fetch(request({consent:true,message:'Trial '+i}),env)));
  assert.deepEqual(results.map(r=>r.status).sort(),[200,200,429]);
  assert.equal(calls.ai.length,2);
  const exhausted=results.find(r=>r.status===429);
  assert.ok(Number(exhausted.headers.get('retry-after'))>=1 && Number(exhausted.headers.get('retry-after'))<=86400);
  const unavailable=makeEnvironment({counterOffline:true});
  assert.equal((await worker.fetch(request({consent:true,message:'Trial'}),unavailable.env)).status,503);
  assert.equal(unavailable.calls.ai.length,0);
});
