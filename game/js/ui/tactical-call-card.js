export function renderTacticalCallCard(state) {
  const el = document.getElementById('tactical-call-card');
  if (!el) return;
  const call = state.activeCall;
  if (!call) {
    el.classList.add('hidden');
    return;
  }
  el.classList.remove('hidden');
  const optsHtml = call.options
    .map(
      (o) => `<button type="button" class="tc-opt" data-call-key="${o.key}">
        <kbd>[${o.key}]</kbd>
        <span class="tc-opt-lbl">${o.label}</span>
        <span class="tc-opt-d">${o.delta}</span>
      </button>`
    )
    .join('');
  el.innerHTML = `
    <div class="tc-head">
      <img src="${call.portrait || 'assets/commander.jpg'}" alt="Crew" class="tc-portrait"/>
      <div>
        <div class="tc-spk">${call.speaker}</div>
        <div class="tc-ttl">${call.title}</div>
      </div>
    </div>
    <div class="tc-txt">${call.text}</div>
    <div class="tc-opts">${optsHtml}</div>
    ${state.lastCallOutcome ? `<div class="tc-last">LAST: ${state.lastCallOutcome}</div>` : ''}`;
}
