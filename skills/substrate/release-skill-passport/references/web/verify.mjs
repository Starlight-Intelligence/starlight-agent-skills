export const MAX_BYTES = 64 * 1024 * 1024;

export function checkReceipt(receipt, schema) {
  if (receipt === null || typeof receipt !== 'object' || Array.isArray(receipt))
    throw new Error('Choose a JSON object as the passport.');
  for (const key of schema.required) {
    if (!Object.hasOwn(receipt, key)) throw new Error('Missing field: ' + key);
  }
  for (const [key, value] of Object.entries(receipt)) {
    if (!Object.hasOwn(schema.properties, key)) throw new Error('Unknown field: ' + key);
    const rule = schema.properties[key];
    if (Object.hasOwn(rule, 'const')) {
      if (value !== rule.const) throw new Error('Unsupported passport version.');
      continue;
    }
    if (typeof value !== 'string' || !value.isWellFormed())
      throw new Error('Invalid text in ' + key);
    const length = Array.from(value).length;
    if (length < rule.minLength || length > rule.maxLength ||
        (rule.pattern && !new RegExp(rule.pattern, 'u').test(value)) ||
        rule.allOf?.some(item => new RegExp(item.not.pattern, 'u').test(value)))
      throw new Error('Check the format and length of ' + key + '.');
  }
}

// A receipt has one object level and string values only. Parse JSON tokens so
// escaped duplicate keys cannot silently replace a value through JSON.parse.
export function parseReceipt(text, schema) {
  const receipt = Object.create(null);
  const token = /[ \t\r\n]*("(?:[^"\\]|\\.)*"|[{}:,])/uy;
  let offset = 0;
  function next() {
    token.lastIndex = offset;
    const match = token.exec(text);
    if (!match) throw new Error('Expected a flat JSON passport with string fields.');
    offset = token.lastIndex;
    return match[1];
  }
  if (next() !== '{') throw new Error('Expected a JSON object.');
  do {
    const keyToken = next();
    if (!keyToken.startsWith('"') || next() !== ':') throw new Error('Invalid passport field.');
    const valueToken = next();
    if (!valueToken.startsWith('"')) throw new Error('Passport fields must contain strings.');
    const key = JSON.parse(keyToken);
    if (Object.hasOwn(receipt, key)) throw new Error('Duplicate passport field: ' + key);
    receipt[key] = JSON.parse(valueToken);
    const separator = next();
    if (separator === '}') break;
    if (separator !== ',') throw new Error('Invalid passport separator.');
  } while (offset < text.length);
  if (!/^[ \t\r\n]*$/u.test(text.slice(offset)) || text.trimEnd().at(-1) !== '}')
    throw new Error('Invalid passport ending.');
  checkReceipt(receipt, schema);
  return receipt;
}

export async function readBytes(file, maximum = MAX_BYTES) {
  if (!file) throw new Error('Choose the required file.');
  if (file.size > maximum) throw new Error('File exceeds the size limit for this check.');
  return new Uint8Array(await file.arrayBuffer());
}

const hex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
export const newSalt = () => hex(crypto.getRandomValues(new Uint8Array(32)));
export async function digest(bytes) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)));
}
export async function commitPrompt(prompt, salt) {
  if (salt.length !== 64 || !/^[0-9a-f]{64}$/u.test(salt)) throw new Error('Invalid private salt.');
  const prefix = new TextEncoder().encode(salt + '\n');
  const buffer = new Uint8Array(prefix.length + prompt.length);
  buffer.set(prefix);
  buffer.set(prompt, prefix.length);
  return digest(buffer);
}
