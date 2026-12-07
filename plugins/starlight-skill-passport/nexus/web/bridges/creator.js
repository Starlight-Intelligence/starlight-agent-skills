/* Local projection of GenCreator's sourceSnapshotReceipt() wire format. */
(function install(root) {
  'use strict';

  const kinds = new Set(['document', 'book', 'article', 'transcript', 'audio', 'video', 'conversation', 'research']);
  const digest = /^sha256:[a-f0-9]{64}$/;
  const acceptedOrigins = new Set(['https://gencreator.ai', 'https://www.gencreator.ai']);

  function showcaseLink(value) {
    if (typeof value !== 'string' || value.length > 512 || /[\\\s%]/u.test(value)) return null;
    let url;
    try { url = new URL(value); } catch { return null; }
    if (!acceptedOrigins.has(url.origin) || url.username || url.password || url.search || url.hash) return null;
    const match = /^\/showcase\/([a-z0-9][a-z0-9-]{0,99})\/?$/.exec(url.pathname);
    return match ? 'https://gencreator.ai/showcase/' + match[1] : null;
  }

  function reference(receipt, consent) {
    if (consent?.allowGenCreator !== true) throw new Error('Confirm saving this GenCreator reference to your local passport.');
    const source = receipt?.source;
    const body = receipt?.body;
    if (receipt?.schemaVersion !== 'source-snapshot.v1' || !source || !body ||
        'content' in Object(body) || 'createdBy' in receipt || !Array.isArray(receipt.spans) ||
        !receipt.spans.length || receipt.spans.some(span => !span || 'text' in Object(span))) {
      throw new Error('Choose one GenCreator source snapshot metadata receipt without source text.');
    }
    if (typeof source.checksum !== 'string' || source.checksum.length !== 71 || !digest.test(source.checksum) ||
        body.digest !== source.checksum || body.format !== 'text/plain' || body.offsetEncoding !== 'utf-16-code-unit' ||
        !Number.isSafeInteger(body.characterLength) || body.characterLength <= 0 || body.characterLength > 1_000_000 ||
        !kinds.has(source.kind) || !source.rights || typeof source.id !== 'string' || !source.id ||
        typeof receipt.workspaceId !== 'string' || !receipt.workspaceId || source.capturedAt !== receipt.createdAt ||
        !Number.isFinite(Date.parse(receipt.createdAt))) {
      throw new Error('This receipt has invalid GenCreator source metadata.');
    }
    let end = 0;
    for (const span of receipt.spans) {
      if (span.sourceId !== source.id || span.sourceChecksum !== source.checksum || !digest.test(span.textDigest) ||
          span.startOffset !== end || !Number.isSafeInteger(span.endOffset) || span.endOffset <= end ||
          span.endOffset > body.characterLength) throw new Error('This receipt has inconsistent source spans.');
      end = span.endOffset;
    }
    if (end !== body.characterLength) throw new Error('This receipt has incomplete source spans.');
    if (typeof source.title !== 'string' || !source.title.trim() || source.title.length > 500 ||
        /[\p{Cc}\p{Bidi_Control}]/u.test(source.title)) throw new Error('This receipt needs a readable source title.');
    const title = source.title.trim();
    // The source ID, tenant, spans and rights remain in their originating workspace.
    // The fingerprint labels a content revision; imported receipts cannot attest authorship or XP.
    return {provider: 'gencreator', kind: source.kind, title: title.length <= 320 ? title :
      title.slice(0, 319).replace(/[\uD800-\uDBFF]$/u, '') + '…',
      externalId: source.checksum, url: showcaseLink(source.uri)};
  }

  const api = Object.freeze({reference});
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NexusCreator = api;
})(globalThis);
