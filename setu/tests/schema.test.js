'use strict';
const test = require('node:test'); const assert = require('node:assert');
const { sanitizeRequest, normalizeAnalysis, rateLimited, clip } = require('../lib/schema');

test('rejects unsupported language', () => assert.equal(sanitizeRequest({ lang: 'fr', text: 'x' }).ok, false));
test('rejects empty analyze request', () => assert.equal(sanitizeRequest({ lang: 'en' }).ok, false));
test('rejects bad image mime and oversize image', () => {
  assert.equal(sanitizeRequest({ lang: 'en', image: { mime: 'image/svg+xml', data: 'AAAA' } }).ok, false);
  assert.equal(sanitizeRequest({ lang: 'en', image: { mime: 'image/png', data: 'A'.repeat(3 * 1024 * 1024 + 1) } }).ok, false);
});
test('accepts valid request and clips text', () => {
  const r = sanitizeRequest({ lang: 'ta', text: 'a'.repeat(9000) });
  assert.ok(r.ok); assert.equal(r.value.text.length, 6000);
});
test('strips control characters', () => assert.equal(clip('a\u0000b\nc', 10), 'a b c'));
test('critical urgency always carries emergency numbers', () => {
  const n = normalizeAnalysis({ urgency: 'critical', summary: 's' });
  assert.ok(n.emergency.some(e => e.number === '112'));
});
test('invalid enums fall back safely', () => {
  const n = normalizeAnalysis({ urgency: 'boom', facts: [{ text: 't', status: 'wat' }] });
  assert.equal(n.urgency, 'medium'); assert.equal(n.facts[0].status, 'needs_verification');
});
test('rate limiter blocks after max', () => {
  let blocked = false; for (let i = 0; i < 25; i++) blocked = rateLimited('ip-x', 1000);
  assert.equal(blocked, true);
});
test('invalid timezone falls back to India time', () => {
  assert.equal(sanitizeRequest({ lang: 'en', text: 'x', tz: 'Not/AZone' }).value.tz, 'Asia/Kolkata');
  assert.equal(sanitizeRequest({ lang: 'en', text: 'x', tz: 'Asia/Dubai' }).value.tz, 'Asia/Dubai');
});
