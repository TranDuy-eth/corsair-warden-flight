// Constant-speed turboprop governor, WEP boost & thermal overstress, and carb-ice power loss.

import { computeAirDensity, clamp, lerp, round1 } from './aerodynamics-lift-drag.js';

export function stepPropulsionGovernor(s, dt = 1 / 60) {
  const maxThrust = s.airframe?.maxThrustN ?? 21800;
  const wepMult = s.airframe?.wepMult ?? 1.32;
  const hasFuel = (s.fuelKg ?? 10) > 0.2 && (s.fuelPct ?? 10) > 0.1;

  const thr = hasFuel ? clamp(s.throttle || 0, 0, 1) : 0;
  s.wep = Boolean(s.wep) && hasFuel && thr > 0.9;
  s.propRpmPct = lerp(s.propRpmPct ?? 82, hasFuel ? 60 + thr * 40 + (s.wep ? 8 : 0) : 12, Math.min(1, dt * 3.8));

  const ambC = 11 - Math.max(0, s.y || 0) * 0.0065;
  const cool = clamp((s.airSpeedMs || 45) / 85, 0.35, 1.25) * 12;
  s.engineTempC = lerp(s.engineTempC ?? 78, ambC + 46 + thr * 44 + (s.wep ? 34 : 0) - cool, Math.min(1, dt * 0.55));
  s.engineOverstressPct = clamp((s.engineOverstressPct || 0) + (s.engineTempC > 104 ? (s.engineTempC - 104) * 0.55 : -1.8) * dt, 0, 100);

  const iceLoss = clamp((s.carbIcePct || 0) / 100, 0, 1) * 0.38;
  const engHealth = clamp((s.zones?.engine?.health ?? 100) / 100, 0.25, 1);
  const pwr = clamp(1 - iceLoss - (s.carbHeatOn ? 0.04 : 0) - s.engineOverstressPct * 0.0035, 0.2, 1) * engHealth;
  const rhoK = Math.pow(computeAirDensity(s.y || 0) / 1.225, 0.65);
  const taper = 1 - clamp(((s.airSpeedMs || 0) - 65) / 210, 0, 0.28);

  s.thrustN = Math.round(hasFuel ? maxThrust * thr * (s.wep ? wepMult : 1) * rhoK * taper * pwr : 0);
  return {
    thrustN: s.thrustN,
    propRpmPct: round1(s.propRpmPct),
    engineTempC: round1(s.engineTempC),
    engineOverstressPct: round1(s.engineOverstressPct),
    carbIceLossPct: Math.round(iceLoss * 100),
  };
}
