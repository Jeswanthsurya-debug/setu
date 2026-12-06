import { LOCALE } from './config.js';
import { $ } from './dom.js';
import { state, t } from './state.js';

const formatters = {};
const dateTime = lang => formatters[lang] || (formatters[lang] = new Intl.DateTimeFormat(LOCALE[lang], { dateStyle: 'medium', timeStyle: 'medium' }));

/** Updates the header clock and the "plan made at ... ago" line. Skips work in background tabs. */
export function tick() {
  if (document.hidden) return;
  const now = new Date(), clock = $('clock');
  clock.textContent = dateTime(state.lang).format(now);
  clock.dateTime = now.toISOString();
  if (state.plan && state.plan.createdAt) {
    const made = new Date(state.plan.createdAt).toLocaleTimeString(LOCALE[state.lang]);
    $('planMeta').textContent = `${t('created')} ${made} · ${window.Utils.formatElapsed(Date.now() - state.plan.createdAt)} ${t('ago')}`;
  }
}
export const startClock = () => { tick(); setInterval(tick, 1000); };
