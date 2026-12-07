import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import providers from '../web/providers/adapters.js';

const {normalize} = providers;
const demo = JSON.parse(readFileSync(new URL('../web/providers/suno-stay-a-little.json', import.meta.url)));
const sampleId = '16c307c9-f3d8-4bac-91c1-b342541aaba2';

test('public connected Suno sample imports just one metadata-only portfolio reference', () => {
  const privateFields = {lyrics:'secret', cover_image_url:'https://cdn.invalid/?token=private', metadata:{prompt:'private'}};
  const row = {...demo.record, ...privateFields};
  const actual = normalize('suno', {items:[row]}, {id:row.id});
  assert.deepEqual(actual, {provider:'suno', kind:'audio', externalId:row.id, title:'Stay A Little', url:row.song_url, ownerAttribution:'@frankx',sourceVisibility:'public',sourceCreatedAt:row.created_at});
  assert.throws(() => normalize('suno', {...row, song_url:'https://invalid.example/'}));
  assert.throws(() => normalize('suno', {...row, status:'pending'}));
  assert.throws(() => normalize('suno', {...row, created_at:'not a timestamp'}));
  assert.throws(() => normalize('suno', {...row, created_at:'2026-02-30T00:00:00Z'}));
  assert.throws(() => normalize('suno', {items:[row,row]}));
  assert.throws(() => normalize('suno', {items:[row,row]}, {id:row.id}));
  assert.throws(() => normalize('suno', row, {id:'missing'}));
});

test('Higgsfield scopes placements and discards signed links, private folders and prompts', () => {
  const raw = {project_id:'prj1',workspace_id:'team1',items:[
    {workspace_id:'team1',placement_id:'p1',item_id:'A100',output_kind:'image',prompt:'private',download_url:'https://cdn.invalid/token'}
  ]};
  const out = normalize('higgsfield', raw);
  assert.deepEqual(out, {provider:'higgsfield',kind:'image',externalId:'team1/prj1/p1/A100',title:'Higgsfield image · A100',url:null});
  assert.throws(() => normalize('higgsfield', {...raw,workspace_id:'other'}));
});

test('canonical Gaming Passport parser strips player identity and filters locked Steam records', async () => {
  const path = process.env.NEXUS_STEAM_PARSER || resolve('skills/education/track-game-progression/references/web/parse.mjs');
  const {parseSteamAchievements} = await import(pathToFileURL(path));
  providers.useSteamParser(parseSteamAchievements);
  const raw = {playerstats:{steamID:'private', success:true,gameName:'Game',achievements:[
    {achieved:0, apiname:'LOCKED'}, {achieved:1, apiname:'CLEAR:1', name:'Clear',unlocktime:42}
  ]}};
  const sel = {appId:42,id:'steam:app:42:CLEAR%3A1'};
  const out = normalize('steam',raw,sel);
  assert.deepEqual(out,{provider:'steam',kind:'achievement',externalId:sel.id,title:'Clear',url:'https://steamcommunity.com/stats/42/achievements'});
  assert.throws(() => normalize('steam',raw,{appId:42,id:'steam:app:42:LOCKED'}));
  const journal = {schema:'starlight.play.v1',observations:parseSteamAchievements(raw,42),reviews:['private']};
  assert.deepEqual(normalize('steam',journal),out);
  assert.throws(() => normalize('steam',{...journal,observations:[{...journal.observations[0],sourceKey:'steam:app:42:%00'}]}));
});

test('ChatGPT selects exactly one conversation and drops all messages, other conversations and sharing data', () => {
  const row = {id:sampleId,title:'Release evidence',mapping:{private:'notes'},share_url:'https://private.invalid'};
  assert.deepEqual(normalize('chatgpt',[row,{id:'other',title:'Secret'}],{id:sampleId}),{
    provider:'chatgpt',kind:'conversation',externalId:sampleId,title:'Release evidence',url:'https://chatgpt.com/c/'+sampleId
  });
  assert.throws(() => normalize('chatgpt',[row,row]));
  assert.throws(() => normalize('chatgpt',row,{id:'other'}));
});

test('Figma revision identity survives without node content, preview URLs or file permissions', () => {
  const row = {name:'Profile', version:'123456', thumbnailUrl:'secret', document:{children:['private']}};
  const out = normalize('figma',row,{fileKey:'F01'});
  assert.deepEqual(out, {provider:'figma',kind:'design',externalId:'F01/123456',title:'Profile',url:'https://www.figma.com/design/F01'});
  assert.throws(() => normalize('figma',row,{fileKey:'a/b'}));
});

test('Canva drops share tokens, thumbnails and account IDs', () => {
  const row = {id:'DAG123', title:'Passport cover', owner:{user_id:'private'}, urls:{view_url:'https://www.canva.com/design/DAG123/secret/view'}};
  assert.deepEqual(normalize('canva',{design:row}), {provider:'canva',kind:'design',externalId:'DAG123',title:'Passport cover',url:null});
  row.urls.view_url = 'https://www.canva.com/design/DAG123/view';
  assert.equal(normalize('canva',{items:[row]}).url,row.urls.view_url);
  assert.throws(() => normalize('canva',{design:{...row,title:'bad\u202etitle'}}));
});

test('provider and selector shape are checked before dispatch', () => {
  assert.throws(() => normalize('constructor', {}));
  assert.throws(() => normalize('suno', null));
  assert.throws(() => normalize('suno', demo.record, null));
  assert.throws(() => normalize('suno', {items:Array(10001).fill(demo.record)}));
});
