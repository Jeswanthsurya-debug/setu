/* Pure helpers, shared by the browser (window.Utils) and the unit tests (require). */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Utils = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /** @param {number} ms elapsed milliseconds @returns {string} mm:ss */
  function formatElapsed(ms) {
    const s = Math.max(0, Math.floor(ms / 1000)), p = n => String(n).padStart(2, '0');
    return `${p(Math.floor(s / 60))}:${p(s % 60)}`;
  }
  /** Shape check for a stored plan, so tampered localStorage can never break rendering. */
  function isValidPlan(p, urgencies) {
    return !!p && ['actions', 'facts', 'warnings', 'emergency'].every(k => Array.isArray(p[k])) &&
      !!p.handoff && urgencies.includes(p.urgency) && Number.isFinite(p.createdAt);
  }
  /** @returns {Array} at most `max` valid saved plans from a raw localStorage string */
  function parseHistory(raw, urgencies, max = 5) {
    let list; try { list = JSON.parse(raw); } catch { return []; }
    return Array.isArray(list) ? list.filter(x => x && isValidPlan(x.plan, urgencies)).slice(0, max) : [];
  }
  return { formatElapsed, isValidPlan, parseHistory };
});
