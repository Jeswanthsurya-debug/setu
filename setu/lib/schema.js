'use strict';
const LANGS = { en: 'English', ta: 'Tamil', hi: 'Hindi' };
const URGENCY = ['critical', 'high', 'medium', 'low'];
const STATUS = ['stated', 'inferred', 'needs_verification'];
const MIMES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_TEXT = 6000, MAX_IMG_B64 = 3 * 1024 * 1024;
const EMERGENCY = [{ number: '112', label: 'National emergency' }, { number: '108', label: 'Ambulance' }];

function validTz(z) { try { if (typeof z !== 'string' || z.length > 60) throw 0; new Intl.DateTimeFormat('en', { timeZone: z }); return z; } catch { return 'Asia/Kolkata'; } }
const clip = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);

function sanitizeRequest(b) {
  if (!b || typeof b !== 'object') return { ok: false, error: 'Invalid request body' };
  const lang = LANGS[b.lang] ? b.lang : null;
  if (!lang) return { ok: false, error: 'Unsupported language' };
  const mode = b.mode === 'chat' ? 'chat' : 'analyze';
  const text = clip(b.text, MAX_TEXT);
  let image = null;
  if (b.image) {
    if (!MIMES.includes(b.image.mime) || typeof b.image.data !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(b.image.data))
      return { ok: false, error: 'Unsupported image' };
    if (b.image.data.length > MAX_IMG_B64) return { ok: false, error: 'Image too large' };
    image = { mime: b.image.mime, data: b.image.data };
  }
  if (mode === 'analyze' && !text && !image) return { ok: false, error: 'Add text, voice or a photo' };
  const history = Array.isArray(b.history)
    ? b.history.slice(-6).map(m => ({ role: m && m.role === 'model' ? 'model' : 'user', text: clip(m && m.text, 800) })) : [];
  return { ok: true, value: { tz: validTz(b.tz), lang, mode, text, image, history, context: b.context && typeof b.context === 'object' ? b.context : null } };
}

function normalizeAnalysis(r) {
  r = r && typeof r === 'object' ? r : {};
  const arr = (a, n) => (Array.isArray(a) ? a.slice(0, n) : []);
  const urgency = URGENCY.includes(r.urgency) ? r.urgency : 'medium';
  const out = {
    summary: clip(r.summary, 400), urgency, category: clip(r.category, 60),
    confidence: Math.min(1, Math.max(0, Number(r.confidence) || 0)),
    facts: arr(r.facts, 12).map(f => ({ text: clip(f && f.text, 240), status: STATUS.includes(f && f.status) ? f.status : 'needs_verification', source: clip(f && f.source, 80) })),
    actions: arr(r.actions, 8).map(a => ({ step: clip(a && a.step, 240), who: clip(a && a.who, 60), when: clip(a && a.when, 60), why: clip(a && a.why, 200) })),
    handoff: { to: clip(r.handoff && r.handoff.to, 80), message: clip(r.handoff && r.handoff.message, 700) },
    warnings: arr(r.warnings, 5).map(w => clip(w, 200)),
    emergency: arr(r.emergency, 5).map(e => ({ number: clip(e && e.number, 8).replace(/[^\d]/g, ''), label: clip(e && e.label, 40) })).filter(e => e.number)
  };
  if ((urgency === 'critical' || urgency === 'high') && !out.emergency.length) out.emergency = EMERGENCY;
  return out;
}

const hits = new Map();
function rateLimited(ip, now = Date.now(), max = 20, windowMs = 60000) {
  const arr = (hits.get(ip) || []).filter(t => now - t < windowMs);
  arr.push(now); hits.set(ip, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > max;
}

const T = (type, extra) => Object.assign({ type }, extra);
const RESPONSE_SCHEMA = T('OBJECT', { required: ['summary', 'urgency', 'category', 'confidence', 'facts', 'actions', 'handoff'], properties: {
  summary: T('STRING'), urgency: T('STRING', { enum: URGENCY }), category: T('STRING'), confidence: T('NUMBER'),
  facts: T('ARRAY', { items: T('OBJECT', { required: ['text', 'status'], properties: { text: T('STRING'), status: T('STRING', { enum: STATUS }), source: T('STRING') } }) }),
  actions: T('ARRAY', { items: T('OBJECT', { required: ['step', 'who', 'when'], properties: { step: T('STRING'), who: T('STRING'), when: T('STRING'), why: T('STRING') } }) }),
  handoff: T('OBJECT', { required: ['to', 'message'], properties: { to: T('STRING'), message: T('STRING') } }),
  warnings: T('ARRAY', { items: T('STRING') }),
  emergency: T('ARRAY', { items: T('OBJECT', { required: ['number', 'label'], properties: { number: T('STRING'), label: T('STRING') } }) })
} });

module.exports = { validTz, LANGS, sanitizeRequest, normalizeAnalysis, rateLimited, RESPONSE_SCHEMA, clip };
