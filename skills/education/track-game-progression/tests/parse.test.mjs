import test from 'node:test';
import assert from 'node:assert/strict';
import {parseSkyrimHeader, parseSteamAchievements, SKYRIM_HEADER_READ_BYTES} from '../references/web/parse.mjs';

const magic = Buffer.from('TESV_SAVEGAME');
const word = value => { const b = Buffer.alloc(2); b.writeUInt16LE(value); return b; };
const dword = value => { const b = Buffer.alloc(4); b.writeUInt32LE(value); return b; };
const wstring = value => { const b = Buffer.from(value); return Buffer.concat([word(b.length), b]); };

function fixture(version, level) {
  const header = Buffer.concat([dword(version), dword(94393), wstring('Private character name'),
    dword(level), wstring('Private location'), wstring('100.00.01'), wstring('Private faction'),
    Buffer.alloc(26), ...(version === 12 ? [word(2)] : [])]);
  return Buffer.concat([magic, dword(header.length), header]);
}
const response = rows => ({playerstats: {
  steamID: '76561199000000000', gameName: 'Example Game', success: true, achievements: rows
}});
const complete = {apiname: 'CLEAR_1', achieved: 1, unlocktime: 1700000000, name: 'Complete the first exercise'};
const expectedSteam = {source:'steam', kind:'achievement', title:'Complete the first exercise',
  timestamp:'2023-11-14T22:13:20.000Z', sourceKey:'steam:app:42:CLEAR_1'};

test('LE and SE headers return only the observed character level', () => {
  for (const version of [8, 9, 12]) {
    const data = fixture(version, 37);
    const bytes = Buffer.concat([Buffer.alloc(4), data, Buffer.alloc(50)]).subarray(4);
    assert.deepEqual(parseSkyrimHeader(bytes), {
      source:'skyrim', kind:'character-level', title:'Skyrim character level', value:37,
      sourceKey:'skyrim:character-level:37'
    });
    assert.deepEqual(parseSkyrimHeader(data), parseSkyrimHeader(bytes));
  }
  assert.equal(SKYRIM_HEADER_READ_BYTES, 65553);
});

test('reject partial and malformed headers without reading screenshots or bodies', () => {
  const data = fixture(12, 1);
  for (let i = 0; i < data.length; i++) assert.throws(() => parseSkyrimHeader(data.subarray(0,i)));
  const invalidName = Buffer.from(data);
  invalidName.writeUInt16LE(65535, magic.length + 4 + 8);
  assert.throws(() => parseSkyrimHeader(invalidName));
  const wrongSize = Buffer.concat([Buffer.from(data), Buffer.alloc(1)]);
  wrongSize.writeUInt32LE(wrongSize.length - magic.length - 4, magic.length);
  assert.throws(() => parseSkyrimHeader(wrongSize));
  assert.throws(() => parseSkyrimHeader(fixture(10, 1)));
  assert.throws(() => parseSkyrimHeader(fixture(9, 0)));
  assert.throws(() => parseSkyrimHeader(new Uint8Array(65553).fill(17)));
});

test('Steam import admits unlocked events, optional UTC times and no account data', () => {
  const data = response([complete, {achieved:0, apiname:'LOCKED', unlocktime:0}, {...complete}]);
  assert.deepEqual(parseSteamAchievements(data,42),[expectedSteam]);
  assert.deepEqual(parseSteamAchievements(data,'42'),[expectedSteam]);
  const legacy = parseSteamAchievements(response([{...complete,unlocktime:0}]))[0];
  assert.equal(legacy.sourceKey, 'steam:game:Example%20Game:CLEAR_1');
  assert.equal(Object.hasOwn(legacy, 'timestamp'),false);
  assert.deepEqual(parseSteamAchievements(response([]),42),[]);
});

test('bad envelopes, inconsistent dates and oversized imports fail atomically', () => {
  for (const input of [null, {}, {playerstats:{success:false,achievements:[]}}, response([null]),
    response([{...complete,achieved:'1'}]), response([{...complete,unlocktime:-4}]),
    response([{...complete,apiname:'\u0000'}]), response([{...complete,apiname:'\uD800'}]),
    response([complete, {...complete,unlocktime:50}]), response(Array(10001).fill(complete))]) {
    assert.throws(() => parseSteamAchievements(input,42));
  }
  for (const id of ['https://example.test', '76561199000000000', -1, 1.5, {}, '001']) {
    assert.throws(() => parseSteamAchievements(response([complete]),id));
  }
});

test('numeric namespaces avoid same-label collisions across games, and controls fall back to the API name', () => {
  assert.notEqual(parseSteamAchievements(response([complete]),42)[0].sourceKey,
    parseSteamAchievements(response([complete]),43)[0].sourceKey);
  assert.notEqual(parseSteamAchievements(response([complete]),42)[0].sourceKey,
    parseSteamAchievements(response([{...complete,apiname:'CLEAR:1'}]),42)[0].sourceKey);
  assert.equal(parseSteamAchievements(response([{...complete,name:'\u202eforged'}]),42)[0].title,'CLEAR_1');
});
