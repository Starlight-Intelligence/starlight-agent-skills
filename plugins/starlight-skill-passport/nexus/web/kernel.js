/* Offline reader of starlight.receipt.v1. Trust is set by the host, never by an import. */
(function (root) {
  'use strict';
  const utf8 = new TextEncoder();
  const domains = new Set(['engineering', 'education', 'creative']);
  const bindings = ['artifactSha', 'targetSha', 'contractId', 'evaluatorVersion', 'policyVersion'];
  function canonical(value) {
    if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
    if (value && typeof value === 'object') {
      return '{' + Object.keys(value).sort().map((k) => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
    }
    return JSON.stringify(value);
  }
  async function digest(value) {
    const data = await crypto.subtle.digest('SHA-256', utf8.encode(canonical(value)));
    return Array.from(new Uint8Array(data), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  function createVerifier(grants) {
    // A grant is installed out of band by the host for one subject, task and immutable artifact.
    const policies = structuredClone(grants);
    return async function verify(receipt, actorId) {
      if (!receipt || receipt.schema !== 'starlight.receipt.v1' || receipt.verdict !== 'accept' ||
          !actorId || typeof receipt.signature !== 'string' || typeof receipt.taskId !== 'string') {
        throw new Error('Choose an accepted Kernel receipt.');
      }
      const { signature, ...body } = receipt;
      const matches = policies.filter(p => p.actorId === actorId && p.taskId === body.taskId &&
        p.keyId === body.keyId && domains.has(p.domain) && p.title &&
        bindings.every(k => typeof p[k] === 'string' && p[k].length && p[k] === body[k]));
      if (matches.length !== 1) throw new Error('No trusted assessment matches this passport, task and artifact.');
      const [policy] = matches;
      if (!Number.isFinite(Date.parse(body.issuedAt)) || body.evidence?.files !== undefined) {
        throw new Error('This receipt needs an external evidence review.');
      }
      if (!/^[A-Za-z0-9+/]{86}==$/.test(signature) ||
          !globalThis.crypto?.subtle || typeof policy.publicKey !== 'string' ||
          (await digest(policy.publicKey)).slice(0, 16) !== body.keyId) {
        throw new Error('The Kernel signature could not be verified.');
      }
      const der = policy.publicKey.replace('-----BEGIN PUBLIC KEY-----', '').replace('-----END PUBLIC KEY-----', '').replace(/\s/g, '');
      const bytes = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
      const key = await crypto.subtle.importKey('spki', bytes(der), 'Ed25519', false, ['verify']);
      if (btoa(atob(signature)) !== signature ||
          !await crypto.subtle.verify('Ed25519', key, bytes(signature), utf8.encode(canonical(body)))) {
        throw new Error('The Kernel signature could not be verified.');
      }
      // Re-issuing a receipt for the same assessed task must not multiply XP.
      const id = await digest([actorId, policy.domain, body.taskId, body.contractId]);
      return { id, domain: policy.domain, at: new Date(body.issuedAt).toISOString(),
        title: policy.title, capabilityId: policy.capabilityId, artifactSha: body.artifactSha };
    };
  }
  // This public edition has no institutional signing keys or assessment grants.
  const api = Object.freeze({verify: createVerifier([]), createVerifier});
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NexusKernel = api;
})(globalThis);
