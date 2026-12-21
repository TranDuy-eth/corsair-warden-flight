// Touchdown rollout grader: GRADE S/A/B/C from sinkFpm, centerlineM, crabDeg, and bank.
import { DEG_TO_RAD, MS_TO_FPM, MS_TO_KT, RAD_TO_DEG, round1 } from '../flight/aerodynamics-lift-drag.js';
export function gradeTouchdownRollout(state, runway = {}) {
  const s = state, rwy = runway?.runway || runway || {}, rwyHdg = rwy.headingDeg ?? 0;
  const sinkFpm = Math.round(Math.abs(typeof s.vy === 'number' ? s.vy * MS_TO_FPM : (s.vsiFpm || -180)));
  const speedKt = Math.round(Math.hypot(s.vx || 0, s.vy || 0, s.vz || 0) * MS_TO_KT);
  const bankDeg = round1(Math.abs((s.roll || 0) * RAD_TO_DEG));

  let off = runway?.centerOffset;
  if (typeof off !== 'number' && typeof rwy.x === 'number') {
    const rad = rwyHdg * DEG_TO_RAD;
    off = ((s.x || 0) - rwy.x) * Math.cos(rad) + ((s.z || 0) - rwy.z) * Math.sin(rad);
  }
  const centerlineM = round1(Math.abs(off || 0));
  const hdg = (((s.yaw || 0) * RAD_TO_DEG) % 360 + 360) % 360;
  const crabDeg = round1(Math.min(angDiff(hdg, rwyHdg), angDiff(hdg, (rwyHdg + 180) % 360)));

  let grade = 'C', scoreBonus = 100, bonusFuelPct = 4;
  if (sinkFpm <= 185 && centerlineM <= 5.5 && crabDeg <= 4.5 && bankDeg <= 4.5 && speedKt <= 108) {
    grade = 'S'; scoreBonus = 500; bonusFuelPct = 18;
  } else if (sinkFpm <= 345 && centerlineM <= 11 && crabDeg <= 8.5 && bankDeg <= 8.5 && speedKt <= 124) {
    grade = 'A'; scoreBonus = 340; bonusFuelPct = 12;
  } else if (sinkFpm <= 560 && centerlineM <= 16.5 && crabDeg <= 14 && bankDeg <= 14) {
    grade = 'B'; scoreBonus = 200; bonusFuelPct = 7;
  }

  return (s.lastTouchdown = {
    grade, gradeLabel: `GRADE ${grade}`, sinkFpm, vsiFpm: -sinkFpm,
    centerlineM, crabDeg, bankDeg, speedKt, scoreBonus, score: scoreBonus, bonusFuelPct, runwayId: rwy.id || 'RWY',
  });
}

function angDiff(a, b) { return Math.abs(((a - b + 540) % 360) - 180); }
