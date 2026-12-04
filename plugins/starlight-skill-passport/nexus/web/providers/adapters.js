// Project one explicitly selected provider object into a private passport reference.
// Source files can be edited by their holder. Only a trusted live ingress could attest them.
(function install(root) {
  'use strict';

  const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
  const opaque = /^[A-Za-z0-9_-]{1,100}$/;
  let parseSteam;

  function object(value, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('Choose a valid ' + label + ' object.');
    }
    return value;
  }

  function identifier(value, label, pattern = opaque) {
    if (typeof value !== 'string' || !pattern.test(value)) {
      throw new Error('Check the ' + label + ' identifier.');
    }
    return value;
  }

  function title(value) {
    if (typeof value !== 'string' || !value.trim() || value.length > 240 ||
        /[\p{Cc}\p{Cs}\p{Bidi_Control}]/u.test(value)) {
      throw new Error('Choose a record with a short, readable title.');
    }
    return value.trim();
  }

  function pick(rows, id, key, label) {
    if (!Array.isArray(rows) || rows.length > 10000) throw new Error('Check the ' + label + ' collection.');
    if (rows.length === 1 && id === undefined) return object(rows[0], label);
    if (typeof id !== 'string') throw new Error('Select one ' + label + ' by ID.');
    const matches = rows.filter(row => row && key(row) === id);
    if (matches.length !== 1) throw new Error('Select one matching ' + label + ' by ID.');
    return object(matches[0], label);
  }

  function ref(provider, kind, externalId, name, url = null) {
    if (externalId.length > 200) throw new Error('The selected identifier is too long.');
    return {provider, kind, externalId, title: title(name), url};
  }

  function withCreatedAt(result, value) {
    if (value == null) return result;
    if (typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/.test(value) ||
        !Number.isFinite(Date.parse(value)) ||
        new Date(value.slice(0, 10) + 'T00:00:00Z').toISOString().slice(0, 10) !== value.slice(0, 10)) {
      throw new Error('The provider creation timestamp is invalid.');
    }
    result.sourceCreatedAt = new Date(value).toISOString();
    return result;
  }

  function suno(raw, sel) {
    const song = pick(raw.items ?? [raw], sel.id, s => s.id, 'Suno song');
    const id = identifier(song.id, 'Suno song', uuid).toLowerCase();
    if (song.status !== 'complete') throw new Error('Choose a completed Suno song.');
    const url = 'https://suno.com/song/' + id;
    if (song.song_url != null && song.song_url !== url) throw new Error('Suno song URL and ID disagree.');
    const result = ref('suno', 'audio', id, song.title, url);
    if (song.handle && /^[A-Za-z0-9_.-]{1,64}$/.test(song.handle)) {
      result.ownerAttribution = '@' + song.handle;
    }
    if (['public','private','unlisted'].includes(song.visibility)) result.sourceVisibility = song.visibility;
    return withCreatedAt(result, song.created_at);
  }

  function higgsfield(raw, sel) {
    const row = pick(raw.items ?? [raw], sel.id, r => r.placement_id, 'Higgsfield placement');
    const workspace = identifier(raw.workspace_id ?? row.workspace_id, 'workspace');
    const project = identifier(raw.project_id ?? sel.projectId, 'project');
    if (row.workspace_id != null && row.workspace_id !== workspace) throw new Error('Workspace mismatch.');
    const placement = identifier(row.placement_id, 'placement');
    const item = identifier(row.item_id, 'asset');
    const kinds = ['image', 'video', 'audio', 'file'];
    if (!kinds.includes(row.output_kind)) throw new Error('Choose a recognized Higgsfield output type.');
    const label = 'Higgsfield ' + row.output_kind + ' · ' + item.slice(0, 12);
    return withCreatedAt(ref('higgsfield', row.output_kind, [workspace, project, placement, item].join('/'), label), row.created_at);
  }

  function steam(raw, sel) {
    let rows;
    if (raw.playerstats) {
      if (!parseSteam) throw new Error('For this build, import a Gaming Passport journal with your selected Steam achievement.');
      rows = parseSteam(raw, sel.appId);
    } else if (raw.schema === 'starlight.play.v1' && Array.isArray(raw.observations)) {
      rows = raw.observations.filter(r => r?.source === 'steam' && r.kind === 'achievement');
    } else {
      throw new Error('Choose a Steam achievement response or a Gaming Passport journal.');
    }
    const row = pick(rows, sel.id, r => r.sourceKey, 'unlocked Steam achievement');
    const key = identifier(row.sourceKey, 'Steam evidence', /^steam:(?:app:[1-9][0-9]{0,9}|game:[^:]+):[^:]+$/u);
    const [,scope,namespace,apiName] = key.split(':');
    // Validate the canonical parser's percent-encoding even for imported journal projections.
    function canonicalPart(part) {
      let value;
      try { value = decodeURIComponent(part); } catch { throw new Error('Invalid encoded Steam identifier.'); }
      if (encodeURIComponent(title(value)) !== part) throw new Error('Invalid encoded Steam identifier.');
    }
    canonicalPart(apiName);
    if (scope === 'game') canonicalPart(namespace);
    else if (Number(namespace) > 0xffffffff) throw new Error('Invalid Steam AppID.');
    const url = scope === 'app' ? 'https://steamcommunity.com/stats/' + namespace + '/achievements' : null;
    return ref('steam', 'achievement', key, row.title, url);
  }

  function chatgpt(raw, sel) {
    const key = c => c.conversation_id ?? c.id;
    const row = pick(Array.isArray(raw) ? raw : [raw], sel.id, key, 'ChatGPT conversation');
    const id = identifier(key(row), 'ChatGPT conversation', uuid).toLowerCase();
    return ref('chatgpt', 'conversation', id, row.title, 'https://chatgpt.com/c/' + id);
  }

  function figma(raw, sel) {
    // GET /v1/files/:key supplies version and name. The resource key is supplied by the request.
    const fileKey = identifier(sel.fileKey ?? raw.key, 'Figma file');
    const version = identifier(raw.version, 'Figma revision');
    return ref('figma', 'design', fileKey + '/' + version, raw.name, 'https://www.figma.com/design/' + fileKey);
  }

  function canva(raw, sel) {
    const design = pick(raw.items ?? [raw.design ?? raw], sel.id, d => d.id, 'Canva design');
    const id = identifier(design.id, 'Canva design');
    // Shared Canva URLs may carry access material. Keep only an exact provider-returned tokenless path.
    const allowed = 'https://www.canva.com/design/' + id + '/view';
    const url = design.urls?.view_url === allowed ? allowed : null;
    return ref('canva', 'design', id, design.title, url);
  }

  const readers = Object.freeze({suno, higgsfield, steam, chatgpt, figma, canva});
  const api = Object.freeze({
    providers: Object.freeze(Object.keys(readers)),
    useSteamParser(parser) {
      if (typeof parser !== 'function') throw new Error('The Gaming Passport Steam parser is required.');
      parseSteam = parser;
    },
    normalize(provider, raw, selection = {}) {
      if (!Object.hasOwn(readers, provider)) throw new Error('Unsupported provider.');
      object(selection, 'selection');
      if (provider !== 'chatgpt' || !Array.isArray(raw)) object(raw, 'provider record');
      return readers[provider](raw, selection);
    }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NexusProviders = api;
})(globalThis);
