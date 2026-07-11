const fetch = require('node-fetch');
const { computeSig } = require('./crypto');

const GIST_ID       = process.env.GIST_ID;
const GITHUB_TOKEN  = process.env.GITHUB_TOKEN;
const KEYS_FILENAME = process.env.GIST_KEYS_FILENAME || 'kentang_keys.json';
const LABELS_FILENAME = process.env.GIST_LABELS_FILENAME || 'labels.json';
const HMAC_SECRET   = process.env.HMAC_SECRET;

function assertConfig() {
  if (!GIST_ID) throw new Error('GIST_ID belum di-set di environment variable.');
  if (!GITHUB_TOKEN) throw new Error('GITHUB_TOKEN belum di-set di environment variable.');
  if (!HMAC_SECRET) throw new Error('HMAC_SECRET belum di-set di environment variable.');
}

async function fetchGistRaw() {
  assertConfig();
  const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
    headers: {
      'Authorization': `token ${GITHUB_TOKEN}`,
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'kentang-key-bot'
    }
  });
  if (!res.ok) throw new Error(`GitHub ${res.status}: ${res.statusText}`);
  return res.json();
}

async function fetchKeys() {
  const data = await fetchGistRaw();
  const file = data.files[KEYS_FILENAME] ? KEYS_FILENAME : Object.keys(data.files)[0];
  if (!data.files[file]) throw new Error(`File ${KEYS_FILENAME} tidak ditemukan di Gist.`);
  const parsed = JSON.parse(data.files[file].content);
  return parsed.keys || [];
}

async function fetchLabels() {
  const data = await fetchGistRaw();
  if (!data.files[LABELS_FILENAME]) return {};
  try {
    return JSON.parse(data.files[LABELS_FILENAME].content);
  } catch {
    return {};
  }
}

/**
 * Push keys + labels sekaligus (atomic, satu PATCH request).
 * keysArray: [{hash, tier, max_devices?}]
 * labelsObj: { [hash]: "nama label" }
 */
async function pushBoth(keysArray, labelsObj) {
  assertConfig();
  const sig = computeSig(keysArray, HMAC_SECRET);
  const keysContent   = JSON.stringify({ keys: keysArray, sig }, null, 2);
  const labelsContent = JSON.stringify(labelsObj, null, 2);

  const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
    method: 'PATCH',
    headers: {
      'Authorization': `token ${GITHUB_TOKEN}`,
      'Content-Type': 'application/json',
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'kentang-key-bot'
    },
    body: JSON.stringify({
      files: {
        [KEYS_FILENAME]:    { content: keysContent },
        [LABELS_FILENAME]:  { content: labelsContent }
      }
    })
  });
  if (!res.ok) throw new Error(`GitHub write ${res.status}: ${res.statusText}`);
  return sig;
}

module.exports = { fetchKeys, fetchLabels, pushBoth, KEYS_FILENAME, LABELS_FILENAME };
