// MindDo key service: POST KEYGEN_URL + /api/lookup-key with the KEYGEN_TOKEN
// bearer token. Reply is { apiKey, expiresAt } or { error: { message, fix } }.
// The apiKey is reused until expiresAt; call getKey(true) to force a fresh one
// (e.g. when OpenAI rejects the cached key). Server-side only — the browser
// never sees this or the keys.

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
let cached = { apiKey: '', expiresAt: 0 };

function readEnv(name) {
  // On Vercel the values come from real environment variables; locally
  // they live in .env (gitignored, never in the code).
  if (process.env[name]) return process.env[name];
  try {
    const env = fs.readFileSync(path.join(ROOT, '.env'), 'utf8');
    const line = env.split(/\r?\n/).find(l => l.trim().startsWith(name + '='));
    return line ? line.split('=').slice(1).join('=').trim() : '';
  } catch {
    return '';
  }
}

async function requestKey() {
  const url = readEnv('KEYGEN_URL').replace(/\/+$/, '');
  const token = readEnv('KEYGEN_TOKEN');
  if (!url || !token) {
    return { ok: false, error: 'Key service not set up — set KEYGEN_URL and KEYGEN_TOKEN (env vars online, or .env locally)' };
  }
  let data;
  try {
    const r = await fetch(url + '/api/lookup-key', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(15000),
    });
    data = await r.json().catch(() => ({}));
    if (!r.ok && !data.error) data = { error: { message: `Key service error (HTTP ${r.status})` } };
  } catch {
    return { ok: false, error: 'Could not reach the key service' };
  }
  if (data.error) {
    const msg = data.error.message || 'Key service returned an error';
    if (data.error.fix) console.error('[keygen] suggested fix:', data.error.fix);
    return { ok: false, error: msg };
  }
  if (!data.apiKey) return { ok: false, error: 'Key service did not return a key' };
  cached = { apiKey: data.apiKey, expiresAt: Date.parse(data.expiresAt) || 0 };
  return { ok: true, apiKey: cached.apiKey };
}

// Returns { ok: true, apiKey } or { ok: false, error }. force=true skips the
// cache. On failure the request is tried only once more.
async function getKey(force = false) {
  if (!force && cached.apiKey && Date.now() < cached.expiresAt) {
    return { ok: true, apiKey: cached.apiKey };
  }
  const first = await requestKey();
  return first.ok ? first : requestKey();
}

module.exports = { getKey };
