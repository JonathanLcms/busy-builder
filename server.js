const http = require('http');
const fs = require('fs');
const path = require('path');
const askEndpoint = require('./api/ask');
const emailEndpoint = require('./api/email');

const PORT = 3000;
const PUBLIC_DIR = path.join(__dirname, 'docs');
const TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

const server = http.createServer((req, res) => {
  // Same functions Vercel runs from the api/ folder
  if (req.method === 'POST' && req.url === '/api/ask') {
    askEndpoint(req, res);
    return;
  }

  if (req.method === 'POST' && req.url === '/api/email') {
    emailEndpoint(req, res);
    return;
  }

  let p = decodeURIComponent((req.url || '/').split('?')[0]);
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(PUBLIC_DIR, p));
  if (!file.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end();
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'text/plain' });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`Busy Builder is running! Open http://localhost:${PORT} in your browser.`);
});
