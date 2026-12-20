// Live [1] / [2] / [3] tactical sortie radio trade-offs driven by fuel, ice, and wing trim.

import { applyCargoDropLightening } from '../flight/payload-mass-cg-shift.js';

const o = (key, label, detail) => ({ key, label, detail });
const CALLS = {
  RIDGE: {
    id: 'RIDGE_DECISION', speaker: 'CDR. ASTRID SOLBERG // FJORD OPS', prompt: 'Ridge shear & tight bingo fuel:',
    options: [o('1', 'PRESS ON OVER RIDGE', 'Full load over ridge (+250 bonus)'), o('2', 'DIVERT TO RWY 09', 'Harbor ILS & 64% cruise'), o('3', 'JETTISON AUX POD', 'Drop 120 kg pod to cut stall')],
  },
  ICE: {
    id: 'ICING_SURGE', speaker: 'LT. MIKKEL LINDQVIST // FLIGHT ENG', prompt: 'Rime ice on wings & intake:',
    options: [o('1', 'PRESS ON OVER RIDGE', 'Climb above freezing cloud'), o('2', 'ENGAGE DE-ICE & CARB HEAT', 'Boots + carb heat (-4% thrust)'), o('3', 'DIVERT TO RWY 09', 'Descend to RWY 09 ILS')],
  },
  TRIM: {
    id: 'WING_ASYMMETRY', speaker: 'LT. MIKKEL LINDQVIST // AIRFRAME', prompt: 'Wing fault pulling roll off trim:',
    options: [o('1', 'AUTO-TRIM AILERON & RUDDER', 'Counter-trim to level wings'), o('2', 'DIVERT TO RWY 09', 'Shallow approach to RWY 09'), o('3', 'JETTISON AUX POD', 'Drop 120 kg pod for margin')],
  },
};

export function getActiveTacticalCall(s) {
  return (s.activeTacticalCall = Math.abs(s.damageTrim?.rollBias || 0) >= 0.04
    ? CALLS.TRIM : ((s.wingIcePct || 0) >= 22 || (s.carbIcePct || 0) >= 24) ? CALLS.ICE : CALLS.RIDGE);
}

export function chooseTacticalDecision(s, key = '1') {
  const k = String(key).replace('Digit', ''), call = s.activeTacticalCall || getActiveTacticalCall(s);
  const c = call.options.find((x) => x.key === k) || call.options[0];
  let summary = c.detail;

  if (c.label === 'PRESS ON OVER RIDGE') {
    s.tacticalPressOnBonus = 250; s.divertRunwayId = null; s.throttle = Math.max(s.throttle || 0.75, 0.86);
  } else if (c.label === 'DIVERT TO RWY 09') {
    s.divertRunwayId = 'RWY09'; s.wep = false; s.throttle = Math.min(s.throttle || 0.7, 0.64);
  } else if (c.label === 'JETTISON AUX POD') {
    const r = applyCargoDropLightening(s);
    summary = r.dropped ? `Dropped 120 kg pod: ${r.totalMassKg} kg, stall ${r.stallSpeedKts} kt` : 'No pods left';
  } else if (c.label === 'ENGAGE DE-ICE & CARB HEAT') {
    s.deIceBootsOn = s.carbHeatOn = true;
  } else if (c.label === 'AUTO-TRIM AILERON & RUDDER') {
    s.aileronTrim = -(s.damageTrim?.rollBias || 0); s.rudderTrim = -(s.damageTrim?.yawBias || 0);
  }
  return (s.lastTacticalDecision = { callId: call.id, key: c.key, label: c.label, summary });
}
