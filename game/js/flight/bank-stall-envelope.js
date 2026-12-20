// Stall envelope: stall speed scales with 1/sqrt(cos(bank)), payload mass, and wing ice.

import { MS_TO_KT, clamp, round1, round2 } from './aerodynamics-lift-drag.js';

export function computeBankStallSpeed(baseStallKts = 64, bankRad = 0, massRatio = 1, icePct = 0) {
  const cosBank = Math.max(0.22, Math.cos(Math.abs(bankRad)));
  return baseStallKts * (1 / Math.sqrt(cosBank)) * Math.sqrt(clamp(massRatio, 0.55, 1.85)) * (1 + clamp(icePct, 0, 100) * 0.0026);
}

export function evaluateStallBuffet(s) {
  const flapBase = Math.max(42, (s.airframe?.baseStallKts ?? s.baseStallKts ?? 64) - clamp(s.flaps || 0, 0, 1) * 10.5);
  const massRatio = s.massRatio ?? (s.totalMassKg || 4200) / 4200;
  const stallSpeedKts = round1(computeBankStallSpeed(flapBase, s.onGround ? 0 : s.roll || 0, massRatio, s.wingIcePct || 0));

  const airKts = (s.airSpeedMs ?? Math.hypot(s.vx, s.vy, s.vz)) * MS_TO_KT;
  const stallMarginKts = round1(airKts - stallSpeedKts);
  const air = !s.onGround && (s.aglM ?? s.y) > 3.5;

  const buffetIntensity = air ? Math.max(clamp(((s.aoaDeg || 0) - 12.5) / 5.5, 0, 1), clamp((9 - stallMarginKts) / 11, 0, 1)) : 0;
  const stallWarn = air && (stallMarginKts < 7.5 || (s.aoaDeg || 0) > 13.5);
  const isStalled = air && (stallMarginKts <= 0 || (s.aoaDeg || 0) > 16.2);
  const asym = (s.slipBall || 0) * 0.45 + (s.damageTrim?.rollBias || 0) * 1.4;
  const wingDropTorque = isStalled ? clamp(asym, -0.85, 0.85) * buffetIntensity : 0;

  s.stallSpeedKts = stallSpeedKts;
  s.stallMarginKts = stallMarginKts;
  s.stallBuffet = round2(buffetIntensity);
  s.stallWarn = stallWarn;
  return { stallSpeedKts, stallMarginKts, buffetIntensity, stallWarn, isStalled, wingDropTorque };
}
