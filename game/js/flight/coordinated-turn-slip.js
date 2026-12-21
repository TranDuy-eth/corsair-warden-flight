// Rudder/aileron turn coordination, slip ball (-1..+1), and wing/engine roll-yaw asymmetry.
import { GRAVITY, RAD_TO_DEG, clamp, lerp, round1, round2 } from './aerodynamics-lift-drag.js';
export function computeSlipBallAndYaw(state, input = {}, dt = 1 / 60) {
  const s = state, inp = input, k = Math.min(1, dt * 10);
  s.aileronInput = lerp(s.aileronInput || 0, clamp(inp.rollInput ?? inp.roll ?? 0, -1, 1), k);
  s.elevatorInput = lerp(s.elevatorInput || 0, clamp(inp.pitchInput ?? inp.pitch ?? 0, -1, 1), k);
  s.rudderInput = lerp(s.rudderInput || 0, clamp(inp.yawInput ?? inp.yaw ?? 0, -1, 1), k);

  const spd = Math.max(1, s.airSpeedMs ?? Math.hypot(s.vx, s.vy, s.vz)), auth = clamp((spd - 13) / 46, 0.14, 1.15);
  const dmg = s.damageTrim || { rollBias: 0, yawBias: 0, pitchAuthority: 1 };
  const ice = ((s.wingIcePct || 0) / 100) * 0.06 * (dmg.rollBias >= 0 ? 1 : -1);
  const netR = s.aileronInput + (s.aileronTrim || 0) + dmg.rollBias + ice + (s.engineRollAsym || 0);
  const netY = s.rudderInput + (s.rudderTrim || 0) + dmg.yawBias + (s.engineYawAsym || 0), adv = -s.aileronInput * 0.24;
  const slip = Math.sin(s.roll || 0) * clamp(28 / Math.max(22, spd), 0.35, 1.2) * 0.18 + adv - netY * 0.78;

  s.slipBall = round2(lerp(s.slipBall || 0, s.onGround ? 0 : clamp(slip, -1, 1), Math.min(1, dt * 6.5)));
  s.coordinatedTurn = Math.abs(s.slipBall) <= 0.22;

  let turn = 0;
  if (s.onGround) {
    s.roll = lerp(s.roll || 0, 0, Math.min(1, dt * 6.5));
    s.pitch = clamp((s.pitch || 0) + (s.elevatorInput * 0.58 * clamp(spd / 34, 0, 1) * dmg.pitchAuthority - (s.pitch || 0) * 1.35) * dt, -0.05, 0.25);
    turn = netY * 0.68 * clamp(spd / 16, 0.12, 1);
  } else {
    s.roll = clamp((s.roll || 0) + (netR * 2.12 * auth + (s.wingDropTorque || 0) - (s.roll || 0) * 0.26) * dt, -1.42, 1.42);
    s.pitch = clamp((s.pitch || 0) + (s.elevatorInput + (s.elevatorTrim || 0)) * 1.16 * auth * dmg.pitchAuthority * dt, -1.16, 1.16);
    turn = (GRAVITY / Math.max(23, spd)) * Math.tan(clamp(s.roll, -1.15, 1.15)) * 0.86 + (netY * 0.44 + adv * 0.16) * auth;
    if (Math.abs(s.elevatorInput) < 0.05 && spd > 22) s.pitch = lerp(s.pitch, Math.asin(clamp((s.vy || 0) / spd, -0.92, 0.92)) + 0.028, Math.min(1, dt * 0.42));
  }
  s.yaw = (((s.yaw + turn * dt) % 6.2831853) + 6.2831853) % 6.2831853;
  s.headingDeg = Math.round(((s.yaw * RAD_TO_DEG) % 360 + 360) % 360);
  s.turnRateDegSec = round1(turn * RAD_TO_DEG);
  return { slipBall: s.slipBall, coordinatedTurn: s.coordinatedTurn, turnRateDegSec: s.turnRateDegSec, headingDeg: s.headingDeg };
}
