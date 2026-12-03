import { checkReceipt, commitPrompt, digest, newSalt, parseReceipt, readBytes } from './verify.mjs';

const el = id => document.getElementById(id);
const decode = bytes => new TextDecoder('utf-8', {fatal:true}).decode(bytes);
let mode = 'create', generation = 0;
let downloads = [];
let schema;
function clearResult() {
  generation++;
  for (const link of downloads) URL.revokeObjectURL(link);
  downloads = [];
  el('downloads').replaceChildren();
  el('status').textContent = '';
}
function setMode(selected) {
  clearResult();
  mode = selected;
  const creating = mode === 'create';
  el('create').setAttribute('aria-pressed', String(creating));
  el('verify').setAttribute('aria-pressed', String(!creating));
  el('author').hidden = !creating;
  el('reader').hidden = creating;
  el('salt-label').hidden = creating;
  el('prompt').value = '';
  el('salt').value = '';
  el('prompt-help').textContent = creating
    ? 'Choose a prompt file to create a salted commitment. Download the private salt separately and keep it with your original prompt.'
    : 'To check a prompt commitment, select both the original prompt file and the matching private salt.';
  el('run').textContent = creating ? 'Create passport' : 'Verify passport';
}
function addDownload(label, filename, value, type) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([value], {type}));
  downloads.push(link.href);
  link.download = filename;
  link.textContent = label;
  el('downloads').append(link);
}
async function run() {
  clearResult();
  const current = generation;
  el('run').disabled = true;
  el('status').textContent = 'Checking local files…';
  try {
    const artifact = el('artifact').files[0], prompt = el('prompt').files[0];
    const receiptFile = el('receipt').files[0], saltFile = el('salt').files[0];
    const creating = mode === 'create';
    const artifactHash = await digest(await readBytes(artifact));
    if (current !== generation) return;
    if (creating) {
      const receipt = {schema:schema.properties.schema.const, artifact_sha256:artifactHash};
      for (const field of ['creator','agent','human_contribution','agent_contribution','license'])
        receipt[field] = el(field).value;
      checkReceipt(receipt, schema);
      const salt = prompt ? newSalt() : null;
      if (salt) receipt.prompt_commitment = await commitPrompt(await readBytes(prompt), salt);
      if (current !== generation) return;
      addDownload('Download passport', 'contribution-passport.json', JSON.stringify(receipt, null, 2) + '\n', 'application/json');
      if (salt) addDownload('Download private salt', 'private-prompt-salt.txt', salt + '\n', 'text/plain');
      el('status').textContent = salt ? 'Passport ready. Save both files.' : 'Passport ready to download.';
    } else {
      const receipt = parseReceipt(decode(await readBytes(receiptFile, 32768)), schema);
      if (artifactHash !== receipt.artifact_sha256) throw new Error('Released file does not match the passport.');
      if (Boolean(prompt) !== Boolean(saltFile)) throw new Error('Choose both the original prompt and its private salt.');
      let result = receipt.prompt_commitment ? 'Prompt commitment unchecked.' : 'No prompt commitment was recorded.';
      if (prompt) {
        if (!receipt.prompt_commitment) throw new Error('This passport contains no prompt commitment.');
        const salt = decode(await readBytes(saltFile, 66)).replace(/\r?\n$/u, '');
        if (await commitPrompt(await readBytes(prompt), salt) !== receipt.prompt_commitment)
          throw new Error('Prompt and private salt do not match the commitment.');
        result = 'Prompt commitment matches.';
      }
      if (current === generation) el('status').textContent = 'Released file matches. ' + result + ' Attribution is self-declared.';
    }
  } catch (error) {
    if (current === generation) el('status').textContent = error.message;
  } finally {
    el('run').disabled = false;
  }
}

for (const action of ['create','verify']) el(action).addEventListener('click', () => setMode(action));
document.addEventListener('input', clearResult);
el('run').addEventListener('click', run);
try {
  const response = await fetch(new URL('./contribution-v1.schema.json', import.meta.url));
  if (!response.ok) throw new Error();
  schema = await response.json();
  el('run').disabled = false;
} catch {
  el('status').textContent = 'The passport schema could not load. Reload the page or use the Python tool.';
}
