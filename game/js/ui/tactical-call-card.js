export function renderTacticalCallCard(state) {
  const wb = document.getElementById('weight-drop-banner');
  if (wb) {
    const drops = state.cargoDrops ?? 0, kg = state.massDropKg ?? drops * 120;
    const showDrop = drops > 0 && !state.debriefOpen;
    wb.classList.toggle('hidden', !showDrop);
    if (showDrop) wb.textContent = `${drops} PODS AWAY · -${kg} KG → STALL ${state.stallBeforeKt ?? 63}→${Math.round(state.stallKt ?? 57)} KT · CLIMB +${state.climbGainFpm ?? 390} FPM`;
  }
  const el = document.getElementById('tactical-call-card');
  if (!el) return;
  const call = state.activeCall;
  if (!call || state.debriefOpen) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  el.innerHTML = `<div class="tc-head"><img src="${call.portrait || 'assets/commander.jpg'}" alt="Crew" class="tc-portrait"/><div><div class="tc-spk">${call.speaker}</div><div class="tc-ttl">${call.title}</div></div></div><div class="tc-txt">${call.text}</div><div class="tc-opts">${call.options.map((o) => `<button type="button" class="tc-opt" data-call-key="${o.key}"><kbd>[${o.key}]</kbd><span class="tc-opt-lbl">${o.label}</span><span class="tc-opt-d">${o.delta}</span></button>`).join('')}</div>${state.lastCallOutcome ? `<div class="tc-last">LAST: ${state.lastCallOutcome}</div>` : ''}`;
}
