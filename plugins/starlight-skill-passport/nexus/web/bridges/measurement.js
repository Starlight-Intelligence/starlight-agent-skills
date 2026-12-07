/* Local aggregate export. No account, analytics endpoint, or external I/O. */
(function attach(root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NexusMeasurement = api;
})(globalThis, function create(root) {
  'use strict';

  const domains = ['gaming', 'engineering', 'education', 'creative'];
  const grades = ['user-declared', 'connector-snapshot', 'provider-verified'];
  const count = value => Number.isSafeInteger(value) && value >= 0;
  function report(passport, options = {}) {
    const view = passport.view();
    if (view.schemaVersion !== 'starlight.nexus.v1') throw Error('Unsupported passport version.');
    const accepted = Object.fromEntries(domains.map(domain => [domain, {'local-replay': 0, 'kernel-verified': 0}]));
    const seenAwards = new Set();
    for (const item of view.achievements) {
      const grade = item.domain === 'gaming' ? 'local-replay' : 'kernel-verified';
      if (!domains.includes(item.domain) || item.actorId !== view.identity.id || item.evidence !== grade ||
          typeof item.id !== 'string' || seenAwards.has(item.id)) continue;
      seenAwards.add(item.id);
      accepted[item.domain][grade]++;
    }
    const byEvidence = Object.fromEntries(grades.map(grade => [grade, 0]));
    const highestGrade = new Map();
    for (const artifact of view.artifacts) {
      const rank = grades.indexOf(artifact.evidence);
      if (rank < 0 || typeof artifact.id !== 'string') continue;
      highestGrade.set(artifact.id, Math.max(highestGrade.get(artifact.id) ?? -1, rank));
    }
    for (const rank of highestGrade.values()) byEvidence[grades[rank]]++;
    const navigation = options.performance === undefined ? root.performance : options.performance;
    return {
      schema: 'starlight.nexus.measurement.v1',
      scope: 'this-device',
      profileExposure: {openEvents: view.events.filter(e => e.type === 'profile_opened').length},
      adoption: {independentHumans: null, independentAgents: null},
      acceptedOutcomes: {total: seenAwards.size, byDomainAndEvidence: accepted},
      currentArtifacts: {distinct: highestGrade.size, byEvidence},
      creativeQuality: {reviewerAcceptedProductions: accepted.creative['kernel-verified'], independentQualityScore: null},
      performance: navigationObservation(navigation),
      observatory: observatoryProjection(options.observatory),
      modelExpenditure: null,
      commercialConversion: null
    };
  }

  function navigationObservation(perf) {
    const navigation = perf?.getEntriesByType?.('navigation')?.[0];
    if (!navigation) return null;
    const ms = value => Number.isFinite(value) && value > 0 ? Math.round(value) : null;
    const result = {scope: 'current-browser-navigation', domContentLoadedMs: ms(navigation.domContentLoadedEventEnd), loadMs: ms(navigation.loadEventEnd)};
    return result.domContentLoadedMs === null && result.loadMs === null ? null : result;
  }

  // frankxai/starlight-observatory src/summary.js @ 87f1bf087b6430bc1093a9d24a72fd6af4d72ddd.
  function observatoryProjection(summary) {
    if (summary == null) return null;
    if (summary.schema !== 'observatory.summary.v1' || summary.privacy?.promptsIncluded !== false ||
        summary.privacy?.repoNamesIncluded !== false || summary.privacy?.claimQuotesIncluded !== false ||
        typeof summary.privacy?.demo !== 'boolean' || !Array.isArray(summary.sources)) {
      throw Error('Supply an aggregate-only observatory.summary.v1 export.');
    }
    const timestamp = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value))
      ? new Date(value).toISOString() : null;
    const from = timestamp(summary.window?.from);
    const to = timestamp(summary.window?.to);
    if (!from || !to || from >= to) throw Error('Supply the original Observatory reporting window.');
    const base = {scope: 'supplied-observatory-window', window: {from, to}};
    if (summary.privacy.demo) return {...base, status: 'demo-withheld', totals: null};
    const complete = summary.sources.length > 0 && summary.sources.every(s => s?.freshness === 'ok' && s.degraded === false);
    if (!complete) return {...base, status: 'coverage-withheld', totals: null};
    const {sessions, tokens, humanPrompts} = summary.totals || {};
    if (![sessions, tokens, humanPrompts].every(count)) throw Error('Invalid Observatory totals.');
    return {...base, status: 'observed', totals: {sessions, tokens, humanPrompts}};
  }

  async function download(passport, options) {
    await passport.ready;
    const data = new Blob([JSON.stringify(report(passport, options), null, 2) + '\n'], {type: 'application/json'});
    const url = URL.createObjectURL(data);
    const link = root.document.createElement('a');
    link.download = 'nexus-measurements.json';
    link.href = url;
    root.document.body.append(link);
    try { link.click(); } finally {
      link.remove();
      root.setTimeout(() => URL.revokeObjectURL(url), 1500);
    }
  }
  return Object.freeze({report, download});
});
