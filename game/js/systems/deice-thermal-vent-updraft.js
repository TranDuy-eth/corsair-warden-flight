// Low-altitude warm fjord air (<350 ft) & coastal thermal vents shedding ice with updrafts.
import { clamp, round1, round2 } from '../flight/aerodynamics-lift-drag.js';
export function sampleWarmFjordLayerAndShedIce(state, dt = 1 / 60) {
  const s = state, altM = Math.max(0, s.y || 0), altFt = altM * 3.28084;
  const warm = altFt < 350 ? clamp((350 - altFt) / 250, 0, 1) : 0;
  const vent = sampleThermalPlume(s.x || 0, s.z || 0, altM);
  const wMelt = warm * 3.4 + vent * 6.2, cMelt = warm * 4.2 + vent * 7.0;

  if (wMelt > 0 && (s.wingIcePct || 0) > 0) s.wingIcePct = round1(Math.max(0, s.wingIcePct - wMelt * dt));
  if (cMelt > 0 && (s.carbIcePct || 0) > 0) s.carbIcePct = round1(Math.max(0, s.carbIcePct - cMelt * dt));

  const updraftMs = s.onGround ? 0 : round2(vent * 2.6 + warm * 0.35);
  s.thermalUpdraftMs = updraftMs;
  s.inWarmFjordLayer = warm > 0.05 || vent > 0.1;
  return { altFt: Math.round(altFt), inWarmLayer: s.inWarmFjordLayer, thermalUpdraftMs: updraftMs, iceShedRatePctSec: round1(wMelt) };
}

function sampleThermalPlume(x, z, altM) {
  if (altM > 440) return 0;
  const near = Math.min(Math.hypot(x - 260, z + 420), Math.hypot(x - 1420, z + 1380), Math.hypot(x + 320, z - 540));
  return near < 340 ? (1 - near / 340) * (1 - altM / 440) : 0;
}
