import { $, h } from './dom.js';
import { state, t } from './state.js';
import { post } from './api.js';

function say(kind, text) { const m = h('div', 'msg ' + kind, text); $('log').append(m); $('log').scrollTop = $('log').scrollHeight; }

async function send(ev) {
  ev.preventDefault();
  const input = $('chatIn'), question = input.value.trim();
  if (!question) return;
  input.value = ''; say('u', question);
  const waiting = h('div', 'msg b dots'); waiting.append(h('span'), h('span'), h('span')); $('log').append(waiting);
  try {
    const { reply } = await post({ mode: 'chat', lang: state.lang, text: question, history: state.history, context: state.plan });
    waiting.remove(); say('b', reply);
    state.history.push({ role: 'user', text: question }, { role: 'model', text: reply });
  } catch (err) { waiting.remove(); say('b', err.message); }
}

function toggle() {
  const opening = $('bot').hidden;
  $('bot').hidden = !opening; $('botBtn').setAttribute('aria-expanded', String(opening));
  if (opening && !$('log').children.length) say('b', t('hello'));
  if (opening) $('chatIn').focus();
}

export function initChat() {
  $('botBtn').addEventListener('click', toggle);
  $('chatForm').addEventListener('submit', send);
  addEventListener('keydown', ev => { if (ev.key === 'Escape' && !$('bot').hidden) { toggle(); $('botBtn').focus(); } });
}
