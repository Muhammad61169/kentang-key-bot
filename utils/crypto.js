const crypto = require('crypto');

/**
 * SHA-256 hex digest — pakai Node crypto native.
 * Hasilnya identik dengan fungsi sha256() pure-JS di admin panel.
 */
function sha256(str) {
  return crypto.createHash('sha256').update(str, 'utf8').digest('hex');
}

/**
 * HMAC-SHA256 hex digest — identik dengan hmacSha256() di admin panel.
 */
function hmacSha256(key, message) {
  return crypto.createHmac('sha256', key).update(message, 'utf8').digest('hex');
}

/**
 * Hitung sig untuk array keys, PERSIS seperti computeSig() di admin panel:
 * - Normalisasi tiap entry jadi { hash, tier } (default tier 'free')
 * - JSON.stringify array tsb (urutan field hash lalu tier, TANPA sort_keys tambahan
 *   karena kita build object literal dengan urutan key eksplisit hash->tier)
 * - HMAC-SHA256(secret, canonical_json)
 */
function computeSig(keysArray, secret) {
  const canonical = JSON.stringify(
    keysArray.map(k =>
      typeof k === 'string' ? k : { hash: k.hash, tier: k.tier || 'free' }
    )
  );
  return hmacSha256(secret, canonical);
}

/** Validasi apakah string adalah SHA-256 hex (64 karakter hex) */
function isSha256Hex(str) {
  return /^[0-9a-f]{64}$/i.test(str);
}

module.exports = { sha256, hmacSha256, computeSig, isSha256Hex };
