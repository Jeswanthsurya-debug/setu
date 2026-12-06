import { FONTS } from './config.js';
import { $, h } from './dom.js';
import { state, t } from './state.js';
import { render } from './render.js';
import { tick } from './clock.js';

const loadedFonts = new Set();
function loadFont(lang) {
  if (!FONTS[lang] || loadedFonts.has(lang)) return;
  loadedFonts.add(lang);
  const link = h('link'); link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${FONTS[lang]}&display=swap`; document.head.append(link);
}

function renderSamples() {
  const box = $('samples'); box.replaceChildren();
  t('samples').forEach(([label, text]) => {
    const btn = h('button', '', label); btn.type = 'button';
    btn.addEventListener('click', () => { $('text').value = text; $('text').focus(); });
    box.append(btn);
  });
}

/** Switches every translated string, the page language, fonts and re-renders any open plan. */
export function applyLang(lang) {
  state.lang = lang; document.documentElement.lang = lang; loadFont(lang);
  document.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = t(n.dataset.i18n); });
  document.querySelectorAll('[data-i18n-ph]').forEach(n => { n.placeholder = t(n.dataset.i18nPh); });
  document.querySelectorAll('.langs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  renderSamples();
  $('mic').textContent = state.rec ? t('micStop') : t('mic');
  if (state.plan) render(state.plan);
  tick();
}
