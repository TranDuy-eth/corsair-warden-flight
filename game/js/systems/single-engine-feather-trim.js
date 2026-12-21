// Twin-turboprop engine-out windmilling drag, yaw/roll torque, and [E] prop feathering.
import { lerp, round2 } from '../flight/aerodynamics-lift-drag.js';
export function stepAsymmetricEngineOutAndFeather(state, dt = 1 / 60) {
  const s = state;
  if (!s.featheredEngine) s.featheredEngine = 'none';
  const auto = (s.zones?.engine?.health ?? 100) < 58 || (s.engineOverstressPct || 0) > 90
    ? ((s.zones?.leftWing?.health ?? 100) <= (s.zones?.rightWing?.health ?? 100) ? 'left' : 'right') : 'none';
  const fail = s.failedEngine && s.failedEngine !== 'none' ? s.failedEngine : auto;

  if (s.pendingFeatherToggle) {
    s.featheredEngine = s.featheredEngine !== 'none' ? 'none' : (fail !== 'none' ? fail : 'left');
    s.pendingFeatherToggle = false;
  }

  const side = fail !== 'none' ? fail : s.featheredEngine, on = side !== 'none';
  const dir = side === 'left' ? -1 : side === 'right' ? 1 : 0, f = on && s.featheredEngine === side;
  const k = Math.min(1, dt * 4.5);

  s.engineYawAsym = round2(lerp(s.engineYawAsym || 0, dir * (!on ? 0 : f ? 0.08 : 0.28), k));
  s.engineRollAsym = round2(lerp(s.engineRollAsym || 0, dir * (!on ? 0 : f ? 0.06 : 0.21), k));
  return (s.engineOutState = {
    featheredEngine: s.featheredEngine, failedSide: fail, dragPenalty: !on ? 0 : f ? 0.004 : 0.019,
    yawTorque: s.engineYawAsym, rollTorque: s.engineRollAsym,
    thrustScale: !on ? 1 : f ? 0.68 : 0.52, fuelScale: !on ? 1 : 0.7,
  });
}
