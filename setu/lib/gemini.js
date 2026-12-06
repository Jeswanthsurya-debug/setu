'use strict';
const BASE = 'https://generativelanguage.googleapis.com/v1beta/models/';
/** @returns {(body:object)=>Promise<string>} a function that calls Gemini and returns the text output */
function createGeminiClient({ fetchImpl = (...a) => fetch(...a), key, model, timeoutMs = 25000 }) {
  return async function generate(body) {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), timeoutMs);
    try {
      const r = await fetchImpl(`${BASE}${encodeURIComponent(model)}:generateContent`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body), signal: ctl.signal });
      if (!r.ok) throw new Error('upstream_' + r.status);
      const j = await r.json();
      return (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
    } finally { clearTimeout(timer); }
  };
}
module.exports = { createGeminiClient };
