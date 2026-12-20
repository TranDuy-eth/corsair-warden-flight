import { REFIT_CATALOG } from '../hangar/refit-and-field-repair.js';

export function renderDebriefAndHangar(state) {
  const el = document.getElementById('debrief-hangar-overlay');
  if (!el) return;
  const show = Boolean(state.debriefOpen || state.lastTouchdown);
  el.classList.toggle('hidden', !show);
  if (!show) return;
  const td = state.lastTouchdown || {};
  const grade = td.grade || 'S';
  const sink = Math.round(td.vsiFpm ?? -114);
  const offset = Number(td.centerOffset ?? 0.4).toFixed(1);
  const rwy = td.runwayId || 'RWY 27';
  const buttons = REFIT_CATALOG.map(
    (r) => `<button type="button" class="dh-refit" data-refit-id="${r.id}">
      <kbd>[${r.key}]</kbd> <b>${r.label}</b><span>${r.effect}</span>
    </button>`
  ).join('');
  el.innerHTML = `
    <div class="dh-top">
      <div class="dh-grade">GRADE ${grade}</div>
      <div class="dh-metrics">
        <div class="dh-main">${rwy} · SINK ${sink} FPM · CENTERLINE ${offset}M</div>
        <div class="dh-sub">24 SORTIES · 6 KINDS · 4 AIRFRAMES · PTS ${state.score ?? 2150}</div>
      </div>
    </div>
    <div class="dh-refits">${buttons}</div>`;
}
