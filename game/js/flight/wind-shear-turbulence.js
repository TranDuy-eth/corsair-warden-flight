// Fjord crosswinds, leeward ridge downdrafts, canyon shear, and weather-preset gusts.
import { DEG_TO_RAD, KT_TO_MS, clamp, round1, round2 } from './aerodynamics-lift-drag.js';
export function sampleFjordWindAndShear(state, time = 0) {
  const s = state, [mult, gustAmp, draftAmp, turb] = getShearProfile(s.weatherPreset);
  const phase = (s.x || 0) * 0.0041 + (s.z || 0) * 0.0037;
  const wave = Math.sin(time * 0.73 + phase) * 0.58 + Math.cos(time * 1.61 - phase * 0.7) * 0.42;
  const gustKt = wave * gustAmp, altShear = clamp(0.72 + Math.max(0, s.y || 0) / 520, 0.72, 1.38);
  const effKt = Math.max(0, (s.windKt ?? 12) * mult * altShear + gustKt), spdMs = effKt * KT_TO_MS;
  const fromRad = (s.windDirDeg ?? 290) * DEG_TO_RAD, wx = -Math.sin(fromRad) * spdMs, wz = Math.cos(fromRad) * spdMs;

  const low = s.onGround ? 0 : clamp(1 - Math.max(0, s.aglM ?? s.y ?? 120) / 340, 0, 1);
  const ridge = clamp(1 - Math.hypot((s.x || 0) + 680, (s.z || 0) + 1450) / 650, 0, 1);
  const canyon = Math.sin((s.x || 0) * 0.0085) * Math.cos((s.z || 0) * 0.006 + time * 0.45);
  const draftMs = s.onGround ? 0 : -(ridge * 0.65 + Math.max(0, -canyon) * 0.35) * draftAmp * (0.4 + low * 0.6);
  const wy = draftMs + (s.thermalUpdraftMs || 0) + (s.onGround ? 0 : Math.sin(time * 2.3 + phase * 2.1) * 0.55 * turb * low);

  const xwMs = wx * Math.cos(s.yaw || 0) + wz * Math.sin(s.yaw || 0);
  return (s.windVecMs = {
    wx: round2(wx), wy: round2(wy), wz: round2(wz), effectiveWindKt: round1(effKt), gustKt: round1(gustKt),
    ridgeDowndraftMs: round2(draftMs), crosswindKt: round1(xwMs / KT_TO_MS), turbulenceG: round2(Math.abs(wave) * 0.14 * turb * low),
  });
}

function getShearProfile(p) {
  if (p === 'clear_harbor') return [0.75, 2.5, 1.1, 0.45];
  if (p === 'dusk_ils' || p === 'dusk-crosswind-ils') return [1.18, 6.5, 2.8, 1.05];
  if (p === 'storm_rescue' || p === 'alpine_storm' || p === 'squall-rescue-rain') return [1.55, 11.5, 4.6, 1.65];
  return [1.0, 4.5, 2.2, 0.85];
}
