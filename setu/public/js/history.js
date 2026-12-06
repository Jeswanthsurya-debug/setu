import { HISTORY_KEY, LOCALE, MAX_HISTORY } from './config.js';
import { $, h } from './dom.js';
import { state } from './state.js';
import { render } from './render.js';

const urgencies = () => Object.keys(window.I18N.en.u);
export function loadHistory() {
  try { return window.Utils.parseHistory(localStorage.getItem(HISTORY_KEY), urgencies(), MAX_HISTORY); } catch { return []; }
}
export function renderHistory() {
  const items = loadHistory(), box = $('histList');
  $('hist').hidden = !items.length; box.replaceChildren();
  items.forEach(({ plan }) => {
    const when = new Date(plan.createdAt).toLocaleString(LOCALE[state.lang], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const btn = h('button', '', `${when} · ${plan.category || plan.urgency}`); btn.type = 'button';
    btn.addEventListener('click', () => { state.plan = plan; render(plan); window.Scene.setOrder(1); $('results').scrollIntoView({ behavior: 'smooth' }); });
    box.append(btn);
  });
}
export function saveHistory(plan) {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify([{ plan }, ...loadHistory()].slice(0, MAX_HISTORY))); } catch { /* storage blocked */ }
  renderHistory();
}
export function clearHistory() { try { localStorage.removeItem(HISTORY_KEY); } catch { /* ignore */ } renderHistory(); }
