'use strict';
const { LANGS, sanitizeRequest, normalizeAnalysis, rateLimited } = require('../lib/schema');
const { createGeminiClient } = require('../lib/gemini');
const { stamp, analyzeBody, chatBody } = require('../lib/prompt');
const { makeCache } = require('../lib/cache');

const DEFAULT_MODEL = 'gemini-3.5-flash';
const clientIp = req => { const h = req.headers || {}; return String(h['x-real-ip'] || h['x-vercel-forwarded-for'] || h['x-forwarded-for'] || 'local').split(',')[0].trim(); };

/** Builds the request handler. `fetchImpl` is injectable so tests never touch the network. */
function createHandler({ fetchImpl } = {}) {
  const cache = makeCache();
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
    const key = process.env.GEMINI_API_KEY;
    if (!key) return res.status(500).json({ error: 'Server is not configured' });
    if (rateLimited(clientIp(req))) return res.status(429).json({ error: 'Too many requests. Wait a minute.' });
    const parsed = sanitizeRequest(req.body);
    if (!parsed.ok) return res.status(400).json({ error: parsed.error });
    const { tz, lang, mode, text, image, history, context } = parsed.value;
    const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
    const generate = createGeminiClient({ fetchImpl, key, model });
    const input = { language: LANGS[lang], when: stamp(tz), text, image, history, context };
    try {
      if (mode === 'chat') return res.status(200).json({ reply: (await generate(chatBody(input))).slice(0, 1200) });
      const ck = cache.key(model, lang, text, image ? image.data : ''), hit = cache.get(ck);
      if (hit) { res.setHeader('X-Cache', 'HIT'); return res.status(200).json(hit); }
      const plan = normalizeAnalysis(JSON.parse(await generate(analyzeBody(input))));
      cache.set(ck, plan); res.setHeader('X-Cache', 'MISS');
      return res.status(200).json(plan);
    } catch {
      return res.status(502).json({ error: 'The AI service did not respond. If this is an emergency, call 112.' });
    }
  };
}
module.exports = createHandler();
module.exports.createHandler = createHandler;
