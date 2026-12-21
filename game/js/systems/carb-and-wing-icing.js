// Storm & high-altitude wing/carburetor icing plus De-Ice Boot (H) and Carb Heat (B).
import { clamp, round1 } from '../flight/aerodynamics-lift-drag.js';
export function stepIceAccretionAndDeIce(state, dt = 1 / 60) {
  const s = state, altM = Math.max(0, s.y || 0), m = getMoisture(s.weatherPreset);
  const oatC = 7.5 - altM * 0.0065 - (m >= 0.9 ? 6.5 : 0);
  const wBuild = oatC <= 1.5 && oatC >= -18 && !s.onGround ? m * (0.65 + clamp((altM - 160) / 420, 0, 0.95)) * 1.45 : -0.35;
  const cBuild = oatC <= 11 && m >= 0.25 && !s.onGround ? m * (1.15 - clamp(s.throttle ?? 0.7, 0.15, 1)) * 2.09 : -0.25;

  s.wingIcePct = round1(clamp((s.wingIcePct || 0) + (wBuild - (s.deIceBootsOn ? 9.5 : 0)) * dt, 0, 100));
  s.carbIcePct = round1(clamp((s.carbIcePct || 0) + (cBuild - (s.carbHeatOn ? 11 : 0)) * dt, 0, 100));
  s.oatC = round1(oatC);
  s.icingCaution = s.wingIcePct >= 18 || s.carbIcePct >= 20;
  return {
    oatC: s.oatC, wingIcePct: s.wingIcePct, carbIcePct: s.carbIcePct,
    deIceBootsOn: !!s.deIceBootsOn, carbHeatOn: !!s.carbHeatOn, icingCaution: s.icingCaution,
  };
}

function getMoisture(p) {
  if (p === 'clear_harbor') return 0.12;
  if (p === 'dusk_ils' || p === 'dusk-crosswind-ils') return 0.58;
  return (p === 'storm_rescue' || p === 'alpine_storm' || p === 'squall-rescue-rain') ? 1.0 : 0.28;
}
