// Unified V2 flight simulation orchestrator (+X right, +Y up, -Z forward; hdg 0=-Z, 90=+X).

import { GRAVITY, MS_TO_FPM, MS_TO_KT, RAD_TO_DEG, clamp, lerp, computeAirDensity, computeAeroForces } from './aerodynamics-lift-drag.js';
import { evaluateStallBuffet } from './bank-stall-envelope.js';
import { stepPropulsionGovernor } from './throttle-prop-governor.js';
import { computeSlipBallAndYaw } from './coordinated-turn-slip.js';
import { computePayloadMassEffects, applyCargoDropLightening } from './payload-mass-cg-shift.js';
import { sampleFjordWindAndShear } from './wind-shear-turbulence.js';
import { createAirframeHealth, applyZoneFault, computeDamageAsymmetryTrim } from '../systems/six-zone-airframe-damage.js';
import { stepIceAccretionAndDeIce } from '../systems/carb-and-wing-icing.js';
import { stepFuelAndBingoMargin } from '../systems/fuel-burn-bingo-planner.js';
import { getActiveTacticalCall, chooseTacticalDecision } from '../systems/tactical-radio-decisions.js';
import { getFleetAirframe } from '../systems/fleet-airframes-catalog.js';
import { evaluateIlsAndPapi } from '../landing/papi-ils-glideslope.js';
import { gradeTouchdownRollout } from '../landing/touchdown-sink-grader.js';
import { investigateCrashOrDitchCause } from '../landing/crash-cause-investigator.js';

export function createFlightSimulation(p = {}) {
  const af = getFleetAirframe(p.airframeId || 'CW9_SKUA'), yaw = p.yaw ?? 0, pitch = p.pitch ?? 0.03;
  const spd = p.speedMs ?? 82, kt = Math.round(spd * MS_TO_KT), y = p.y ?? 145, flp = p.flaps ?? 0.33, gr = p.gear ?? 0;
  const s = {
    simTime: 0, airframeId: af.id, airframe: af, x: p.x ?? 0, y, z: p.z ?? 620,
    vx: Math.sin(yaw) * Math.cos(pitch) * spd, vy: Math.sin(pitch) * spd, vz: -Math.cos(yaw) * Math.cos(pitch) * spd,
    yaw, pitch, roll: p.roll ?? 0, headingDeg: Math.round(((yaw * RAD_TO_DEG) % 360 + 360) % 360),
    speedKt: kt, groundSpeedKt: kt, airSpeedMs: spd, altitudeM: Math.round(y), aglM: Math.round(y), vsiFpm: 0,
    throttle: p.throttle ?? 0.74, propRpmPct: 86, wep: false, fuelPct: p.fuelPct ?? 86,
    zones: createAirframeHealth(), wingIcePct: p.wingIcePct ?? 0, carbIcePct: p.carbIcePct ?? 0,
    deIceBootsOn: false, carbHeatOn: false, gear: gr, gearTarget: gr, flaps: flp, flapsDeg: Math.round(flp * 30),
    aoaDeg: 3, gLoad: 1, slipBall: 0, stallWarn: false, stallBuffet: 0, onGround: !!p.onGround,
    weatherPreset: p.weatherPreset || 'golden_fjord', windDirDeg: p.windDirDeg ?? 290, windKt: p.windKt ?? 11,
    aileronInput: 0, elevatorInput: 0, rudderInput: 0, aileronTrim: 0, rudderTrim: 0, elevatorTrim: 0,
    dropsLeft: p.dropsLeft ?? af.podCapacity, viewMode: p.viewMode || 'chase', lastTouchdown: null, lastCrashReport: null,
  };
  computeDamageAsymmetryTrim(s); computePayloadMassEffects(s); stepFuelAndBingoMargin(s, 0); getActiveTacticalCall(s);
  return s;
}

export const applyCargoDrop = (s) => applyCargoDropLightening(s);
export const applyTacticalChoice = (s, key) => chooseTacticalDecision(s, key);

export function stepFlightSimulation(s, inp = {}, terrainFn = null, runwayFn = null, dt = 1 / 60) {
  const h = clamp(dt, 0.001, 0.05), events = [];
  let td = null, cr = null;
  s.simTime = (s.simTime || 0) + h;
  s.throttle = clamp(inp.throttleTarget ?? (s.throttle || 0) + (inp.throttleDelta || 0) * h, 0, 1);
  s.wep = !!inp.wep;
  if (inp.toggleDeIce) s.deIceBootsOn = !s.deIceBootsOn; else if (inp.deIceBootsOn != null) s.deIceBootsOn = !!inp.deIceBootsOn;
  if (inp.toggleCarbHeat) s.carbHeatOn = !s.carbHeatOn; else if (inp.carbHeatOn != null) s.carbHeatOn = !!inp.carbHeatOn;

  const dmg = computeDamageAsymmetryTrim(s);
  if (inp.gearTarget != null && !dmg.gearJammed) s.gearTarget = clamp(inp.gearTarget, 0, 1);
  if (inp.flapsTarget != null) s.flaps = lerp(s.flaps || 0, clamp(inp.flapsTarget, 0, 1), Math.min(1, h * 2.4));
  s.gear = clamp((s.gear || 0) + clamp((s.gearTarget ?? 0) - (s.gear || 0), -0.68 * h, 0.68 * h), 0, 1);
  s.flapsDeg = Math.round((s.flaps || 0) * 30);

  stepIceAccretionAndDeIce(s, h); computePayloadMassEffects(s); stepFuelAndBingoMargin(s, h);
  const preY = terrainFn ? terrainFn(s.x, s.z) : 0;
  s.aglM = Math.max(0, Math.round(s.y - Math.max(0, preY)));
  const w = sampleFjordWindAndShear(s, s.simTime), a = computeAeroForces(s, computeAirDensity(s.y), s.airframe?.wingAreaM2);
  Object.assign(s, { airSpeedMs: a.vAir, aoaDeg: a.aoaDeg, sideslipDeg: a.sideslipDeg, gLoad: a.gLoad, bankLiftLossPct: a.bankLiftLossPct });

  s.wingDropTorque = evaluateStallBuffet(s).wingDropTorque;
  computeSlipBallAndYaw(s, inp, h);
  const { thrustN } = stepPropulsionGovernor(s, h), { fwd, up } = a.basis;
  const rx = s.vx - w.wx, ry = s.vy - w.wy, rz = s.vz - w.wz, rSpd = Math.max(0.1, Math.hypot(rx, ry, rz));
  const m = Math.max(1800, s.totalMassKg || 4200), dT = a.dragForceN + (s.onGround ? (inp.brake ? 15500 : 1250) : 0);

  s.vx += ((fwd.x * thrustN + up.x * a.liftForceN - (rx / rSpd) * dT) / m) * h;
  s.vy += ((fwd.y * thrustN + up.y * a.liftForceN - (ry / rSpd) * a.dragForceN - m * GRAVITY) / m) * h;
  s.vz += ((fwd.z * thrustN + up.z * a.liftForceN - (rz / rSpd) * dT) / m) * h;

  const gMs = Math.hypot(s.vx, s.vy, s.vz);
  if (!s.onGround && gMs > 18) {
    const vf = s.vx * fwd.x + s.vy * fwd.y + s.vz * fwd.z, al = Math.min(1, h * 1.85);
    s.vx = lerp(s.vx, fwd.x * vf + w.wx * 0.16, al); s.vz = lerp(s.vz, fwd.z * vf + w.wz * 0.16, al);
  }
  s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h;

  const rwy = runwayFn ? runwayFn(s.x, s.z) : null, terrY = terrainFn ? terrainFn(s.x, s.z) : preY;
  evaluateIlsAndPapi(s, rwy?.runway || inp.runways);
  const hit = (gy, amt, ny, nvy, ev) => {
    cr = investigateCrashOrDitchCause(s, gy); applyZoneFault(s, cr.faultyZone, amt, cr.cause);
    s.y = ny; s.vy = nvy; events.push(ev);
  };

  if (rwy?.onRunway) {
    const surfY = rwy.surfaceY ?? rwy.elevation ?? rwy.runway?.y ?? 8, deckY = surfY + 2.05;
    if (s.y <= deckY) {
      if (!s.onGround && s.gear < 0.65) {
        applyZoneFault(s, 'gear', 18, 'BELLY SKID SCRAPE'); s.y = deckY + 0.65; s.vy = Math.max(3.5, -s.vy * 0.4); events.push('GEAR_UP_SCRAPE');
      } else if (!s.onGround && (Math.abs(s.vy * MS_TO_FPM) > 920 || Math.abs(s.roll) > 0.42)) {
        hit(surfY, 24, deckY + 0.85, 4.8, 'RUNWAY_CRASH');
      } else if (!s.onGround) {
        td = gradeTouchdownRollout(s, rwy); s.onGround = true; s.y = deckY; s.vy = 0;
        s.fuelKg = Math.min(s.maxFuelKg, s.fuelKg + (s.maxFuelKg * td.bonusFuelPct) / 100);
        events.push('TOUCHDOWN', `TOUCHDOWN_${td.grade}`);
      } else {
        s.y = deckY; if (s.vy < 0) s.vy = 0;
        if (gMs * MS_TO_KT > 55 && s.elevatorInput > 0.12 && a.liftForceN > m * GRAVITY * 0.94) {
          s.onGround = false; s.vy = Math.max(2.2, s.vy); events.push('TAKEOFF');
        } else if (gMs * MS_TO_KT < 18 && s.fuelPct < 99.5) {
          s.fuelKg = Math.min(s.maxFuelKg, s.fuelKg + 18 * h); events.push('REFUELING');
        }
      }
    } else if (s.onGround && s.y > deckY + 0.45) s.onGround = false;
  } else {
    s.onGround = false;
    const fy = Math.max(0, terrY);
    if (s.y <= fy + 1.85) {
      hit(terrY, 22, fy + 4.8, Math.max(7.5, Math.abs(s.vy) * 0.42), terrY <= 0.35 ? 'WATER_CRASH' : 'TERRAIN_CRASH');
      s.vx *= 0.74; s.vz *= 0.74; s.pitch = Math.max(0.08, s.pitch);
    }
  }

  getActiveTacticalCall(s);
  const endMs = Math.hypot(s.vx, s.vy, s.vz);
  s.groundSpeedKt = Math.round(endMs * MS_TO_KT); s.speedKt = Math.round((s.airSpeedMs || endMs) * MS_TO_KT);
  s.altitudeM = Math.max(0, Math.round(s.y)); s.vsiFpm = Math.round(s.vy * MS_TO_FPM);
  return { events, touchdownGrade: td, crashReport: cr, ils: s.ils, tacticalCall: s.activeTacticalCall };
}
