const R2D = 180 / Math.PI;

function buildCompass(track) {
  const lbl = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  let h = '';
  for (let d = -180; d <= 540; d += 15) {
    const n = ((d % 360) + 360) % 360;
    h += `<span class="compass-tick" style="left:${(d + 180) * 3.4}px">${lbl[n] ?? String(n).padStart(3, '0')}</span>`;
  }
  track.innerHTML = h;
}

function buildTape(el, val, step, pxPerUnit) {
  if (!el) return;
  const base = Math.floor(val / step) * step;
  let h = '';
  for (let i = -3; i <= 3; i++) {
    const v = base + i * step;
    if (v < 0) continue;
    const top = 50 + ((val - v) * pxPerUnit / 150) * 50;
    if (top < 6 || top > 94) continue;
    h += `<div class="vt-item" style="top:${top.toFixed(1)}%"><span>${Math.round(v)}</span></div>`;
  }
  el.innerHTML = h;
}

export function renderPrimaryFlightTapes(state) {
  const spdKt = Math.round(state.speedKt ?? 160);
  const altFt = Math.round((state.altitudeM ?? state.y ?? 120) * 3.28084);
  const hdgDeg = (((state.yaw ?? 0) * R2D) % 360 + 360) % 360;
  const vsiFpm = Math.round(state.vsiFpm ?? 0);
  const aoa = Number(state.aoaDeg ?? 2.0);

  const track = document.getElementById('compass-track');
  if (track) {
    if (!track.dataset.built) {
      buildCompass(track);
      track.dataset.built = '1';
    }
    const w = track.parentElement?.clientWidth || 292;
    track.style.transform = `translateX(${(w / 2 - (hdgDeg + 180) * 3.4).toFixed(1)}px)`;
  }

  const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  set('hdg-readout', `${String(Math.round(hdgDeg)).padStart(3, '0')}°`);
  set('spd-readout', String(spdKt));
  set('alt-readout', String(altFt).padStart(4, '0'));
  set('mach-aoa-readout', `AOA ${aoa >= 0 ? '+' : ''}${aoa.toFixed(1)}°`);
  set('vsi-readout', `${vsiFpm >= 0 ? '+' : ''}${vsiFpm} FPM`);
  set('wind-readout', `WIND ${String(Math.round(state.windDirDeg ?? 270)).padStart(3, '0')}°/${Math.round(state.windKt ?? 12)}KT`);
  buildTape(document.getElementById('spd-ticks'), spdKt, 20, 2);
  buildTape(document.getElementById('alt-ticks'), altFt, 200, .22);
  const papi = document.getElementById('papi-dots');
  if (papi) papi.innerHTML = (state.papiDots || [1, 1, 0, 0]).map((w) => `<span class="papi-dot ${w ? 'w' : 'r'}"></span>`).join('');
  document.getElementById('pitch-ladder')?.setAttribute('transform', `translate(400,260) rotate(${(-(state.roll ?? 0) * R2D).toFixed(2)}) translate(0,${((state.pitch ?? 0) * R2D * 4.8).toFixed(1)})`);
  document.getElementById('fpv-marker')?.setAttribute('transform', `translate(${(400 + Math.max(-40, Math.min(40, (state.rudderInput ?? 0) * 26))).toFixed(1)},${(260 + Math.max(-50, Math.min(50, aoa * 4))).toFixed(1)})`);
  document.getElementById('hud-warning')?.setAttribute('visibility', state.stallWarn ? 'visible' : 'hidden');
}
