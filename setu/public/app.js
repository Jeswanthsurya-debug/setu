(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const VOICE = { en: 'en-IN', ta: 'ta-IN', hi: 'hi-IN' };
  const state = { lang: 'en', image: null, plan: null, history: [], rec: null };
  const t = k => (I18N[state.lang][k] ?? I18N.en[k]);
  const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const LOCALE = { en: 'en-IN', ta: 'ta-IN', hi: 'hi-IN' };
  const KEY = 'setu.history';

  function h(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function applyLang(lang) {
    state.lang = lang; document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = t(n.dataset.i18n); });
    document.querySelectorAll('[data-i18n-ph]').forEach(n => { n.placeholder = t(n.dataset.i18nPh); });
    document.querySelectorAll('.langs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    const box = $('samples'); box.replaceChildren();
    t('samples').forEach(([label, text]) => {
      const b = h('button', '', label); b.type = 'button';
      b.addEventListener('click', () => { $('text').value = text; $('text').focus(); });
      box.append(b);
    });
    $('mic').textContent = state.rec ? t('micStop') : t('mic');
    if (state.plan) render(state.plan);
  }

  function downscale(file) {
    return new Promise((resolve, reject) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const s = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        resolve({ mime: 'image/jpeg', data: c.toDataURL('image/jpeg', .8).split(',')[1] });
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('img')); };
      img.src = url;
    });
  }

  async function post(body) {
    const r = await fetch('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ tz: TZ }, body)) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || t('err'));
    return j;
  }

  function render(p) {
    const res = $('results'); res.hidden = false;
    const b = $('banner'); b.className = 'banner u-' + p.urgency; b.replaceChildren(h('strong', '', t('u')[p.urgency]), h('span', '', p.summary));
    const ol = $('actions'); ol.replaceChildren();
    p.done = p.done || {};
    p.actions.forEach((a, i) => {
      const li = h('li'), row = h('div', 'act'), cb = h('input'), lab = h('label');
      cb.type = 'checkbox'; cb.id = 'act' + i; cb.checked = !!p.done[i];
      cb.addEventListener('change', () => { p.done[i] = cb.checked; updateProgress(); });
      lab.htmlFor = cb.id; lab.append(h('b', '', a.step), h('small', '', `${t('who')}: ${a.who} · ${t('when')}: ${a.when}${a.why ? ' · ' + a.why : ''}`));
      row.append(cb, lab); li.append(row); ol.append(li);
    });
    updateProgress(); tick();
    const ul = $('facts'); ul.replaceChildren();
    p.facts.forEach(f => { const li = h('li'); li.append(h('span', 'tag s-' + f.status, t('st')[f.status]), document.createTextNode(f.text)); ul.append(li); });
    const w = $('warnings'); w.replaceChildren(...p.warnings.map(x => h('li', '', x)));
    $('handTo').textContent = p.handoff.to; $('handMsg').textContent = p.handoff.message;
    const em = $('emerg'); em.replaceChildren();
    p.emergency.forEach(e => { const a = h('a', '', `${e.number} ${e.label}`); a.href = 'tel:' + e.number; em.append(a); });
  }

  async function submit(e) {
    e.preventDefault();
    const text = $('text').value.trim();
    if (!text && !state.image) { $('text').focus(); alert(t('empty')); return; }
    const go = $('go'), res = $('results'); go.disabled = true; go.textContent = t('busy'); res.setAttribute('aria-busy', 'true'); Scene.setOrder(0);
    try {
      state.plan = await post({ lang: state.lang, text, image: state.image });
      state.plan.createdAt = Date.now(); state.history = []; render(state.plan); saveHistory(state.plan); Scene.setOrder(1);
      $('banner').scrollIntoView({ behavior: 'smooth', block: 'start' }); $('banner').tabIndex = -1; $('banner').focus({ preventScroll: true });
    } catch (err) {
      res.hidden = false; const b = $('banner'); b.className = 'banner u-critical'; b.replaceChildren(h('strong', '', t('err')), h('span', '', err.message)); const sos = h('a', '', '112'); sos.href = 'tel:112'; b.append(sos);
    } finally { go.disabled = false; go.textContent = t('go'); res.setAttribute('aria-busy', 'false'); }
  }

  function toggleMic() {
    if (!SR) { alert(t('nospeech')); return; }
    const m = $('mic');
    if (state.rec) { state.rec.stop(); return; }
    const r = new SR(); r.lang = VOICE[state.lang]; r.interimResults = false; r.continuous = true;
    const base = $('text').value ? $('text').value + ' ' : '';
    r.onresult = ev => { $('text').value = base + Array.from(ev.results).map(x => x[0].transcript).join(' '); };
    r.onend = () => { state.rec = null; m.setAttribute('aria-pressed', 'false'); m.textContent = t('mic'); };
    r.start(); state.rec = r; m.setAttribute('aria-pressed', 'true'); m.textContent = t('micStop');
  }

  function say(cls, text) { const m = h('div', 'msg ' + cls, text); $('log').append(m); $('log').scrollTop = 1e6; return m; }

  async function chat(e) {
    e.preventDefault();
    const input = $('chatIn'), q = input.value.trim(); if (!q) return; input.value = ''; say('u', q);
    const wait = h('div', 'msg b dots'); wait.append(h('span'), h('span'), h('span')); $('log').append(wait);
    try {
      const { reply } = await post({ mode: 'chat', lang: state.lang, text: q, history: state.history, context: state.plan });
      wait.remove(); say('b', reply);
      state.history.push({ role: 'user', text: q }, { role: 'model', text: reply });
    } catch (err) { wait.remove(); say('b', err.message); }
  }

  function updateProgress() {
    const boxes = Array.from(document.querySelectorAll('#actions input')), n = boxes.filter(b => b.checked).length;
    $('prog').max = boxes.length || 1; $('prog').value = n; $('progTxt').textContent = `${n}/${boxes.length}`;
  }
  function tick() {
    const now = new Date(), c = $('clock');
    c.textContent = now.toLocaleString(LOCALE[state.lang], { dateStyle: 'medium', timeStyle: 'medium' }); c.dateTime = now.toISOString();
    if (state.plan && state.plan.createdAt) {
      const s = Math.max(0, Math.floor((Date.now() - state.plan.createdAt) / 1000)), p2 = n => String(n).padStart(2, '0');
      $('planMeta').textContent = `${t('created')} ${new Date(state.plan.createdAt).toLocaleTimeString(LOCALE[state.lang])} · ${p2(Math.floor(s / 60))}:${p2(s % 60)} ${t('ago')}`;
    }
  }
  function loadHistory() {
    try {
      return (JSON.parse(localStorage.getItem(KEY)) || []).filter(x => x && x.plan && Array.isArray(x.plan.actions) && Array.isArray(x.plan.facts) &&
        Array.isArray(x.plan.warnings) && Array.isArray(x.plan.emergency) && x.plan.handoff && I18N.en.u[x.plan.urgency] && x.plan.createdAt);
    } catch { return []; }
  }
  function saveHistory(p) { try { localStorage.setItem(KEY, JSON.stringify([{ plan: p }, ...loadHistory()].slice(0, 5))); } catch { /* storage blocked */ } renderHistory(); }
  function renderHistory() {
    const list = loadHistory(); $('hist').hidden = !list.length; $('histList').replaceChildren();
    list.forEach(x => {
      const when = new Date(x.plan.createdAt).toLocaleString(LOCALE[state.lang], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      const b = h('button', '', `${when} · ${x.plan.category || x.plan.urgency}`); b.type = 'button';
      b.addEventListener('click', () => { state.plan = x.plan; render(x.plan); Scene.setOrder(1); $('results').scrollIntoView({ behavior: 'smooth' }); });
      $('histList').append(b);
    });
  }
  $('clearHist').addEventListener('click', () => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } renderHistory(); });
  $('loc').addEventListener('click', () => {
    if (!navigator.geolocation) { alert(t('locFail')); return; }
    navigator.geolocation.getCurrentPosition(p => {
      const { latitude: a, longitude: o, accuracy: c } = p.coords;
      $('text').value = ($('text').value + `\n${t('locLabel')}: https://maps.google.com/?q=${a.toFixed(5)},${o.toFixed(5)} (±${Math.round(c)} m)`).trim();
    }, () => alert(t('locFail')), { enableHighAccuracy: true, timeout: 10000 });
  });
  $('share').addEventListener('click', () => {
    const m = `${$('handMsg').textContent}\n${new Date().toLocaleString(LOCALE[state.lang])}`;
    window.open('https://wa.me/?text=' + encodeURIComponent(m), '_blank', 'noopener');
  });
  $('print').addEventListener('click', () => window.print());
  $('demo').addEventListener('click', () => { $('text').value = t('samples')[0][1]; $('input').requestSubmit(); });
  $('input').addEventListener('submit', submit);
  $('mic').addEventListener('click', toggleMic);
  $('photo').addEventListener('change', async ev => {
    const f = ev.target.files[0]; if (!f) { state.image = null; $('photoName').textContent = ''; return; }
    try { state.image = await downscale(f); $('photoName').textContent = f.name; } catch { state.image = null; $('photoName').textContent = ''; }
  });
  $('copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('handMsg').textContent); $('copy').textContent = t('copied'); setTimeout(() => { $('copy').textContent = t('copy'); }, 1500); } catch { /* clipboard blocked */ } });
  document.querySelector('.langs').addEventListener('click', ev => { const l = ev.target.dataset && ev.target.dataset.lang; if (l) applyLang(l); });
  $('botBtn').addEventListener('click', () => {
    const open = $('bot').hidden; $('bot').hidden = !open; $('botBtn').setAttribute('aria-expanded', String(open));
    if (open && !$('log').children.length) say('b', t('hello')); if (open) $('chatIn').focus();
  });
  $('chatForm').addEventListener('submit', chat);
  addEventListener('keydown', ev => { if (ev.key === 'Escape' && !$('bot').hidden) { $('botBtn').click(); $('botBtn').focus(); } });
  applyLang('en'); renderHistory(); tick(); setInterval(tick, 1000);
})();
