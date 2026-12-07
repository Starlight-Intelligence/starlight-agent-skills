/* Starlight Nexus local passport. Browser classic script and Node/CommonJS. */
(function (root, factory) {
  'use strict';
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Nexus = api;
})(globalThis, function (root) {
  'use strict';

  const VERSION = 'starlight.nexus.v1';
  const actorId = 'human:frank-riemer';
  const prefix = VERSION + ':' + actorId + ':';
  const identity = {
    id: actorId, type: 'human', name: 'Frank Riemer', title: 'Intelligence Architect',
    arcaneaName: 'The Architect', arcaneaId: 'character:arcanea:the-architect',
    verification: 'local-profile', visibility: 'private'
  };
  const member = (id, role) => ({id: 'agent:' + id, name: id.split('-').map(x => x[0].toUpperCase() + x.slice(1)).join(' '), role});
  const originalSwarm = {
    id: 'swarm:nexus:products-queen', type: 'swarm', ownerId: actorId, name: 'Products Queen',
    description: 'Builds digital products, templates and courses.', visibility: 'private',
    source: 'https://github.com/frankxai/agentic-ops/blob/aae2dbd6040769264409158e4ce2c46ded4391e9/docs/AGENT-STACK.md',
    members: [
      member('product-architect', 'Product architecture'), member('packager', 'Packaging'),
      member('pricer', 'Pricing'), member('launch-coordinator', 'Launch coordination')
    ]
  };
  const classifications = Object.freeze(['human', 'agent', 'swarm', 'game', 'character', 'capability', 'mission', 'achievement', 'resource', 'artifact', 'guild']);
  const policy = Object.freeze({
    gaming: {xp: 40, requirement: 'Completed legal expedition replay on this device', nodes: ['Gatecraft', 'Pathfinding', 'Expedition leadership']},
    engineering: {xp: 60, requirement: 'Accepted engineering outcome signed by a trusted independent verifier', nodes: ['Delivery', 'System design', 'Architecture']},
    education: {xp: 30, requirement: 'Accepted assessment signed by a trusted independent assessor', nodes: ['Application', 'Synthesis', 'Mastery']},
    creative: {xp: 45, requirement: 'Accepted production signed by a trusted independent reviewer', nodes: ['Production', 'Art direction', 'Creative direction']}
  });
  const catalog = {
    game: {id: 'game:arcanea:bellwater', type: 'game', name: 'The Bellwater Sluice'},
    mission: {id: 'arcanea.bellwater.sluice.v1', type: 'mission', gameId: 'game:arcanea:bellwater', name: 'Cross the sluice'},
    character: {id: identity.arcaneaId, type: 'character', represents: actorId, name: identity.arcaneaName, canonStatus: 'local-representation'},
    resources: [{id: 'bellwater.mana', type: 'resource', name: 'Mana'}, {id: 'bellwater.core', type: 'resource', name: 'Core'}]
  };
  // Only outcomes rechecked in this module instance enter the verified signed ledger.
  const checkedByStore = new WeakMap();
  const evidenceRank = {'user-declared': 0, 'connector-snapshot': 1, 'provider-verified': 2};
  const publicCommit = Object.freeze({
    repository: 'frankxai/skills', sha: 'a6231a92f834f84b9b941c6e16840d62fd5d561a',
    title: 'Merge pull request #19 from frankxai/agent/codex/skill-quality-evidence',
    date: '2026-11-26T09:54:31Z', retrievedAt: '2026-12-04',
    retrievedVia: 'GitHub MCP fetch_commit', repositoryId: 1287784968,
    url: 'https://github.com/frankxai/skills/commit/a6231a92f834f84b9b941c6e16840d62fd5d561a'
  });
  const recordable = new Set(['profile_opened', 'mode_arcanea', 'mode_starlight', 'expedition_started', 'portfolio_opened', 'swarm_opened']);
  const knownProviders = {
    suno: ['suno.com'], figma: ['figma.com', 'www.figma.com'], canva: ['canva.com', 'www.canva.com'],
    chatgpt: ['chatgpt.com'], steam: ['steamcommunity.com', 'www.steamcommunity.com'],
    gencreator: ['gencreator.ai'], higgsfield: ['higgsfield.ai', 'www.higgsfield.ai'], github: ['github.com']
  };
  const clone = value => JSON.parse(JSON.stringify(value));
  const now = () => new Date().toISOString();
  function uuid() {
    if (root.crypto?.randomUUID) return root.crypto.randomUUID();
    const bytes = root.crypto.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, x => x.toString(16).padStart(2, '0')).join('');
  }
  function bounded(value, max, field, optional = false) {
    if (optional && (value == null || value === '')) return '';
    if (typeof value !== 'string' || !value.trim() || value.length > max || /[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/u.test(value)) {
      throw new Error('Invalid ' + field + '.');
    }
    return value.trim();
  }
  function date(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT/.test(value) || !Number.isFinite(Date.parse(value))) throw new Error('Invalid source timestamp.');
    return new Date(value).toISOString();
  }
  function urlFor(value, hosts) {
    let url;
    try { url = new URL(value); } catch { throw new Error('A valid provider URL is required.'); }
    if (url.protocol !== 'https:' || !hosts.includes(url.hostname) || url.port || url.username || url.password || url.search || url.hash) {
      throw new Error('Use a clean HTTPS provider URL without tokens or query parameters.');
    }
    return url;
  }
  function commitReference(value) {
    const url = urlFor(value, ['github.com']);
    const match = /^\/([a-zA-Z0-9-]{1,39})\/([\w.-]{1,100})\/commit\/([a-f0-9]{40})\/?$/i.exec(url.pathname);
    if (!match) throw new Error('Paste a GitHub commit URL containing the full 40-character SHA.');
    const repository = (match[1] + '/' + match[2]).toLowerCase();
    const sha = match[3].toLowerCase();
    return {repository, sha, url: 'https://github.com/' + repository + '/commit/' + sha};
  }
  function fromGitHub(raw, expected) {
    if (!raw || typeof raw !== 'object') throw new Error('Select one GitHub commit.');
    const ref = commitReference(raw.html_url);
    if (raw.sha !== ref.sha || (expected && (ref.repository !== expected.repository || ref.sha !== expected.sha))) {
      throw new Error('Returned commit does not match the requested source.');
    }
    const line = String(raw.commit?.message || '').split(/\r?\n/)[0].slice(0, 320);
    return {...ref, title: bounded(line, 320, 'commit title'), date: date(raw.commit?.committer?.date || raw.commit?.author?.date)};
  }
  function commitArtifact(commit, evidence, retrievedVia, capturedAt) {
    return {
      id: 'artifact:github:' + commit.repository + ':' + commit.sha, type: 'artifact', kind: 'commit',
      provider: 'github', title: commit.title, url: commit.url, externalId: commit.sha,
      source: {repository: commit.repository, revision: commit.sha, occurredAt: date(commit.date), capturedAt, retrievedVia},
      evidence, visibility: 'private', license: 'Unspecified', ownership: 'unverified',
      ownerAttribution: null, rights: {mode: 'metadata-reference', redistribute: false, commercialUse: 'unknown'},
      holderId: actorId
    };
  }
  const sunoSnapshot = Object.freeze({
    provider:'suno', kind:'audio', externalId:'1346ee88-26d9-4d48-9178-60d604576b27', title:'Stay A Little',
    url:'https://suno.com/song/1346ee88-26d9-4d48-9178-60d604576b27', ownerAttribution:'@frankx',
    sourceCreatedAt:'2026-11-30T23:56:40.624Z', sourceVisibility:'public'
  });
  function fromReference(raw) {
    if (raw.schemaVersion !== 'nexus.artifact-import.v1') throw new Error('Unsupported import format.');
    const provider = raw.provider;
    if (!Object.hasOwn(knownProviders, provider)) throw new Error('Unsupported provider.');
    if (provider === 'github') throw new Error('Use a GitHub commit URL or its official JSON response.');
    const url = raw.url ? urlFor(raw.url, knownProviders[provider]) : null;
    const externalId = raw.externalId ? bounded(raw.externalId, 200, 'source identifier') : null;
    if (!url && !externalId) throw new Error('A provider URL or stable source identifier is required.');
    if (externalId && !/^[a-z\d._:@/+% ()!*'-]+$/i.test(externalId)) throw new Error('Invalid provider identifier.');
    // Provider-returned share or download paths can contain bearer capabilities.
    // Save only these share-token-free routes plus the adapter's stable resource ID.
    const paths = {
      suno: /^\/song\/([a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12})\/?$/i,
      chatgpt: /^\/c\/([a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12})\/?$/i,
      canva: /^\/design\/([a-z\d_-]{1,100})\/view\/?$/i,
      figma: /^\/design\/([a-z\d_-]{1,100})\/?$/i,
      gencreator: /^\/showcase\/([a-z0-9-]{1,160})\/?$/,
      steam: /^\/stats\/([1-9]\d{0,9})\/achievements\/?$/i
    };
    const pathMatch = url && paths[provider]?.exec(url.pathname);
    if (url && !pathMatch) throw new Error('Use a stable provider resource link without sharing tokens.');
    if (url && ['suno','chatgpt','canva'].includes(provider) && externalId && externalId !== pathMatch[1]) throw new Error('Source URL and identifier disagree.');
    if (url && provider === 'figma' && externalId && externalId.split('/')[0] !== pathMatch[1]) throw new Error('Figma file and revision disagree.');
    if (provider === 'steam' && (!externalId || (url && !externalId.startsWith('steam:app:' + pathMatch[1] + ':')))) throw new Error('Steam requires one selected achievement identifier.');
    const sourceId = externalId || pathMatch[1];
    return {
      id: 'artifact:' + provider + ':' + sourceId, type: 'artifact', kind: bounded(raw.kind || 'reference', 60, 'artifact type'),
      provider, title: bounded(raw.title, 320, 'title'), url: url?.href || null, externalId: sourceId,
      evidence: 'user-declared', source: {capturedAt: now(), retrievedVia: 'Authorized local file import',
        ...(raw.sourceCreatedAt ? {occurredAt: date(raw.sourceCreatedAt)} : {}),
        ...(['public','private','unlisted'].includes(raw.sourceVisibility) ? {visibility:raw.sourceVisibility} : {})},
      visibility: 'private', license: bounded(raw.license, 160, 'declared license', true) || 'Unspecified',
      ownership: 'unverified', ownerAttribution: bounded(raw.ownerAttribution, 160, 'attribution', true) || null,
      rights: {mode: 'metadata-reference', redistribute: false, commercialUse: 'unknown'}, holderId: actorId
    };
  }
  function localStore() {
    try {
      if (root.localStorage) return root.localStorage;
    } catch { /* Expose a visible write failure when a browser denies persistence. */ }
    throw new Error('Device storage is unavailable for this passport.');
  }
  function open(options = {}) {
    // Browser entry points use only the bundled verifier and adapter modules.
    // Dependency injection is restricted to the Node host and its test harness.
    if (typeof module === 'undefined' || !module.exports) options = {};
    const storage = options.storage || localStore();
    if (!checkedByStore.has(storage)) checkedByStore.set(storage, new Map());
    const checked = checkedByStore.get(storage);
    const fetcher = options.fetch || (root.fetch && root.fetch.bind(root));
    function get(key) {
      const raw = storage.getItem(prefix + key);
      if (raw === null) return null;
      try { return JSON.parse(raw); } catch { return null; }
    }
    function put(key, value) {
      try { storage.setItem(prefix + key, JSON.stringify(value)); }
      catch { throw new Error('Passport could not be saved on this device. Storage may be full or disabled.'); }
      if (typeof root.dispatchEvent === 'function') root.dispatchEvent(new Event('nexus:change'));
      return value;
    }
    function all(startsWith) {
      const records = [];
      for (let n = 0; n < storage.length; n++) {
        const key = storage.key(n);
        if (key?.startsWith(prefix + startsWith)) records.push(get(key.slice(prefix.length)));
      }
      return records.filter(r => r && typeof r === 'object' && !Array.isArray(r));
    }
    function record(type) {
      if (!recordable.has(type)) throw new Error('Unsupported observation.');
      return put('event:' + uuid(), {type, at: now()});
    }
    function saveSwarm(update) {
      if (!update || (update.id != null && update.id !== originalSwarm.id) || (update.ownerId != null && update.ownerId !== actorId)) throw new Error('This swarm belongs to a different profile.');
      if (!Array.isArray(update.members) || update.members.length > 16) throw new Error('Choose up to 16 swarm members.');
      const current = get('swarm') || {...originalSwarm, revision: 0};
      if (update.revision != null && update.revision !== current.revision) throw new Error('This swarm changed in another tab. Reopen it to edit.');
      const members = update.members.map(entry => {
        if (!entry || typeof entry !== 'object') throw new Error('Invalid swarm member.');
        const memberId = entry.id == null || entry.id === '' ? 'agent:local:' + uuid() : bounded(entry.id, 128, 'agent identifier');
        if (!/^agent:[a-z0-9][a-z0-9:._-]*$/i.test(memberId)) throw new Error('Invalid agent identifier.');
        return {id: memberId, name: bounded(entry.name, 80, 'member name'), role: bounded(entry.role, 100, 'member role')};
      });
      if (new Set(members.map(m => m.id)).size !== members.length) throw new Error('Swarm members must be unique.');
      const value = {...originalSwarm, name: bounded(update.name, 80, 'swarm name'), description: bounded(update.description, 320, 'description', true),
        members, revision: current.revision + 1, updatedAt: now()};
      return put('swarm', value);
    }
    function allArtifacts() {
      const chosen = new Map();
      for (const entry of all('artifact:')) {
        if (entry.holderId !== actorId || !Object.hasOwn(evidenceRank, entry.evidence) || typeof entry.id !== 'string' ||
            typeof entry.title !== 'string' || typeof entry.importedAt !== 'string' || !Object.hasOwn(knownProviders, entry.provider)) continue;
        try {
          if (entry.provider === 'github') {
            const ref = commitReference(entry.url);
            if (entry.id !== 'artifact:github:' + ref.repository + ':' + ref.sha) continue;
            if (entry.evidence === 'connector-snapshot' && (ref.url !== publicCommit.url || entry.title !== publicCommit.title)) continue;
          } else {
            if (entry.evidence !== 'user-declared' && !(entry.evidence === 'connector-snapshot' &&
                entry.provider === 'suno' && entry.url === sunoSnapshot.url && entry.title === sunoSnapshot.title && entry.externalId === sunoSnapshot.externalId)) continue;
            const ref = fromReference({...entry, schemaVersion: 'nexus.artifact-import.v1'});
            if (ref.id !== entry.id) continue;
          }
        } catch { continue; }
        const current = chosen.get(entry.id);
        if (!current || evidenceRank[entry.evidence] > evidenceRank[current.evidence]) chosen.set(entry.id, entry);
      }
      return [...chosen.values()].sort((a, b) => b.importedAt.localeCompare(a.importedAt) || a.id.localeCompare(b.id));
    }
    function storeArtifact(artifact) {
      const key = 'artifact:' + artifact.evidence + ':' + artifact.id;
      const existing = get(key);
      if (!existing) put(key, {...artifact, importedAt: now()});
      return allArtifacts().find(item => item.id === artifact.id);
    }
    function importSnapshot() {
      return storeArtifact(commitArtifact(publicCommit, 'connector-snapshot', publicCommit.retrievedVia, publicCommit.retrievedAt));
    }
    async function importGitHub(value) {
      const requested = commitReference(bounded(value, 320, 'commit URL'));
      if (!fetcher) throw new Error('Live GitHub import requires network access.');
      const endpoint = 'https://api.github.com/repos/' + requested.repository + '/commits/' + requested.sha;
      const response = await fetcher(endpoint, {method: 'GET', credentials: 'omit', redirect: 'error',
        headers: {Accept: 'application/vnd.github+json'}, signal: AbortSignal.timeout(12000), referrerPolicy: 'no-referrer'});
      if (!response.ok) throw new Error('GitHub returned HTTP ' + response.status + '. The commit must be public.');
      const commit = fromGitHub(await response.json(), requested);
      return storeArtifact(commitArtifact(commit, 'provider-verified', endpoint, now()));
    }
    function importSunoSnapshot() {
      const ref = fromReference({...sunoSnapshot, schemaVersion:'nexus.artifact-import.v1'});
      ref.evidence = 'connector-snapshot';
      ref.source.capturedAt = '2026-12-04';
      ref.source.retrievedVia = 'Suno MCP';
      return storeArtifact(ref);
    }
    function importFile(raw, consent = {}) {
      if (JSON.stringify(raw || null).length > 2_000_000) throw new Error('Select one artifact record under 2 MB.');
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Select a single artifact record.');
      if (raw.schemaVersion === 'source-snapshot.v1') {
        const creator = options.creator || root.NexusCreator;
        if (!creator) throw new Error('The GenCreator import module is unavailable.');
        const normalized = creator.reference(raw, consent);
        return storeArtifact(fromReference({...normalized, schemaVersion:'nexus.artifact-import.v1'}));
      }
      if (raw.provider === 'gencreator') throw new Error('Select a single authorized GenCreator source receipt.');
      if (raw.sha && raw.html_url && raw.commit) return storeArtifact(commitArtifact(fromGitHub(raw), 'user-declared', 'User-supplied GitHub JSON', now()));
      if (raw.provider && raw.record) {
        const adapters = options.providers || root.NexusProviders;
        if (!adapters) throw new Error('The provider import module is unavailable.');
        const result = adapters.normalize(raw.provider, raw.record, raw.selection);
        return storeArtifact(fromReference({...result, schemaVersion: 'nexus.artifact-import.v1'}));
      }
      return storeArtifact(fromReference(raw));
    }
    function forgetArtifact(id) {
      for (const grade of Object.keys(evidenceRank)) storage.removeItem(prefix + 'artifact:' + grade + ':' + id);
      if (typeof root.dispatchEvent === 'function') root.dispatchEvent(new Event('nexus:change'));
    }
    const missionId = catalog.mission.id;
    const gameKey = 'award:achievement:' + missionId;
    function gameAward(actions, at) {
      const engine = options.expedition || root.NexusExpedition;
      if (!engine || engine.id !== missionId) throw new Error('Expedition verifier is unavailable.');
      if (!Array.isArray(actions) || !actions.length || actions.length > 256 || actions.some(action => typeof action !== 'string' || action.length > 40)) {
        throw new Error('Invalid expedition trace.');
      }
      if (engine.replay(actions.slice())?.stage !== 'complete') throw new Error('Complete the expedition to receive gaming XP.');
      return {id: 'achievement:' + missionId, type: 'achievement', actorId, missionId, domain: 'gaming', xp: policy.gaming.xp,
        title: 'Bellwater expedition complete', at: date(at), evidence: 'local-replay', trace: actions.slice(),
        capabilityId: 'capability:gaming:1', guildId: 'guild:bellwater', scope: 'device'};
    }
    function storedGameAward() {
      const item = get(gameKey);
      if (item?.actorId !== actorId || item.missionId !== missionId) return null;
      try { return gameAward(item.trace, item.at); } catch { return null; }
    }
    function acceptExpedition(actions) {
      const candidate = gameAward(actions, now());
      return storedGameAward() || put(gameKey, candidate);
    }
    async function checkReceipt(raw) {
      const kernel = options.kernel || root.NexusKernel;
      if (!kernel || typeof kernel.verify !== 'function') throw new Error('Trusted Kernel verification is unavailable.');
      if (!raw || typeof raw !== 'object' || JSON.stringify(raw).length > 500_000) throw new Error('Choose a signed receipt under 500 KB.');
      const accepted = await kernel.verify(raw, actorId);
      if (!accepted || !['engineering', 'education', 'creative'].includes(accepted.domain)) throw new Error('No supported accepted outcome.');
      const id = bounded(accepted.id, 240, 'receipt identifier');
      return {id, type: 'achievement', actorId, domain: accepted.domain, xp: policy[accepted.domain].xp,
        title: bounded(accepted.title, 320, 'accepted outcome'), at: date(accepted.at), evidence: 'kernel-verified',
        capabilityId: accepted.capabilityId || null, evidenceURL: accepted.evidenceURL || null, scope: 'signed'};
    }
    async function importAcceptedReceipt(raw) {
      const receipt = clone(raw);
      const item = await checkReceipt(receipt);
      const key = 'award:signed:' + item.id;
      const previous = get(key);
      if (previous?.receipt && JSON.stringify(previous.receipt) !== JSON.stringify(receipt)) {
        throw new Error('A different receipt already uses this identifier.');
      }
      checked.set(item.id, {payload: JSON.stringify(receipt), item});
      put(key, {id: item.id, receipt});
      return clone(item);
    }
    function checkedSignedAwards() {
      const unique = new Map();
      for (const saved of all('award:signed:')) {
        const cached = checked.get(saved.id);
        if (cached && cached.payload === JSON.stringify(saved.receipt)) unique.set(saved.id, cached.item);
      }
      return [...unique.values()];
    }
    async function refreshSignedReceipts() {
      let changed = false;
      for (const saved of all('award:signed:')) {
        const serialized = JSON.stringify(saved.receipt);
        if (checked.get(saved.id)?.payload === serialized) continue;
        try {
          const item = await checkReceipt(saved.receipt);
          if (item.id === saved.id) {
            checked.set(item.id, {payload: serialized, item}); changed = true;
          }
        } catch { /* Invalid or no longer trusted records grant no progression. */ }
      }
      if (changed && typeof root.dispatchEvent === 'function') root.dispatchEvent(new Event('nexus:change'));
    }
    function view() {
      const artifacts = allArtifacts();
      const achievements = [storedGameAward(), ...checkedSignedAwards()].filter(Boolean).sort((a, b) => b.at.localeCompare(a.at));
      const progress = {};
      for (const [domain, rule] of Object.entries(policy)) {
        const earned = achievements.filter(r => r.domain === domain && r.actorId === actorId &&
          r.evidence === (domain === 'gaming' ? 'local-replay' : 'kernel-verified'));
        const xp = earned.length * rule.xp;
        progress[domain] = {xp, accepted: earned.length, requirement: rule.requirement, mastery: rule.nodes.map((name, index) => {
          const id = 'capability:' + domain + ':' + (index + 1);
          return {id, name, threshold: [1, 3, 6][index] * rule.xp, unlocked: earned.length >= [1, 3, 6][index], requires: index ? ['capability:' + domain + ':' + index] : []};
        })};
      }
      const guildXP = achievements.filter(a => a.guildId === 'guild:bellwater' && a.domain === 'gaming' && a.actorId === actorId && a.evidence === 'local-replay').length * policy.gaming.xp;
      const guild = {id: 'guild:bellwater', type: 'guild', name: 'Bellwater Guild', xp: guildXP,
        level: 1 + Math.floor(guildXP / policy.gaming.xp), memberIds: [actorId], scope: 'device'};
      const swarm = get('swarm') || {...originalSwarm, revision: 0};
      const events = all('event:').filter(e => recordable.has(e.type) && typeof e.at === 'string' && Number.isFinite(Date.parse(e.at))).concat(artifacts.map(a => ({type:'artifact_imported',at:a.importedAt})),
        achievements.map(a => ({type:'outcome_accepted',at:a.at})), swarm.updatedAt ? [{type:'swarm_saved',at:swarm.updatedAt}] : []);
      events.sort((a, b) => b.at.localeCompare(a.at));
      return clone({schemaVersion: VERSION, identity, catalog, artifacts, inventory: artifacts, portfolio: artifacts.filter(a => ['suno','higgsfield','figma','canva','gencreator'].includes(a.provider)),
        swarm, guild, progress, achievements, events, metrics: {scope:'this-device', acceptedOutcomes:achievements.length,
          distinctArtifacts:artifacts.length, profileOpens:events.filter(e=>e.type==='profile_opened').length,
          humanAdoption:null, agentAdoption:null, commercialConversion:null, modelExpenditure:null, creativeQuality:null}});
    }
    function exportPassport() {
      const {identity, artifacts, swarm, achievements} = view();
      return {schemaVersion: 'starlight.nexus.export.v1', exportedAt: now(), scope: 'device',
        identity, swarm, artifacts, achievements, signedReceipts: all('award:signed:').map(entry => entry.receipt)};
    }
    if (!get('swarm')) put('swarm', {...originalSwarm, revision: 0});
    const ready = refreshSignedReceipts();
    return {view, ready, exportPassport, measurements: () => view().metrics, refreshSignedReceipts, importSnapshot, importSunoSnapshot, importGitHub, importFile, forgetArtifact, saveSwarm, acceptExpedition, importAcceptedReceipt, record};
  }
  const api = {open, actorId, prefix, version: VERSION, classifications, policy: clone(policy), snapshot: clone(publicCommit),
    getState: () => open().view(), acceptExpedition: actions => open().acceptExpedition(actions)};
  return Object.freeze(api);
});
