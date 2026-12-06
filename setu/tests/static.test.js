'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { read, root } = require('./helpers');
const html = read('public/index.html');

test('HTML basics: lang, viewport, skip link, title', () => {
  assert.match(html, /<html lang="en">/); assert.match(html, /name="viewport"/); assert.match(html, /class="skip"/); assert.match(html, /<title>.+<\/title>/);
});
test('every form control has a label', () => {
  for (const m of html.matchAll(/<(?:textarea|input)[^>]*id="([^"]+)"/g)) assert.ok(html.includes(`for="${m[1]}"`), 'no label for ' + m[1]);
});
test('no inline scripts or inline styles (strict CSP)', () => { assert.doesNotMatch(html, /<script(?![^>]*\ssrc=)/); assert.doesNotMatch(html, /\sstyle=/); });
test('results region is announced to screen readers', () => { assert.match(html, /id="results"[^>]*aria-live="polite"/); assert.match(html, /role="dialog"/); });
test('client code never uses unsafe DOM sinks', () => {
  const files = ['public', 'public/js'].flatMap(d => fs.readdirSync(path.join(root, d)).filter(x => x.endsWith('.js')).map(x => `${d}/${x}`));
  assert.ok(files.length > 10);
  for (const f of files) assert.doesNotMatch(read(f), /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(/, f);
});
test('vercel.json ships a strict CSP and security headers', () => {
  const headers = JSON.parse(read('vercel.json')).headers[0].headers, get = k => (headers.find(h => h.key === k) || {}).value || '';
  const csp = get('Content-Security-Policy');
  assert.match(csp, /default-src 'self'/); assert.match(csp, /frame-ancestors 'none'/); assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
  assert.ok(get('Strict-Transport-Security')); assert.equal(get('X-Content-Type-Options'), 'nosniff');
});
