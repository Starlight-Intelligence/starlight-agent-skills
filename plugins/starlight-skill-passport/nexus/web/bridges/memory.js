// Prepare two different, local-only projections of one explicitly selected artifact.
(function install(root) {
  'use strict';

  const format = 'nexus.memory-handoff.v1';
  const providers = Object.freeze({
    github: 'GitHub', suno: 'Suno', higgsfield: 'Higgsfield', steam: 'Steam',
    chatgpt: 'ChatGPT', figma: 'Figma', canva: 'Canva', gencreator: 'GenCreator'
  });
  const kinds = new Set(['audio','image','video','file','achievement','conversation','design','commit','code','reference','document','book','article','transcript','research']);
  const defaultKind = 'reference';
  const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

  function safeMetadata(artifact) {
    if (!artifact || artifact.type !== 'artifact' || typeof artifact.provider !== 'string' ||
        !Object.hasOwn(providers, artifact.provider) ||
        typeof artifact.id !== 'string' || !artifact.id.startsWith('artifact:' + artifact.provider + ':')) {
      throw new Error('Choose one saved passport artifact.');
    }
    // Never pass arbitrary kind or title strings through to the Markdown or JSON.
    return {provider:artifact.provider, kind:kinds.has(artifact.kind) ? artifact.kind : defaultKind};
  }

  function referenceLabel(provider, kind) {
    return providers[provider] + (kind === 'reference' ? ' reference' : ' ' + kind + ' reference');
  }

  function prepare(artifact, destination) {
    if (destination !== 'memory' && destination !== 'atlas') throw new Error('Choose a handoff destination.');
    const {provider,kind} = safeMetadata(artifact);
    // Fresh unlinkable reference for each disclosure. A retry of the same file keeps its ID.
    const id = root.crypto.randomUUID();
    const label = referenceLabel(provider, kind);
    if (destination === 'memory') {
      const data = {format, id, provider, kind, preparedAt:new Date().toISOString()};
      return {filename:'nexus-memory-' + id + '.json', mime:'application/json', text:JSON.stringify(data,null,2) + '\n'};
    }

    const note = [
      '---', 'type: observation', 'status: draft', 'privacy_class: private-shareable',
      'tags: [nexus, artifact, ' + provider + ']', '---', '',
      '# ' + label, '', 'One ' + label + ' was selected for this handoff.',
      '', 'Handoff ID: ' + id, ''
    ].join('\n');
    return {filename:'nexus-' + provider + '-' + id + '.md', mime:'text/markdown', text:note};
  }

  // Trusted host boundary: derive context from the authenticated session. Never copy it from the packet.
  function bindMemoryTenant(packet, hostContext) {
    const fields = ['format','id','provider','kind','preparedAt'];
    if (!packet || Array.isArray(packet) || typeof packet !== 'object' ||
        Object.keys(packet).length !== fields.length || !fields.every(k => Object.hasOwn(packet,k)) ||
        packet.format !== format || typeof packet.id !== 'string' || !uuid.test(packet.id) ||
        typeof packet.provider !== 'string' || !Object.hasOwn(providers,packet.provider) || !kinds.has(packet.kind)) {
      throw new Error('Invalid Memory handoff. Select a minimized passport export.');
    }
    if (typeof packet.preparedAt !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(packet.preparedAt) ||
        !Number.isFinite(Date.parse(packet.preparedAt)) || new Date(packet.preparedAt).toISOString() !== packet.preparedAt) {
      throw new Error('Invalid handoff time.');
    }
    const tenant = hostContext?.tenant_id;
    if (typeof tenant !== 'string' || !/^[a-z0-9][a-z0-9:._-]{0,127}$/i.test(tenant)) {
      throw new Error('Authenticated host tenant context is required.');
    }
    const eventId = 'nexus-handoff:' + packet.id;
    return {
      memory_id:eventId, tenant_id:tenant, source:{system:'nexus-passport',event_id:eventId},
      modality:'event', memory_type:'episodic', vault:'operational',
      summary:referenceLabel(packet.provider, packet.kind) + ' selected for local handoff.',
      entities:[], relations:[], importance:0.2, confidence:0, trust:0,
      privacy_class:'private', retention_policy:'rolling_90d',
      provenance:[{event_id:eventId, transform:'redacted', at:packet.preparedAt}],
      provider_shadow_refs:{}
    };
  }

  const api = Object.freeze({prepare, bindMemoryTenant});
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NexusHandoff = api;
})(globalThis);
