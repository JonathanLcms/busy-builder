// Shared helper for the Vercel functions in this folder. The "_"
// prefix tells Vercel this file is not an endpoint by itself.
// server.js uses the same functions so local runs match Vercel.

function streamText(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 100000) req.destroy();
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

async function readPayload(req) {
  // Vercel hands us an already-parsed body; the local server leaves a stream
  if (req.body != null) {
    return typeof req.body === 'object' ? req.body : JSON.parse(req.body || '{}');
  }
  return JSON.parse((await streamText(req)) || '{}');
}

function sendJson(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
}

// Wraps one POST endpoint: parse the JSON body, run fn(payload), send
// fn's result back as JSON — same shape server.js used before.
function endpoint(fn) {
  return async (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, { ok: false, error: 'Use POST' });
    try {
      const result = await fn(await readPayload(req));
      sendJson(res, result.ok ? 200 : 502, result);
    } catch {
      sendJson(res, 400, { ok: false, error: 'Bad request' });
    }
  };
}

module.exports = { endpoint };
