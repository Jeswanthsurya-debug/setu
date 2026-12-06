/** Entry point: wires the DOM events to the feature modules. */
import { $ } from './dom.js';
import { state, t } from './state.js';
import { post } from './api.js';
import { render, showError } from './render.js';
import { startClock } from './clock.js';
import { applyLang } from './lang.js';
import { renderHistory, saveHistory, clearHistory } from './history.js';
import { downscale, toggleMic, addLocation, shareOnWhatsApp } from './media.js';
import { initChat } from './chat.js';

async function submit(ev) {
  ev.preventDefault();
  const text = $('text').value.trim();
  if (!text && !state.image) { $('text').focus(); alert(t('empty')); return; }
  const go = $('go'), results = $('results');
  results.classList.remove('failed'); go.disabled = true; go.textContent = t('busy'); results.setAttribute('aria-busy', 'true');
  window.Scene.setOrder(0);
  try {
    state.plan = await post({ lang: state.lang, text, image: state.image });
    state.plan.createdAt = Date.now(); state.history = [];
    render(state.plan); saveHistory(state.plan); window.Scene.setOrder(1);
    const banner = $('banner'); banner.scrollIntoView({ behavior: 'smooth', block: 'start' }); banner.tabIndex = -1; banner.focus({ preventScroll: true });
  } catch (err) { showError(err.message); }
  finally { go.disabled = false; go.textContent = t('go'); results.setAttribute('aria-busy', 'false'); }
}

async function pickPhoto(ev) {
  const file = ev.target.files[0];
  try { state.image = file ? await downscale(file) : null; $('photoName').textContent = file && state.image ? file.name : ''; }
  catch { state.image = null; $('photoName').textContent = ''; }
}

async function copyMessage() {
  try { await navigator.clipboard.writeText($('handMsg').textContent); $('copy').textContent = t('copied'); setTimeout(() => { $('copy').textContent = t('copy'); }, 1500); }
  catch { /* clipboard blocked */ }
}

$('input').addEventListener('submit', submit);
$('photo').addEventListener('change', pickPhoto);
$('mic').addEventListener('click', toggleMic);
$('loc').addEventListener('click', addLocation);
$('share').addEventListener('click', shareOnWhatsApp);
$('print').addEventListener('click', () => window.print());
$('copy').addEventListener('click', copyMessage);
$('clearHist').addEventListener('click', clearHistory);
$('demo').addEventListener('click', () => { $('text').value = t('samples')[0][1]; $('input').requestSubmit(); });
document.querySelector('.langs').addEventListener('click', ev => { if (ev.target.dataset && ev.target.dataset.lang) applyLang(ev.target.dataset.lang); });
initChat(); applyLang('en'); renderHistory(); startClock();
