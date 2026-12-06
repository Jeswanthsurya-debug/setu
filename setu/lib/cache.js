'use strict';
const crypto = require('node:crypto');
/** Tiny LRU+TTL cache so repeated identical requests never hit the model twice. */
function makeCache(max = 50, ttlMs = 60000) {
  const m = new Map();
  return {
    key: (...parts) => crypto.createHash('sha256').update(parts.join('\u0001')).digest('hex'),
    get(k, now = Date.now()) {
      const e = m.get(k); if (!e) return undefined;
      if (now - e.t > ttlMs) { m.delete(k); return undefined; }
      m.delete(k); m.set(k, e); return e.v;
    },
    set(k, v, now = Date.now()) { m.set(k, { v, t: now }); if (m.size > max) m.delete(m.keys().next().value); }
  };
}
module.exports = { makeCache };
