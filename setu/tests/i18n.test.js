'use strict';
const test = require('node:test'), assert = require('node:assert');
const { loadI18N, read } = require('./helpers');
const I = loadI18N();
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, `${p}${k}.`) : [`${p}${k}`]));
const leaves = (o) => Object.values(o).flatMap(v => (v && typeof v === 'object' ? leaves(v) : [v]));

test('English, Tamil and Hindi expose exactly the same keys', () => {
  const en = flat(I.en).sort();
  assert.deepEqual(flat(I.ta).sort(), en); assert.deepEqual(flat(I.hi).sort(), en);
});
test('no empty translations', () => { for (const l of ['en', 'ta', 'hi']) assert.ok(leaves(I[l]).every(s => String(s).trim().length > 0), l); });
test('Tamil and Hindi are really translated', () => { assert.notEqual(I.ta.title, I.en.title); assert.notEqual(I.hi.title, I.en.title); assert.match(I.ta.title, /[\u0B80-\u0BFF]/); assert.match(I.hi.title, /[\u0900-\u097F]/); });
test('every data-i18n key used in the HTML exists', () => {
  const html = read('public/index.html'); const keys = [...html.matchAll(/data-i18n(?:-ph)?="(\w+)"/g)].map(m => m[1]);
  assert.ok(keys.length > 20); for (const k of keys) assert.ok(k in I.en, 'missing ' + k);
});
