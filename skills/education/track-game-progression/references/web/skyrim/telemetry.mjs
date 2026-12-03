// This adapter reads only opt-in Starlight rows from a player-selected log.
export const MAX_LOG_BYTES = 1024 * 1024;
export const MAX_LOG_LINES = 20000;

const skills = new Map([
  ['alchemy', 'Alchemy'],
  ['alteration', 'Alteration'],
  ['archery', 'Archery'],
  ['block', 'Block'],
  ['conjuration', 'Conjuration'],
  ['destruction', 'Destruction'],
  ['enchanting', 'Enchanting'],
  ['heavyarmor', 'Heavy Armor'],
  ['illusion', 'Illusion'],
  ['lightarmor', 'Light Armor'],
  ['lockpicking', 'Lockpicking'],
  ['onehanded', 'One-Handed'],
  ['pickpocket', 'Pickpocket'],
  ['restoration', 'Restoration'],
  ['smithing', 'Smithing'],
  ['sneak', 'Sneak'],
  ['speech', 'Speech'],
  ['twohanded', 'Two-Handed'],
]);

// Papyrus prepends its own local-clock string; it is never retained or dated.
const marker = /^(?:\[\d{2}\/\d{2}\/\d{4} - \d{2}:\d{2}:\d{2}(?:AM|PM)?\] )?STARLIGHT_SKILL_V1\|([a-z]{1,24})\|(100|[1-9][0-9]?)(?:\.0{1,6})?$/;
const sizeError = 'Select a log excerpt of at most 1 MiB.';

export function parseSkyrimTelemetry(text) {
  if (typeof text !== 'string') throw new TypeError('Select a UTF-8 Papyrus log excerpt.');
  if (text.length > MAX_LOG_BYTES || new TextEncoder().encode(text).length > MAX_LOG_BYTES) {
    throw new Error(sizeError);
  }
  const latest = new Map();
  let observationCount = 0;
  let lineCount = 0;
  let start = text.startsWith('\uFEFF') ? 1 : 0;
  while (start < text.length) {
    if (++lineCount > MAX_LOG_LINES) throw new Error('Select a log excerpt of at most 20,000 lines.');
    const newline = text.indexOf('\n', start);
    const end = newline < 0 ? text.length : newline;
    if (end - start <= 128) {
      const line = text.slice(start, end).replace(/\r$/, '');
      const row = marker.exec(line);
      if (row && skills.has(row[1])) {
        latest.set(row[1], Number(row[2]));
        observationCount++;
      }
    }
    start = end + 1;
  }
  if (!observationCount) throw new Error('No supported Starlight skill markers were found in this log.');
  // The most recent value can decrease after loading a save or resetting a skill.
  return {
    format: 'starlight.skyrim.skill-log.v1',
    trust: 'player-supplied',
    observationCount,
    skills: Array.from(skills, ([id, label]) => ({ id, label, level: latest.get(id) }))
      .filter(skill => skill.level !== undefined),
  };
}

export function parseSkyrimTelemetryBytes(bytes) {
  if (bytes instanceof ArrayBuffer) bytes = new Uint8Array(bytes);
  if (!(bytes instanceof Uint8Array)) throw new TypeError('Select a UTF-8 Papyrus log excerpt.');
  if (bytes.byteLength > MAX_LOG_BYTES) throw new Error(sizeError);
  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Error('Save the selected log excerpt as UTF-8 text.');
  }
  return parseSkyrimTelemetry(text);
}

// V1 journals use value-scoped observation keys. A repeat snapshot is
// idempotent; separate imports can retain two different observed levels.
export function telemetryObservations(text) {
  const parsed = parseSkyrimTelemetry(text);
  return parsed.skills.map(({ id, label, level }) => ({
    source: 'skyrim',
    kind: 'skill-level',
    sourceKey: 'skyrim:skill-level:' + id + ':' + level,
    title: label,
    value: level,
  }));
}
