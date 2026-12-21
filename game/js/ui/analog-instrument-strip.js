export function renderAnalogInstrumentStrip(state) {
  const root = document.getElementById('analog-binnacle');
  if (!root) return;
  if (!root.dataset.built) { build(root); root.dataset.built = '1'; }
  const isCockpit = state.cameraMode === 'cockpit' || state.viewMode === 'cockpit';
  root.classList.toggle('cockpit-collapsed', isCockpit);
  const spd = Math.round(state.speedKt ?? 160), altFt = Math.round((state.altitudeM ?? state.y ?? 120) * 3.28084);
  const p = Math.max(-35, Math.min(35, (state.pitch ?? 0) * R2D)), r = (state.roll ?? 0) * R2D;
  const hdg = (((state.yaw ?? 0) * R2D) % 360 + 360) % 360, thr = Math.round((state.throttle ?? .75) * 100);
  const fuel = Math.round(state.fuelPct ?? 84), flp = state.flapsDeg ?? Math.round((state.flaps ?? 0) * 30);
  const gr = (state.gear ?? 0) > .5, bo = Math.max(-18, Math.min(18, (state.rudderInput ?? 0) * 18));
  const ice = Boolean(state.carbIceWarn || (state.iceZones?.carb ?? 0) >= 25), bgo = Boolean(state.bingoFuelWarn || fuel <= (state.bingoFuelPct ?? 20));
  const $ = (id) => document.getElementById(id), lp = (id, c, t) => { const e = $(id); if (e) { e.className = `lamp ${c}`; if (t) e.textContent = t; } };
  lp('l-os', spd >= (state.stallKt ?? 58) * 1.1 && spd <= (gr ? 145 : 225) ? 'ok' : '');
  lp('l-bl', Math.abs(bo) < 6 ? 'ok' : 'warn'); lp('l-ic', ice ? 'danger' : ''); lp('l-bg', bgo ? 'danger' : '');
  lp('l-gr', gr ? 'ok' : '', gr ? 'GEAR DN' : 'GEAR UP'); lp('l-fl', flp > 0 ? 'warn' : '', `FLAPS ${flp}°`);
  if (isCockpit) return;
  const tf = (id, v) => $(id)?.setAttribute('transform', v), tx = (id, v) => { const e = $(id); if (e) e.textContent = v; };
  tf('a-asi-n', `rotate(${(-120 + Math.min(240, spd)).toFixed(1)} 44 44)`); tx('a-asi-t', spd);
  tf('a-adi-b', `rotate(${(-r).toFixed(1)} 44 44) translate(0 ${(p * .9).toFixed(1)})`);
  tf('a-alt-1', `rotate(${(altFt / 1e4 * 360).toFixed(1)} 44 44)`);
  tf('a-alt-2', `rotate(${((altFt % 1e3) / 1e3 * 360).toFixed(1)} 44 44)`); tx('a-alt-t', String(altFt).padStart(4, '0'));
  tf('a-slp-w', `rotate(${(-r * .85).toFixed(1)} 44 30)`); $('a-slp-b')?.setAttribute('cx', (44 + bo).toFixed(1));
  tf('a-hdg-r', `rotate(${(-hdg).toFixed(1)} 44 44)`); tx('a-hdg-t', String(Math.round(hdg)).padStart(3, '0'));
  tf('a-rpm-n', `rotate(${(-115 + thr * 2.3).toFixed(1)} 44 44)`); tx('a-rpm-t', `${thr}%`); tx('a-f-t', `F ${fuel}%`);
  const fa = $('a-f-arc'); if (fa) { fa.style.strokeDashoffset = (90 * (1 - Math.max(0, Math.min(1, fuel / 100)))).toFixed(1); fa.setAttribute('stroke', bgo ? '#f87171' : fuel < 35 ? '#fbbf24' : '#4ade80'); }
  if ($('lv-t')) $('lv-t').style.bottom = `${Math.max(4, Math.min(82, thr * .8))}%`;
  if ($('lv-f')) $('lv-f').style.bottom = `${Math.max(4, Math.min(82, flp / 30 * 80))}%`;
  tx('vl-t', `THR ${thr}%`); tx('vl-f', `FLP ${flp}°`);
}
const R2D = 180 / Math.PI;
const dial = (l, b) => `<div class="ana-dial"><svg viewBox="0 0 88 88"><circle cx="44" cy="44" r="41" fill="#29231d" stroke="#85653d" stroke-width="2.2"/><circle cx="44" cy="44" r="36" fill="url(#ag)" stroke="#c9934c" stroke-width="1.2"/>${b}<circle cx="44" cy="44" r="3.2" fill="#d9a459"/></svg><span class="ana-lbl">${l}</span></div>`;
const txt = (id, y, v, sz = 10.5, f = '#fde68a') => `<text id="${id}" x="44" y="${y}" text-anchor="middle" fill="${f}" font-size="${sz}" font-weight="700">${v}</text>`;
function tk(n, r1, r2, c = '#f3c677') {
  let s = ''; for (let i = 0; i < n; i++) { const a = (i / n * 360 - 90) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a); s += `<line x1="${(44 + ca * r1).toFixed(1)}" y1="${(44 + sa * r1).toFixed(1)}" x2="${(44 + ca * r2).toFixed(1)}" y2="${(44 + sa * r2).toFixed(1)}" stroke="${c}" stroke-width="${i % 2 ? 1 : 1.8}"/>`; } return s;
}
function build(root) {
  const defs=`<svg width="0" height="0" style="position:absolute"><defs><radialGradient id="ag" cx="50%" cy="38%" r="62%"><stop offset="0%" stop-color="#3a2914"/><stop offset="70%" stop-color="#19130b"/><stop offset="100%" stop-color="#0b0805"/></radialGradient><clipPath id="ac"><circle cx="44" cy="44" r="33"/></clipPath></defs></svg>`;
  const d=[
    dial('ASI KT',`${tk(12,28,34)}<path d="M22 65A28 28 0 0168 25" fill="none" stroke="#4ade80" stroke-width="2.4"/>${txt('a-asi-t',61,'168',11)}<g id="a-asi-n"><line x1="44" y1="44" x2="44" y2="14" stroke="#fbbf24" stroke-width="2.8" stroke-linecap="round"/></g>`),
    dial('ADI',`<g clip-path="url(#ac)"><g id="a-adi-b"><rect x="-10" y="-12" width="108" height="56" fill="#2563a8"/><rect x="-10" y="44" width="108" height="58" fill="#7c4a1e"/><line x1="-10" y1="44" x2="98" y2="44" stroke="#fff7ed" stroke-width="2"/><line x1="28" y1="32" x2="60" y2="32" stroke="#fde68a"/><line x1="28" y1="56" x2="60" y2="56" stroke="#fde68a"/></g></g><path d="M23 44h13l4 4 4-4 4 4 4-4h13" fill="none" stroke="#fbbf24" stroke-width="2.2"/>`),
    dial('ALT FT',`${tk(10,28,34)}${txt('a-alt-t',62,'0390')}<g id="a-alt-1"><line x1="44" y1="44" x2="44" y2="22" stroke="#f59e0b" stroke-width="3.2" stroke-linecap="round"/></g><g id="a-alt-2"><line x1="44" y1="44" x2="44" y2="14" stroke="#fef3c7" stroke-width="2" stroke-linecap="round"/></g>`),
    dial('SLIP',`<rect x="18" y="49" width="52" height="11" rx="5.5" fill="#17202b" stroke="#d9a459"/><line x1="39" y1="49" x2="39" y2="60" stroke="#fde68a"/><line x1="49" y1="49" x2="49" y2="60" stroke="#fde68a"/><circle id="a-slp-b" cx="44" cy="54.5" r="4.2" fill="#fef3c7"/><g id="a-slp-w"><line x1="25" y1="30" x2="63" y2="30" stroke="#fbbf24" stroke-width="3"/><line x1="44" y1="30" x2="44" y2="18" stroke="#fbbf24" stroke-width="2.5"/></g>`),
    dial('COMPASS',`<g id="a-hdg-r">${tk(8,28,34,'#fde68a')}<text x="44" y="21" text-anchor="middle" fill="#fbbf24" font-size="8.5" font-weight="700">N</text><text x="68" y="47" text-anchor="middle" fill="#fde68a" font-size="8">E</text><text x="44" y="72" text-anchor="middle" fill="#fde68a" font-size="8">S</text><text x="20" y="47" text-anchor="middle" fill="#fde68a" font-size="8">W</text></g><polygon points="44,12 40,20 48,20" fill="#fb923c"/>${txt('a-hdg-t',50,'340',11,'#fef3c7')}`),
    dial('RPM/FUEL',`${tk(8,29,34)}<path d="M20 62A28 28 0 0168 62" fill="none" stroke="#475569" stroke-width="4"/><path id="a-f-arc" d="M20 62A28 28 0 0168 62" fill="none" stroke="#4ade80" stroke-width="4" stroke-dasharray="90" stroke-dashoffset="16"/>${txt('a-rpm-t',50,'84%')}${txt('a-f-t',65,'F 84%',8.5,'#86efac')}<g id="a-rpm-n"><line x1="44" y1="44" x2="44" y2="17" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round"/></g>`),
  ].join('');
  root.innerHTML=`${defs}<div class="ana-dials">${d}</div><div class="ana-lamps"><div id="l-os" class="lamp ok">ON SPEED</div><div id="l-bl" class="lamp ok">BALL CENTRED</div><div id="l-ic" class="lamp">CARB ICE</div><div id="l-bg" class="lamp">BINGO FUEL</div><div id="l-gr" class="lamp">GEAR DN</div><div id="l-fl" class="lamp">FLAPS 0°</div></div><div class="ana-quad"><div class="lever-col"><div class="lever-track"><div id="lv-t" class="lever-knob amber"></div></div><span id="vl-t">THR 84%</span></div><div class="lever-col"><div class="lever-track"><div id="lv-f" class="lever-knob cyan"></div></div><span id="vl-f">FLP 0°</span></div></div><div class="ana-legend">W/S Pitch · A/D Roll · Q/E Yaw · Shift/Ctrl Thr · G Gear · F Flaps · Space Drop · 1/2/3 Radio · C Cam · F1-F3 Refit · P Brief</div>`;
}
