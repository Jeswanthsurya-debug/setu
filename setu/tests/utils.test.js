'use strict';
const test = require('node:test'), assert = require('node:assert');
const { formatElapsed, parseHistory } = require('../public/utils');
const U = ['critical', 'high', 'medium', 'low'];
const plan = (o = {}) => ({ plan: { actions: [], facts: [], warnings: [], emergency: [], handoff: { to: '', message: '' }, urgency: 'high', createdAt: 1, ...o } });

test('formatElapsed formats and clamps', () => { assert.equal(formatElapsed(0), '00:00'); assert.equal(formatElapsed(65000), '01:05'); assert.equal(formatElapsed(-5000), '00:00'); });
test('parseHistory survives garbage', () => { for (const bad of [null, '', 'nope', '{}', '[1,2]']) assert.deepEqual(parseHistory(bad, U), []); });
test('parseHistory drops tampered plans and caps at 5', () => {
  const raw = JSON.stringify([plan(), plan({ urgency: 'boom' }), plan({ actions: 'x' }), ...Array.from({ length: 8 }, () => plan())]);
  assert.equal(parseHistory(raw, U).length, 5);
});
