const {test} = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const Kernel = require('../web/kernel.js');

test('verify a Kernel-compatible Ed25519 receipt against an independently installed subject and exact assessment', async () => {
  const pair = crypto.generateKeyPairSync('ed25519');
  const publicKey = pair.publicKey.export({type: 'spki', format: 'pem'});
  const keyId = crypto.createHash('sha256').update(JSON.stringify(publicKey)).digest('hex').slice(0, 16);
  const binding = {artifactSha: 'a'.repeat(40), targetSha: 'b'.repeat(40), contractId: 'practice.1',
    evaluatorVersion: 'judge.1', policyVersion: 'policy.1', taskId: 'task-123', keyId};
  const body = {...binding, schema: 'starlight.receipt.v1', verdict: 'accept', issuedAt: '2026-12-04T12:00:00Z'};
  const encode = obj => JSON.stringify(obj, Object.keys(obj).sort());
  const sign = obj => ({...obj, signature: crypto.sign(null, Buffer.from(encode(obj)), pair.privateKey).toString('base64')});
  const raw = sign(body);
  const grant = {...binding, actorId: 'actor:test', domain: 'education', capabilityId: 'practice', title: 'Reviewed practice', publicKey};
  const verify = Kernel.createVerifier([grant]);
  const verified = await verify(raw, grant.actorId);
  assert.equal(verified.domain, grant.domain);
  assert.equal(verified.id, (await verify(sign({...body, issuedAt: '2026-12-05T12:00:00Z'}), grant.actorId)).id);
  await assert.rejects(verify(raw, 'someone-else'));
  await assert.rejects(verify({...raw, issuedAt:'2026-12-05T12:00:00Z'}, grant.actorId));
  await assert.rejects(verify(sign({...body, policyVersion:'expired'}), grant.actorId));
  await assert.rejects(verify(sign({...body, verdict:'reject'}), grant.actorId));
  await assert.rejects(Kernel.verify({...raw, grants:[grant], publicKey}, grant.actorId));
});
