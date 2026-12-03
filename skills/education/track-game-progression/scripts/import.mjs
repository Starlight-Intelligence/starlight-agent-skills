#!/usr/bin/env node
/** Import selected local game evidence into the same journal used by the browser. */
import { open, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { parseSkyrimHeader, parseSteamAchievements, SKYRIM_HEADER_READ_BYTES } from '../references/web/parse.mjs';
import { telemetryObservations } from '../references/web/skyrim/telemetry.mjs';
import { empty, merge, packet } from '../references/web/journal.mjs';

const HELP = `Usage: node scripts/import.mjs [--out NEW.json] steam ACHIEVEMENTS.json [APP_ID]
       node scripts/import.mjs [--out NEW.json] skyrim-save SAVE.ess
       node scripts/import.mjs [--out NEW.json] skyrim-log PAPYRUS.log
       node scripts/import.mjs [--out NEW.json] merge JOURNAL.json [JOURNAL.json ...]
Without --out the validated journal is printed to stdout. All processing is local.`;

async function readSelected(path, limit, headerOnly = false) {
  const handle = await open(path, 'r');
  try {
    const stat = await handle.stat();
    if (!stat.isFile()) throw new Error('Choose a regular local file.');
    if (!headerOnly && stat.size > limit) throw new Error('The selected file exceeds the import limit.');
    const length = Math.min(stat.size, limit);
    const bytes = Buffer.alloc(length);
    let offset = 0;
    while (offset < length) {
      const { bytesRead } = await handle.read(bytes, offset, length - offset, offset);
      if (!bytesRead) throw new Error('The selected file changed during import.');
      offset += bytesRead;
    }
    if (!headerOnly && (await handle.stat()).size !== length) throw new Error('The selected file changed during import.');
    return bytes;
  } finally {
    await handle.close();
  }
}

async function localText(path, limit) {
  return new TextDecoder('utf-8', {fatal: true}).decode(await readSelected(path, limit));
}

async function run() {
  const {positionals, values} = parseArgs({
    allowPositionals: true, options: {out: {type: 'string'}, help: {type: 'boolean', short: 'h'}},
  });
  if (values.help) { console.log(HELP); return; }
  const [mode, ...paths] = positionals;
  let journal = empty();
  if (mode === 'steam' && paths.length >= 1 && paths.length <= 2) {
    const response = JSON.parse(await localText(paths[0], 8 * 1024 * 1024));
    journal = merge(journal, packet(parseSteamAchievements(response, paths[1])));
  } else if (mode === 'skyrim-save' && paths.length === 1) {
    const bytes = await readSelected(paths[0], SKYRIM_HEADER_READ_BYTES, true);
    journal = merge(journal, packet([parseSkyrimHeader(bytes)]));
  } else if (mode === 'skyrim-log' && paths.length === 1) {
    journal = merge(journal, packet(telemetryObservations(await localText(paths[0], 1024 * 1024))));
  } else if (mode === 'merge' && paths.length >= 1 && paths.length <= 32) {
    for (const path of paths) journal = merge(journal, JSON.parse(await localText(path, 8 * 1024 * 1024)));
  } else {
    throw new Error(HELP);
  }
  const data = JSON.stringify(journal, null, 2);
  if (values.out) await writeFile(values.out, data, {flag: 'wx', mode: 0o600});
  else console.log(data);
}

try {
  await run();
} catch (error) {
  // JSON syntax diagnostics can contain fragments of the private file.
  let message = error.message;
  if (error instanceof SyntaxError) message = 'The selected file contains invalid JSON.';
  else if (error.code === 'EEXIST') message = 'Output already exists. Choose a new file.';
  else if (error.syscall) message = 'Could not access the selected input or output.';
  console.error(message);
  process.exitCode = 1;
}
