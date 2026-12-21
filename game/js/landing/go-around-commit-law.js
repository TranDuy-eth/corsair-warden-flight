// Approach stabilization & fuel-reserve commit law: COMMIT, GO_AROUND, or LAND_NOW.
import { MS_TO_FPM } from '../flight/aerodynamics-lift-drag.js';
export function evaluateApproachCommitOrGoAround(state, runway) {
  const s = state, sinkFpm = Math.round(Math.max(0, -(s.vy ?? 0) * MS_TO_FPM));
  const xtkM = Math.abs(s.ils?.crossTrackM ?? runway?.centerOffset ?? 0);
  const gsDev = Math.abs(s.ils?.gsDev ?? 0), xwKt = Math.abs(s.windVecMs?.crosswindKt ?? 0);
  const distM = s.ils?.distToRwyM ?? 2200, aglM = s.aglM ?? s.y ?? 120;

  const mustLand = (s.fuelPct ?? 80) <= 12 || (s.bingoWarning && (s.fuelMinutesLeft ?? 10) <= 3.5) ||
    (s.hullPct ?? 100) <= 45 || (s.featheredEngine && s.featheredEngine !== 'none');
  const shortFinal = !s.onGround && distM < 1550 && aglM < 175;
  const unstable = sinkFpm > 780 || xtkM > 26 || gsDev > 0.82 || (aglM < 55 && (s.gear ?? 1) < 0.7) || (xwKt > 21 && xtkM > 14);

  s.approachDecision = mustLand ? 'LAND_NOW' : shortFinal && unstable ? 'GO_AROUND' : 'COMMIT';
  return (s.approachCommitStatus = {
    approachDecision: s.approachDecision, sinkFpm, crossTrackM: Math.round(xtkM), crosswindKt: Math.round(xwKt),
  });
}
