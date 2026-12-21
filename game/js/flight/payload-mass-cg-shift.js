import { clamp, round1, round2 } from './aerodynamics-lift-drag.js';
import { computeBankStallSpeed } from './bank-stall-envelope.js';
export function computePayloadMassEffects(state) {
  const s = state, emptyKg = s.airframe?.emptyMassKg ?? s.emptyMassKg ?? 3240;
  const maxFuelKg = s.airframe?.maxFuelKg ?? s.maxFuelKg ?? 680;
  const podKg = s.airframe?.podMassKg ?? 120, pods = Math.max(0, Math.round(s.dropsLeft ?? 3));
  if (typeof s.fuelKg !== 'number') s.fuelKg = maxFuelKg * clamp((s.fuelPct ?? 86) / 100, 0, 1);

  const cargoMassKg = pods * podKg + (s.auxCargoKg || 0), totalMassKg = Math.round(emptyKg + Math.max(0, s.fuelKg) + cargoMassKg);
  const massRatio = round2(totalMassKg / (emptyKg + maxFuelKg * 0.75 + 240)), cgShiftPct = round2((pods - 1.5) * 1.4);
  const base = Math.max(42, (s.airframe?.baseStallKts ?? 64) - clamp(s.flaps || 0, 0, 1) * 10.5);
  const stallSpeedKts = round1(computeBankStallSpeed(base, s.onGround ? 0 : s.roll || 0, massRatio, s.wingIcePct || 0));
  const climbEfficiency = round2(1 / Math.pow(massRatio, 0.85)), rangeEfficiency = round2(1 / Math.pow(massRatio, 0.65));

  Object.assign(s, { emptyMassKg: emptyKg, maxFuelKg, podMassKg: podKg, cargoMassKg, totalMassKg, massRatio, cgShiftPct, stallSpeedKts, climbEfficiency, rangeEfficiency });
  return { totalMassKg, cargoMassKg, podsCarried: pods, massRatio, cgShiftPct, stallSpeedKts, climbEfficiency, rangeEfficiency };
}

export function applyCargoDropLightening(state) {
  const s = state, pods = Math.max(0, Math.round(s.dropsLeft ?? 0));
  if (pods <= 0) return { dropped: false, podsRemaining: 0, massSavedKg: 0, effects: computePayloadMassEffects(s) };
  const prev = s.stallSpeedKts || 64;
  s.dropsLeft = pods - 1; s.vy = (s.vy || 0) + 0.35;
  const e = computePayloadMassEffects(s);
  return { dropped: true, podsRemaining: s.dropsLeft, massSavedKg: s.podMassKg || 120, stallReductionKts: round1(Math.max(0, prev - e.stallSpeedKts)), totalMassKg: e.totalMassKg, stallSpeedKts: e.stallSpeedKts };
}
