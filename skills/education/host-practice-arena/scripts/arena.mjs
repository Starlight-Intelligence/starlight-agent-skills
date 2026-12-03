#!/usr/bin/env node
// Local input and JSON output. Use "-" for one input on standard input.
import { open } from 'node:fs/promises';
import { createReceipt, packDigest, validatePack, verifyReceipt } from '../references/web/engine.mjs';

const defaultPack = new URL('../references/web/business-pilot-v1.json',import.meta.url);
const maxBytes = 256 * 1024;
const usage = [
  'Usage: node scripts/arena.mjs inspect [PACK.json]',
  '       node scripts/arena.mjs play SUBMISSION.json [PACK.json]',
  '       node scripts/arena.mjs verify RECEIPT.json [PACK.json]',
  'A submission has mode (human, agent or team), three ordered choices, and an optional self-reported claim.',
  'Commands accept local JSON files. Use "-" for one input from stdin. All output goes to stdout.'
].join('\n');

async function readJson(source) {
  let bytes;
  if (source === '-') {
    let size = 0;
    const chunks = [];
    for await (const chunk of process.stdin) {
      size += chunk.length;
      if (size > maxBytes) throw new Error('Input exceeds 256 KiB.');
      chunks.push(chunk);
    }
    bytes = Buffer.concat(chunks);
  } else {
    const file = await open(source,'r');
    try {
      const stat = await file.stat();
      if (!stat.isFile() || stat.size > maxBytes) throw new Error('Expected a regular file of at most 256 KiB.');
      const buffer = Buffer.alloc(stat.size + 1);
      let offset = 0;
      while (offset < buffer.length) {
        const { bytesRead } = await file.read(buffer,offset,buffer.length - offset,offset);
        if (!bytesRead) break;
        offset += bytesRead;
      }
      if (offset !== stat.size) throw new Error('Input changed during the read. Select it again.');
      bytes = buffer.subarray(0,offset);
    } finally {
      await file.close();
    }
  }
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
}

async function main(args) {
  if (args.length === 1 && ['-h','--help'].includes(args[0])) {
    console.log(usage);
    return;
  }
  const [command,mainFile,packFile] = args;
  const inspect = command === 'inspect';
  if (inspect ? args.length > 2 : !['play','verify'].includes(command) || args.length < 2 || args.length > 3) {
    throw new Error(usage);
  }
  if (mainFile === '-' && packFile === '-') throw new Error('Only one input may come from stdin.');
  const pack = validatePack(await readJson((inspect ? mainFile : packFile) ?? defaultPack));
  let result;
  if (inspect) {
    result = { packDigest:await packDigest(pack),pack };
  } else {
    const input = await readJson(mainFile);
    result = command === 'play' ? await createReceipt(pack,input) : await verifyReceipt(pack,input);
  }
  console.log(JSON.stringify(result,null,2));
}

main(process.argv.slice(2)).catch(error => {
  console.error('Arena: ' + error.message);
  process.exitCode = 1;
});
