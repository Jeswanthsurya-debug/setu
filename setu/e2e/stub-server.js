'use strict';
/* Serves public/ and runs the real API handler against a fake Gemini, so the UI can be tested offline. */
const http = require('http'), fs = require('fs'), path = require('path');
process.env.GEMINI_API_KEY = 'e2e';
const PORT = Number(process.env.PORT || 3111), PUB = path.join(__dirname, '..', 'public');
const PLAN = { summary: 'Flood risk near Velachery; elderly oxygen patient on ground floor.', urgency: 'critical', category: 'flood + medical', confidence: 0.9,
  facts: [{ text: 'Mother is 78 and on oxygen', status: 'stated' }, { text: 'Dam release tonight', status: 'needs_verification' }, { text: 'Power may fail soon', status: 'inferred' }],
  actions: [{ step: 'Call 108 for an oxygen-capable transfer', who: 'You', when: 'Now' }, { step: 'Move her to a higher floor', who: 'Family', when: 'Within 30 minutes' }, { step: 'Charge phone from a power bank', who: 'You', when: 'Now' }],
  handoff: { to: '108 / ward office', message: '78-year-old on oxygen, ground floor Velachery, flood expected tonight.' }, warnings: ['Dam release is unconfirmed'] };
const fakeGemini = async (url, opts) => {
  if (process.env.FAIL) return { ok: false, status: 500 };
  const chat = !JSON.parse(opts.body).generationConfig.responseSchema;
  return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: chat ? 'Call 108 first, then move upstairs.' : JSON.stringify(PLAN) }] } }] }) };
};
const handler = require('../api/analyze').createHandler({ fetchImpl: fakeGemini });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/api/analyze') {
    let body = ''; req.on('data', c => { body += c; });
    req.on('end', () => {
      req.body = JSON.parse(body || '{}');
      res.status = c => { res.statusCode = c; return res; };
      res.json = o => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
      handler(req, res);
    });
    return;
  }
  const file = path.join(PUB, url === '/' ? 'index.html' : url);
  if (!file.startsWith(PUB) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', TYPES[path.extname(file)] || 'text/plain'); fs.createReadStream(file).pipe(res);
}).listen(PORT);
