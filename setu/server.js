'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const handler = require('./api/analyze');
const PUB = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/api/analyze') {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 6e6) req.destroy(); });
    req.on('end', () => {
      try { req.body = body ? JSON.parse(body) : {}; } catch { req.body = null; }
      res.status = c => { res.statusCode = c; return res; };
      res.json = o => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); return res; };
      handler(req, res);
    });
    return;
  }
  const f = path.normalize(path.join(PUB, url === '/' ? '/index.html' : url));
  if (!f.startsWith(PUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; return res.end('Not found'); }
  res.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream');
  fs.createReadStream(f).pipe(res);
}).listen(3000, () => console.log('Setu running at http://localhost:3000'));
