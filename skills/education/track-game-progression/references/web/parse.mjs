// Offline observation adapters. Neither input authenticates a player or proves authorship.
const SKYRIM_MAGIC = 'TESV_SAVEGAME';
const PREFIX_BYTES = SKYRIM_MAGIC.length + 4;
export const SKYRIM_HEADER_READ_BYTES = PREFIX_BYTES + 65536;
export const STEAM_MAX_ACHIEVEMENTS = 10000;

// Skyrim LE v8/v9 and SE v12 share this plain header, before the screenshot and compressed body.
// See https://github.com/mdfairch/FallrimTools/blob/main/src/main/java/resaver/ess/Header.java
export function parseSkyrimHeader(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < PREFIX_BYTES
      || !Array.from(SKYRIM_MAGIC).every((c, i) => bytes[i] === c.charCodeAt(0))) {
    throw new Error('Choose a PC Skyrim .ess save with a TESV_SAVEGAME header.');
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const headerSize = view.getUint32(SKYRIM_MAGIC.length, true);
  const end = PREFIX_BYTES + headerSize;
  if (end > SKYRIM_HEADER_READ_BYTES || end > bytes.byteLength || headerSize < 46) {
    throw new Error('The Skyrim save header is truncated or too large.');
  }
  const version = view.getUint32(PREFIX_BYTES, true);
  if (![8, 9, 12].includes(version)) throw new Error('Supported Skyrim save header versions are 8, 9 and 12.');
  let cursor = PREFIX_BYTES + 8; // version and save number
  function take(size) {
    const start = cursor;
    cursor += size;
    if (cursor > end) throw new Error('The Skyrim header contains an invalid field length.');
    return start;
  }
  function skipText() {
    const byteLength = view.getUint16(take(2), true);
    take(byteLength); // Character, location and race strings are never decoded.
  }
  skipText();
  const level = view.getUint32(take(4), true);
  skipText(); // location
  skipText(); // in-game date
  skipText(); // race editor ID
  take(26); // sex, two XP floats, file time and two screenshot dimensions
  if (version === 12) take(2); // body compression type
  if (cursor !== end || level === 0) throw new Error('The Skyrim character-level header is invalid.');
  return {source: 'skyrim', kind: 'character-level', title: 'Skyrim character level', value: level,
    sourceKey: 'skyrim:character-level:' + level};
}

function cleanField(value) {
  // Imported text is rendered as plain text by consumers. Reject invisible controls and malformed UTF-16.
  if (typeof value !== 'string' || value.length > 512 || /[\p{Cc}\p{Cs}\p{Bidi_Control}]/u.test(value)) return '';
  const text = value.trim();
  return text.length && Array.from(text).length <= 160 ? text : '';
}

function steamNamespace(gameName, appId) {
  if (appId !== undefined && appId !== null && appId !== '') {
    if ((typeof appId !== 'number' && typeof appId !== 'string')
        || !/^[1-9]\d{0,9}$/.test(String(appId)) || Number(appId) > 0xffffffff) {
      throw new Error('Steam AppID must be a positive 32-bit game identifier.');
    }
    return 'app:' + appId;
  }
  const title = cleanField(gameName);
  if (!title) throw new Error('Enter the Steam game AppID or use an export that includes gameName.');
  return 'game:' + encodeURIComponent(title);
}

// https://partner.steamgames.com/doc/webapi/ISteamUserStats#GetPlayerAchievements
// Accept a parsed JSON response, never a URL, account key or Steam account identifier.
export function parseSteamAchievements(payload, appId) {
  const stats = payload?.playerstats;
  if (!stats || stats.success !== true || !Array.isArray(stats.achievements)) {
    throw new Error('Choose a successful Steam GetPlayerAchievements JSON response.');
  }
  if (stats.achievements.length > STEAM_MAX_ACHIEVEMENTS) throw new Error('The Steam achievement list is too large.');
  const namespace = steamNamespace(stats.gameName, appId);
  const observed = new Map();
  for (const row of stats.achievements) {
    if (row?.achieved === 0) continue;
    const apiName = cleanField(row?.apiname);
    if (!apiName || row.achieved !== 1) throw new Error('The Steam export contains an invalid achievement row.');
    const title = cleanField(row.name) || apiName;
    const seconds = row.unlocktime ?? 0;
    if (!Number.isInteger(seconds) || seconds < 0 || seconds > 0xffffffff) {
      throw new Error('The Steam export contains an invalid unlock time.');
    }
    const sourceKey = 'steam:' + namespace + ':' + encodeURIComponent(apiName);
    const saved = observed.get(sourceKey);
    const timestamp = seconds ? new Date(seconds * 1000).toISOString() : undefined;
    if (saved && timestamp && saved.timestamp && saved.timestamp !== timestamp) {
      throw new Error('One Steam achievement has conflicting unlock times.');
    }
    if (!saved) observed.set(sourceKey, {source: 'steam', kind: 'achievement', title, sourceKey});
    if (timestamp) observed.get(sourceKey).timestamp = timestamp;
  }
  return [...observed.values()];
}
