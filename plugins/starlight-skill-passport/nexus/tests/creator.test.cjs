'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const test = require('node:test');
const {reference} = require('../web/bridges/creator.js');

const approved = {allowGenCreator: true};
const capturedAt = '2026-08-27T01:00:00.000Z';
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
// Canonical wire source: frankxai/gencreator.ai@6f9af000, lib/source-snapshot-contract.ts
// sourceSnapshotReceipt() + tests/unit/source-snapshot-contract.test.ts, durable receipt case.
function receipt() {
  const original = 'Private source text remains in the source snapshot table.';
  const checksum = 'sha256:' + sha(original);
  const id = 'source-frank-keynote';
  return {
    schemaVersion: 'source-snapshot.v1',
    workspaceId: 'workspace-frank',
    source: {
      id, kind: 'transcript', title: 'The generative creator keynote',
      checksum, capturedAt, rights: {
        basis: 'owned', allowedUses: ['retrieve', 'quote', 'derive_text', 'prepare_distribution'],
        territories: ['worldwide'], effectiveAt: '2026-08-20T01:00:00.000Z', expiresAt: null,
        subjectConsentGrants: [], supplementalLicense: null,
      },
    },
    spans: [{
      id: 'span-' + sha(id + ':' + checksum + ':0:' + original.length).slice(0, 24),
      sourceId: id, sourceChecksum: checksum, startOffset: 0, endOffset: original.length, textDigest: checksum,
    }],
    body: {format: 'text/plain', digest: checksum, offsetEncoding: 'utf-16-code-unit', characterLength: original.length},
    createdAt: capturedAt,
  };
}

test('projects only explicitly selected revision metadata', () => {
  const raw = receipt();
  assert.deepEqual(reference(raw, approved), {
    provider: 'gencreator', kind: 'transcript', title: raw.source.title,
    url: null, externalId: raw.source.checksum,
  });
});

test('workspace membership and consent written into a file cannot authorize the import', () => {
  const raw = {...receipt(), allowGenCreator: true, consent: approved};
  for (const consent of [undefined, {}, {allowGenCreator: false}]) {
    assert.throws(() => reference(raw, consent), /Confirm/);
  }
});

test('rejects full, unbound or inconsistent snapshots', () => {
  for (const mutate of [
    raw => {raw.body.content = 'private';},
    raw => {raw.spans[0].text = 'private';},
    raw => {raw.createdBy = 'private-agent-id';},
    raw => {raw.body.digest = 'sha256:' + 'b'.repeat(64);},
    raw => {raw.spans[0].sourceId = 'another-source';},
    raw => {raw.spans[0].endOffset -= 1;},
    raw => {raw.source.title = 'control\u202Etitle';},
  ]) {
    const raw = receipt();
    mutate(raw);
    assert.throws(() => reference(raw, approved));
  }
});

test('exposes only HTTPS public showcase URLs with a plain slug', () => {
  const raw = receipt();
  raw.source.uri = 'https://www.gencreator.ai/showcase/field-notes/';
  assert.equal(reference(raw, approved).url, 'https://gencreator.ai/showcase/field-notes');
  for (const uri of [
    'https://gencreator.ai/workspaces/private-id', 'https://gencreator.ai/showcase/field?token=secret',
    'https://gencreator.ai/showcase/field#secret', 'https://gencreator.ai.invalid/showcase/field',
    'https://secret@gencreator.ai/showcase/field', 'https://gencreator.ai:4430/showcase/field',
    'http://gencreator.ai/showcase/field', 'https://gencreator.ai/showcase/%2Fsecret',
    'https://other-creator.test/field',
  ]) {
    raw.source.uri = uri;
    assert.equal(reference(raw, approved).url, null);
  }
});
