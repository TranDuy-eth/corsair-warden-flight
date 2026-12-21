// Turboprop mass fuel burn, nearest divert reserve, remaining range, and bingo warning.
import { KT_TO_MS, clamp, round1, round2 } from '../flight/aerodynamics-lift-drag.js';
export function stepFuelAndBingoMargin(state, dt = 1 / 60) {
  const s = state, maxKg = s.airframe?.maxFuelKg ?? s.maxFuelKg ?? 680, nom = s.airframe?.fuelBurnKgPerMin ?? 7.4;
  if (typeof s.fuelKg !== 'number') s.fuelKg = maxKg * clamp((s.fuelPct ?? 86) / 100, 0, 1);

  const thr = s.fuelKg > 0.05 ? clamp(s.throttle ?? 0.7, 0, 1) : 0, econ = 1 - clamp((s.y || 0) / 4500, 0, 0.16);
  const pen = (1 + ((100 - (s.zones?.engine?.health ?? 100)) / 100) * 0.24) * (s.engineOutState?.fuelScale ?? 1);
  const burn = !s.onGround || thr > 0.12 ? nom * (0.22 + 0.92 * thr) * (s.wep ? 1.85 : 1) * econ * pen : nom * 0.08;

  s.fuelKg = Math.max(0, s.fuelKg - (burn / 60) * dt);
  s.fuelPct = round1(clamp((s.fuelKg / maxKg) * 100, 0, 100));
  s.fuelFlowKgHr = Math.round(burn * 60);

  const d0 = Math.hypot(s.x || 0, s.z || 0), d1 = Math.hypot((s.x || 0) - 1800, (s.z || 0) + 1600), nearM = Math.min(d0, d1);
  const cruiseMs = Math.max(42, (s.airframe?.cruiseKts ?? 168) * KT_TO_MS);
  const bingoFuelKg = Math.round(clamp(((nearM / cruiseMs) / 60 + 3.5) * nom * 0.85, 58, maxKg * 0.36));
  const fuelMinutesLeft = round1(burn > 0.1 ? s.fuelKg / burn : 99);
  const rangeKmLeft = round1(((fuelMinutesLeft * 60 * Math.max(28, Math.hypot(s.vx || 0, s.vz || 0))) / 1000) * (s.rangeEfficiency || 1));
  const bingoWarning = s.fuelKg <= bingoFuelKg;
  const bingoState = s.fuelKg <= 1 ? 'STARVED' : bingoWarning ? 'BINGO' : s.fuelKg <= bingoFuelKg * 1.35 ? 'CAUTION' : 'NOMINAL';

  Object.assign(s, { nearestDivertId: d0 <= d1 ? 'RWY36' : 'RWY09', nearestDivertKm: round2(nearM / 1000), bingoFuelKg, fuelMinutesLeft, rangeKmLeft, bingoWarning, bingoState });
  return { fuelKg: round1(s.fuelKg), fuelPct: s.fuelPct, fuelFlowKgHr: s.fuelFlowKgHr, bingoFuelKg, fuelMinutesLeft, rangeKmLeft, bingoWarning, bingoState };
}
