// Local host signature for opt-in public standings. The trusted key is supplied out of band.
import {createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify} from 'node:crypto';
import {mkdir, writeFile, unlink, rmdir} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {packDigest} from './engine.mjs';
import {judgeEntries, readJson, readTextFile} from './board.mjs';

const SCHEMA = 'starlight.arena.host-attestation.v1';
const context = Buffer.from(SCHEMA + '\n','utf8');
const hashPattern = /^[0-9a-f]{64}$/;

function publicKeyInfo(key) {
  if (key.asymmetricKeyType !== 'ed25519') throw new Error('An Ed25519 host key is required.');
  return createHash('sha256').update(key.export({type:'spki',format:'der'})).digest('hex');
}

function signedBytes(board) {
  // Encode the fixed schema in a defined order, independent of object-key order in a transport.
  const rows = board.standings.map(({rank,alias,mode,points,maxPoints}) => [rank,alias,mode,points,maxPoints]);
  return Buffer.concat([context,Buffer.from(JSON.stringify([board.schema,board.event,board.packDigest,
    board.mode,board.visibility,board.scoring,board.tiePolicy,board.count,rows]),'utf8')]);
}

function exact(value, keys) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === keys.length && keys.every(k=>Object.hasOwn(value,k));
}

function isPublicBoard(board) {
  return exact(board,['schema','event','packDigest','mode','visibility','scoring','tiePolicy','count','standings'])
    && board.schema === 'starlight.arena.standings.v1' && board.visibility === 'public'
    && board.scoring === 'replayed-simulation' && ['all','human','agent','team'].includes(board.mode)
    && typeof board.event === 'string' && /^[a-z][a-z0-9-]{0,47}$/.test(board.event)
    && typeof board.packDigest === 'string' && hashPattern.test(board.packDigest)
    && typeof board.tiePolicy === 'string' && board.tiePolicy.length <= 100
    && Array.isArray(board.standings) && board.count === board.standings.length && board.count <= 200
    && board.standings.every(row => exact(row,['rank','alias','mode','points','maxPoints'])
      && typeof row.alias === 'string' && /^pilot-[0-9a-f]{12}$/.test(row.alias)
      && ['human','agent','team'].includes(row.mode) && (board.mode === 'all' || row.mode === board.mode)
      && Number.isInteger(row.rank) && row.rank >= 1 && row.rank <= board.count
      && Number.isSafeInteger(row.points) && Number.isSafeInteger(row.maxPoints)
      && row.points >= 0 && row.points <= row.maxPoints);
}

export async function signStandings(pack,event,entries,privatePem,mode='all') {
  const key = createPrivateKey(privatePem);
  const fingerprint = publicKeyInfo(createPublicKey(key));
  const board = await judgeEntries(pack,event,entries,{visibility:'public',mode});
  return {schema:SCHEMA, issuerKeySha256:fingerprint, board, signature:sign(null,signedBytes(board),key).toString('base64')};
}

export async function verifyStandings(pack,event,signed,publicPem) {
  if (!exact(signed,['schema','issuerKeySha256','board','signature']) || signed.schema !== SCHEMA
      || !isPublicBoard(signed.board) || typeof signed.signature !== 'string'
      || !/^[A-Za-z0-9+/]{86}==$/.test(signed.signature)) throw new Error('Invalid host attestation.');
  const key = createPublicKey(publicPem);
  if (publicKeyInfo(key) !== signed.issuerKeySha256) throw new Error('Trusted host key does not match the issuer.');
  if (signed.board.event !== event || signed.board.packDigest !== await packDigest(pack)) {
    throw new Error('Event or supplied pack differs from the signed board.');
  }
  const signatureBytes = Buffer.from(signed.signature,'base64');
  if (signatureBytes.toString('base64') !== signed.signature || !verify(null,signedBytes(signed.board),key,signatureBytes)) {
    throw new Error('Host signature does not verify.');
  }
  return {verified:true,issuerKeySha256:signed.issuerKeySha256,event,packDigest:signed.board.packDigest,
    mode:signed.board.mode,count:signed.board.count};
}

async function keygen(dir) {
  const {privateKey,publicKey} = generateKeyPairSync('ed25519');
  const fingerprint = publicKeyInfo(publicKey);
  await mkdir(dir,{mode:0o700});
  const created = [];
  try {
    for (const [file,key,type,mode] of [['private.pem',privateKey,'pkcs8',0o600],['public.pem',publicKey,'spki',0o644]]) {
      const path = join(dir,file);
      await writeFile(path,key.export({type,format:'pem'}),{flag:'wx',mode});
      created.push(path);
    }
  } catch (error) {
    await Promise.allSettled(created.map(path=>unlink(path)));
    await rmdir(dir).catch(()=>{});
    throw error;
  }
  return {issuerKeySha256:fingerprint,publicKey:join(dir,'public.pem')};
}

const HELP = `Usage (Node.js 22+)
  node attest.mjs keygen NEW_KEY_DIRECTORY
  node attest.mjs sign PACK.json EVENT PRIVATE.pem [--mode human|agent|team] ENTRY.json ...
  node attest.mjs verify PACK.json EVENT TRUSTED_PUBLIC.pem SIGNED_BOARD.json`;

async function main([command,...args]) {
  if (command === '--help' || command === '-h') { console.log(HELP); return; }
  let output;
  if (command === 'keygen' && args.length === 1) {
    output = await keygen(args[0]);
  } else if (command === 'sign' && args.length >= 4) {
    const [file,event,key,...paths] = args;
    const mode = paths[0] === '--mode' ? paths.splice(0,2)[1] : 'all';
    if (!paths.length || paths.length > 200 || paths.some(path=>path.startsWith('--'))) throw new Error(HELP);
    const entries = [];
    for (const path of paths) entries.push(await readJson(path));
    output = await signStandings(await readJson(file), event, entries, await readTextFile(key), mode);
  } else if (command === 'verify' && args.length === 4) {
    const [file,event,key,signed] = args;
    output = await verifyStandings(await readJson(file),event,await readJson(signed),await readTextFile(key));
  } else throw new Error(HELP);
  console.log(JSON.stringify(output,null,2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).catch(error=>{console.error(error.message);process.exitCode=1;});
}
