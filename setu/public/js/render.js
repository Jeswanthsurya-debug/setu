import { $, h } from './dom.js';
import { state, t } from './state.js';
import { tick } from './clock.js';

export function updateProgress() {
  const boxes = Array.from(document.querySelectorAll('#actions input'));
  $('prog').max = boxes.length || 1;
  $('prog').value = boxes.filter(b => b.checked).length;
  $('progTxt').textContent = `${$('prog').value}/${boxes.length}`;
}

function renderActions(plan) {
  const list = $('actions'); list.replaceChildren(); plan.done = plan.done || {};
  plan.actions.forEach((a, i) => {
    const li = h('li'), row = h('div', 'act'), box = h('input'), label = h('label');
    box.type = 'checkbox'; box.id = 'act' + i; box.checked = !!plan.done[i];
    box.addEventListener('change', () => { plan.done[i] = box.checked; updateProgress(); });
    label.htmlFor = box.id;
    label.append(h('b', '', a.step), h('small', '', `${t('who')}: ${a.who} · ${t('when')}: ${a.when}${a.why ? ' · ' + a.why : ''}`));
    row.append(box, label); li.append(row); list.append(li);
  });
}

/** Paints a validated plan into the results panels. */
export function render(plan) {
  $('results').hidden = false;
  const banner = $('banner');
  banner.className = 'banner u-' + plan.urgency;
  banner.replaceChildren(h('strong', '', t('u')[plan.urgency]), h('span', '', plan.summary));
  renderActions(plan);
  $('facts').replaceChildren(...plan.facts.map(f => { const li = h('li'); li.append(h('span', 'tag s-' + f.status, t('st')[f.status]), document.createTextNode(f.text)); return li; }));
  $('warnings').replaceChildren(...plan.warnings.map(w => h('li', '', w)));
  $('handTo').textContent = plan.handoff.to; $('handMsg').textContent = plan.handoff.message;
  $('emerg').replaceChildren(...plan.emergency.map(e => { const a = h('a', '', `${e.number} ${e.label}`); a.href = 'tel:' + e.number; return a; }));
  updateProgress(); tick();
}

export function showError(message) {
  const results = $('results'), banner = $('banner'), sos = h('a', '', '112');
  results.hidden = false; results.classList.add('failed');
  sos.href = 'tel:112';
  banner.className = 'banner u-critical';
  banner.replaceChildren(h('strong', '', t('err')), h('span', '', message), sos);
}
