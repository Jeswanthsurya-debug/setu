'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '..');
exports.root = root;
exports.read = p => fs.readFileSync(path.join(root, p), 'utf8');
exports.loadI18N = () => { const ctx = {}; ctx.window = ctx; vm.createContext(ctx); ['public/i18n.js', 'public/i18n2.js'].forEach(f => vm.runInContext(exports.read(f), ctx)); return ctx.I18N; };
exports.mkRes = () => ({ h: {}, code: 200, body: null, setHeader(k, v) { this.h[k] = v; }, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; } });
exports.gemini = out => async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: typeof out === 'string' ? out : JSON.stringify(out) }] } }] }) });
