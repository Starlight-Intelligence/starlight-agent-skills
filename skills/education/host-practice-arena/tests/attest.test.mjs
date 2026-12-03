import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {readFile, mkdtemp, writeFile, stat, rm} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createReceipt} from '../references/web/engine.mjs';
import {makeSubmission} from '../references/web/board.mjs';
import {signStandings, verifyStandings} from '../references/web/attest.mjs';

const packFile = fileURLToPath(new URL('../references/web/business-pilot-v1.json', import.meta.url));
const cli = fileURLToPath(new URL('../references/web/attest.mjs', import.meta.url));
const pack = JSON.parse(await readFile(packFile,'utf8'));
const event='repair-cup';
const {privateKey,publicKey}=generateKeyPairSync('ed25519',{privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}});
async function entry(alias,publish) {
  const r=await createReceipt(pack,{mode:'human',choices:['desk','concierge','matched-pilot'],claim:'private-claim'});
  return makeSubmission(pack,event,alias,r,publish);
}

test('a host signs only the recomputed public subset; an independently supplied key validates it', async()=>{
  const rows=await Promise.all([entry('pilot-000000000001',false),entry('pilot-000000000002',true)]);
  const signed=await signStandings(pack,event,rows,privateKey);
  const proof=await verifyStandings(pack,event,signed,publicKey);
  assert.equal(proof.verified,true);
  assert.equal(proof.count,1);
  assert(!JSON.stringify(signed).includes('private-claim'));
  assert(!JSON.stringify(signed).includes(rows[0].alias));
  assert.deepEqual(await signStandings(pack,event,rows.reverse(),privateKey),signed);
});

test('a changed standing, injected field, another event, pack or host key fails verification', async()=>{
  const signed=await signStandings(pack,event,[await entry('pilot-000000000001',true)],privateKey);
  const tampered=structuredClone(signed);
  tampered.board.standings[0].points--;
  await assert.rejects(verifyStandings(pack,event,tampered,publicKey),/signature/);
  const extra=structuredClone(signed);
  extra.board.standings[0].privateClaim='x';
  await assert.rejects(verifyStandings(pack,event,extra,publicKey),/attestation/);
  await assert.rejects(verifyStandings(pack,'another',signed,publicKey),/Event/);
  await assert.rejects(verifyStandings({...pack,title:'Elsewhere'},event,signed,publicKey),/pack/);
  const other=generateKeyPairSync('ed25519').publicKey.export({type:'spki',format:'pem'});
  await assert.rejects(verifyStandings(pack,event,signed,other),/host key/);
});

test('CLI creates a new private key once, signs selected entrants and verifies the published file', async()=>{
  const temp=await mkdtemp(join(tmpdir(),'starlight-attest-'));
  try {
    const keys=join(temp,'keys'), share=join(temp,'share.json'), input=join(temp,'input.json');
    const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
    assert.equal(run('keygen',keys).status,0);
    assert.notEqual(run('keygen',keys).status,0);
    if(process.platform!=='win32') assert.equal((await stat(join(keys,'private.pem'))).mode & 0o777,0o600);
    await writeFile(input,JSON.stringify(await entry('pilot-000000000001',true)));
    const result=run('sign',packFile,event,join(keys,'private.pem'),input);
    assert.equal(result.status,0,result.stderr);
    await writeFile(share,result.stdout);
    const proof=run('verify',packFile,event,join(keys,'public.pem'),share);
    assert.equal(proof.status,0,proof.stderr);
    assert.equal(JSON.parse(proof.stdout).verified,true);
  } finally {await rm(temp,{recursive:true,force:true});}
});
