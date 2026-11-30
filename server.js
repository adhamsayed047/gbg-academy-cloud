const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const PORT = process.env.PORT || 8080;
const VERSION = '1.0';
const STATUS = 'Production';
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

const startedAt = Date.now();

function sendJson(res, code, body) {
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(body));
}

// Burns CPU for N seconds (max 60) - used to trigger Autoscale rules during the lab.
function burnCpu(seconds) {
  const end = Date.now() + seconds * 1000;
  let x = 0;
  while (Date.now() < end) {
    x += Math.sqrt(Math.random() * 1e6);
  }
  return x;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const pathname = decodeURIComponent(url.pathname);

  // Health Check endpoint (App Service -> Monitoring -> Health check)
  if (pathname === '/health') {
    return sendJson(res, 200, { status: 'healthy', version: VERSION, time: new Date().toISOString() });
  }

  // Runtime info shown on the page (version, status, which instance served the request)
  if (pathname === '/api/info') {
    return sendJson(res, 200, {
      project: 'GBG Academy - Cloud Project',
      version: VERSION,
      status: STATUS,
      instance: process.env.WEBSITE_INSTANCE_ID
        ? process.env.WEBSITE_INSTANCE_ID.slice(0, 12)
        : os.hostname(),
      node: process.version,
      uptimeSeconds: Math.round((Date.now() - startedAt) / 1000)
    });
  }

  // Load generator for Autoscale testing: /api/load?seconds=20
  if (pathname === '/api/load') {
    const seconds = Math.min(Math.max(parseInt(url.searchParams.get('seconds'), 10) || 10, 1), 60);
    burnCpu(seconds);
    return sendJson(res, 200, { burned: seconds, instance: os.hostname() });
  }

  // Static files
  let file = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.normalize(path.join(PUBLIC_DIR, file));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 - Not Found');
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`GBG Academy v${VERSION} (${STATUS}) listening on port ${PORT}`);
});
