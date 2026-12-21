export function renderDebriefAndHangar(state) {
  const el = document.getElementById('debrief-hangar-overlay');
  if (!el) return;
  const show = Boolean(state.debriefOpen || state.lastTouchdown);
  el.classList.toggle('hidden', !show);
  if (!show) return;
  const td = state.lastTouchdown || {}, grade = td.grade || 'S', sink = Math.round(td.vsiFpm ?? -112);
  const offset = Number(td.centerOffset ?? 0.3).toFixed(1), rwy = td.runwayId || 'RWY 27';
  const roll = td.usableRunwayM ?? state.tideMargin?.usableRunwayM ?? 274;
  const pts = (state.approachRibbon || [120, 96, 74, 54, 38, 22, 11, 2]).map((v, i, a) => `${(i / (a.length - 1) * 110 + 4).toFixed(1)},${(38 - Math.min(34, v * .28)).toFixed(1)}`).join(' ');
  const buttons = REFIT_CATALOG.map((r) => `<button type="button" class="dh-refit" data-refit-id="${r.id}"><kbd>[${r.key}]</kbd> <b>${r.label}</b><span>${r.effect}</span></button>`).join('');
  el.innerHTML = `<div class="dh-top"><div class="dh-grade">GRADE ${grade}</div><div class="dh-metrics"><div class="dh-main">${rwy} · SINK ${sink} FPM · CENTERLINE ${offset}M · TIDE ROLLOUT ${roll}M</div><div class="dh-sub">24 SORTIES · 6 KINDS · 4 AIRFRAMES · PTS ${state.score ?? 2150}</div></div><svg class="dh-spark" viewBox="0 0 118 42" aria-label="Glidepath"><line x1="4" y1="6" x2="114" y2="38" stroke="rgba(251,191,36,.45)" stroke-dasharray="3 2"/><polyline points="${pts}" fill="none" stroke="#4ade80" stroke-width="2.2"/><circle cx="114" cy="38" r="2.8" fill="#facc15"/></svg></div><div class="dh-refits">${buttons}</div>`;
}
import { REFIT_CATALOG } from '../hangar/refit-and-field-repair.js';
