import * as THREE from '../vendor/three.module.min.js';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const MS_TO_KT = 1.943844;
const KT_TO_MS = 1 / MS_TO_KT;
const MS_TO_FPM = 196.8504;

// CW-9 Skua turboprop aerodynamic constants
const MASS_KG = 4200;
const GRAVITY = 9.81;
const WEIGHT_N = MASS_KG * GRAVITY;
const WING_AREA_M2 = 24.6;
const MAX_THRUST_N = 21500;
const WEP_MULT = 1.32;
const GEAR_CLEARANCE_M = 2.05;

export function createAircraftState() {
  return {
    x: 0,
    y: 145,
    z: 620,
    vx: 0,
    vy: 0,
    vz: -82,
    speedKt: 160,
    altitudeM: 145,
    vsiFpm: 0,
    yaw: 0,
    pitch: 0.03,
    roll: 0,
    throttle: 0.74,
    wep: false,
    fuelPct: 86,
    hullPct: 100,
    gear: 0,
    gearTarget: 0,
    flaps: 0.33,
    flapsDeg: 10,
    aoaDeg: 3.2,
    gLoad: 1.0,
    stallWarn: false,
    onGround: false,
    windDirDeg: 290,
    windKt: 11,
    aileronInput: 0,
    elevatorInput: 0,
    rudderInput: 0,
    dropsLeft: 3,
    lastTouchdown: null,
  };
}

function getAirDensity(altitudeM) {
  const h = Math.max(0, altitudeM);
  return 1.225 * Math.exp(-h / 8500);
}

function getWindVectorMs(windDirDeg, windKt) {
  // Meteorological wind direction is FROM windDirDeg (0=N, 90=E)
  const fromRad = windDirDeg * DEG_TO_RAD;
  const speedMs = windKt * KT_TO_MS;
  // Moving FROM (sin, -cos) means airmass moves TOWARD (-sin, +cos)
  return {
    wx: -Math.sin(fromRad) * speedMs,
    wz: Math.cos(fromRad) * speedMs,
  };
}

function getBasisVectors(pitch, yaw, roll) {
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);

  // Matches Three.js Euler('YXZ') with set(pitch, -yaw, -roll)
  // Forward local (0, 0, -1)
  const fwd = {
    x: cp * sy,
    y: sp,
    z: -cp * cy,
  };

  // Up local (0, 1, 0)
  const up = {
    x: cy * sr - sy * sp * cr,
    y: cp * cr,
    z: sy * sr + cy * sp * cr,
  };

  // Right local (1, 0, 0)
  const right = {
    x: cy * cr + sy * sp * sr,
    y: -cp * sr,
    z: sy * cr - cy * sp * sr,
  };

  return { fwd, up, right };
}

export function computeLiftDragForces(state) {
  const rho = getAirDensity(state.y);
  const { wx, wz } = getWindVectorMs(state.windDirDeg ?? 290, state.windKt ?? 11);

  const rvx = state.vx - wx;
  const rvy = state.vy;
  const rvz = state.vz - wz;
  const vAir = Math.hypot(rvx, rvy, rvz);

  const { fwd, up } = getBasisVectors(state.pitch, state.yaw, state.roll);
  const vFwd = rvx * fwd.x + rvy * fwd.y + rvz * fwd.z;
  const vUp = rvx * up.x + rvy * up.y + rvz * up.z;

  const alphaRad = THREE.MathUtils.clamp(
    Math.atan2(-vUp, Math.max(4.0, Math.abs(vFwd))),
    -0.65,
    0.75
  );
  const aoaDeg = alphaRad * RAD_TO_DEG;

  const stallAngleRad = (15.5 + (state.flaps || 0) * 2.5) * DEG_TO_RAD;
  const absAlpha = Math.abs(alphaRad);
  const stallExcess = Math.max(0, absAlpha - stallAngleRad);
  const stallFactor = THREE.MathUtils.clamp(stallExcess / (9.0 * DEG_TO_RAD), 0, 1);

  // Lift coefficient with smooth post-stall roll-off
  const cl0 = 0.24 + (state.flaps || 0) * 0.58;
  const clSlope = 4.65;
  const rawCl = cl0 + clSlope * alphaRad;
  const postStallCl = Math.sin(2 * alphaRad) * 1.05;
  const cl = THREE.MathUtils.lerp(rawCl, postStallCl, stallFactor * 0.82);

  // Drag polar: parasitic + flaps + gear + induced + stall separation
  const cd0 = 0.024;
  const cdFlaps = (state.flaps || 0) * 0.048;
  const cdGear = (state.gear || 0) * 0.036;
  const kInduced = 0.046;
  const cdStall = stallFactor * 0.65;
  const cd = cd0 + cdFlaps + cdGear + kInduced * cl * cl + cdStall;

  const q = 0.5 * rho * vAir * vAir;
  const liftForce = q * WING_AREA_M2 * cl;
  const dragForce = q * WING_AREA_M2 * cd;
  const gLoad = THREE.MathUtils.clamp(liftForce / WEIGHT_N, -3.5, 8.5);

  return {
    liftForce,
    dragForce,
    cl,
    cd,
    aoaRad: alphaRad,
    aoaDeg,
    stallFactor,
    gLoad,
    q,
    vAir,
  };
}

export function evaluateTouchdownGrade(vsiFpm, speedKt, rollRad, centerOffset) {
  const absVsi = Math.abs(vsiFpm);
  const absRollDeg = Math.abs(rollRad * RAD_TO_DEG);
  const absOff = Math.abs(centerOffset ?? 0);

  if (absVsi <= 180 && speedKt <= 95 && absRollDeg <= 4 && absOff <= 6) {
    return { grade: 'S', vsiFpm: Math.round(vsiFpm), bonusFuelPct: 18, score: 500 };
  }
  if (absVsi <= 340 && speedKt <= 115 && absRollDeg <= 8 && absOff <= 11) {
    return { grade: 'A', vsiFpm: Math.round(vsiFpm), bonusFuelPct: 12, score: 320 };
  }
  if (absVsi <= 560 && speedKt <= 135 && absRollDeg <= 14 && absOff <= 16) {
    return { grade: 'B', vsiFpm: Math.round(vsiFpm), bonusFuelPct: 6, score: 180 };
  }
  return { grade: 'HARD', vsiFpm: Math.round(vsiFpm), bonusFuelPct: 0, score: 60 };
}

export function stepAerodynamics(state, controls = {}, dt = 1 / 60, getTerrainElevation = null, getRunwaySurfaceInfo = null) {
  const h = THREE.MathUtils.clamp(dt, 0.001, 0.05);
  const events = [];
  let touchdownGrade = null;

  // 1. Parse controls
  const pitchCmd = THREE.MathUtils.clamp(controls.pitchInput ?? controls.pitch ?? 0, -1, 1);
  const rollCmd = THREE.MathUtils.clamp(controls.rollInput ?? controls.roll ?? 0, -1, 1);
  const yawCmd = THREE.MathUtils.clamp(controls.yawInput ?? controls.yaw ?? 0, -1, 1);

  state.aileronInput = THREE.MathUtils.lerp(state.aileronInput, rollCmd, Math.min(1, h * 10));
  state.elevatorInput = THREE.MathUtils.lerp(state.elevatorInput, pitchCmd, Math.min(1, h * 10));
  state.rudderInput = THREE.MathUtils.lerp(state.rudderInput, yawCmd, Math.min(1, h * 10));

  if (typeof controls.throttleTarget === 'number') {
    state.throttle = THREE.MathUtils.clamp(controls.throttleTarget, 0, 1);
  } else if (typeof controls.throttleDelta === 'number') {
    state.throttle = THREE.MathUtils.clamp(state.throttle + controls.throttleDelta * h, 0, 1);
  }

  state.wep = Boolean(controls.wep) && state.throttle > 0.92 && state.fuelPct > 0.5;

  if (typeof controls.gearTarget === 'number') {
    state.gearTarget = THREE.MathUtils.clamp(controls.gearTarget, 0, 1);
  }
  if (typeof controls.flapsTarget === 'number') {
    const fTarget = THREE.MathUtils.clamp(controls.flapsTarget, 0, 1);
    state.flaps = THREE.MathUtils.lerp(state.flaps, fTarget, Math.min(1, h * 2.2));
  }
  state.gear = state.gear + THREE.MathUtils.clamp(state.gearTarget - state.gear, -0.65 * h, 0.65 * h);
  state.flapsDeg = Math.round(state.flaps * 30);

  // 2. Fuel burn
  const effectiveThrottle = state.fuelPct > 0 ? state.throttle : 0;
  const burnRate = (0.045 + effectiveThrottle * 0.22) * (state.wep ? 1.85 : 1.0);
  if (!state.onGround || effectiveThrottle > 0.1) {
    state.fuelPct = Math.max(0, state.fuelPct - burnRate * h);
  }

  // 3. Rotational dynamics (control authority scales with airspeed)
  const speedMs = Math.hypot(state.vx, state.vy, state.vz);
  const authority = THREE.MathUtils.clamp((speedMs - 14) / 48, 0.12, 1.15);

  if (state.onGround) {
    // Ground steering & takeoff rotation
    state.roll = THREE.MathUtils.lerp(state.roll, 0, Math.min(1, h * 6));
    const noseAuthority = THREE.MathUtils.clamp(speedMs / 36, 0, 1);
    state.pitch = THREE.MathUtils.clamp(
      state.pitch + state.elevatorInput * 0.55 * noseAuthority * h - state.pitch * 1.4 * h,
      -0.05,
      0.24
    );
    state.yaw += state.rudderInput * 0.65 * THREE.MathUtils.clamp(speedMs / 18, 0.1, 1) * h;
  } else {
    // Airborne roll, pitch, coordinated turn yaw
    const rollRate = state.aileronInput * 2.15 * authority - state.roll * 0.28;
    state.roll = THREE.MathUtils.clamp(state.roll + rollRate * h, -1.42, 1.42);

    const pitchRate = state.elevatorInput * 1.18 * authority;
    state.pitch = THREE.MathUtils.clamp(state.pitch + pitchRate * h, -1.18, 1.18);

    // Coordinated bank turn: bank right (+roll) turns heading clockwise (+yaw)
    const turnRate = (GRAVITY / Math.max(24, speedMs)) * Math.tan(THREE.MathUtils.clamp(state.roll, -1.15, 1.15)) * 0.85;
    state.yaw += (turnRate + state.rudderInput * 0.42 * authority) * h;

    // Gentle pitch weathervane toward velocity vector when stick released
    if (Math.abs(state.elevatorInput) < 0.05 && speedMs > 22) {
      const flightPathAngle = Math.asin(THREE.MathUtils.clamp(state.vy / speedMs, -0.95, 0.95));
      state.pitch = THREE.MathUtils.lerp(state.pitch, flightPathAngle + 0.03, Math.min(1, h * 0.45));
    }
  }

  // Normalize yaw into [0, 2*PI)
  state.yaw = ((state.yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

  // 4. Aerodynamic forces
  const aero = computeLiftDragForces(state);
  state.aoaDeg = Number(aero.aoaDeg.toFixed(1));
  state.gLoad = Number(aero.gLoad.toFixed(2));
  state.stallWarn = !state.onGround && (aero.stallFactor > 0.22 || (speedMs < 31 && state.y > 12));

  const { fwd, up } = getBasisVectors(state.pitch, state.yaw, state.roll);
  const { wx, wz } = getWindVectorMs(state.windDirDeg ?? 290, state.windKt ?? 11);

  // Thrust along aircraft nose
  const thrustN =
    state.fuelPct > 0
      ? MAX_THRUST_N * effectiveThrottle * (state.wep ? WEP_MULT : 1.0)
      : 0;

  // Airspeed unit vector for drag
  const rvx = state.vx - wx;
  const rvy = state.vy;
  const rvz = state.vz - wz;
  const rSpeed = Math.max(0.1, Math.hypot(rvx, rvy, rvz));
  const dragDirX = -rvx / rSpeed;
  const dragDirY = -rvy / rSpeed;
  const dragDirZ = -rvz / rSpeed;

  // Sum forces
  let fx = fwd.x * thrustN + up.x * aero.liftForce + dragDirX * aero.dragForce;
  let fy = fwd.y * thrustN + up.y * aero.liftForce + dragDirY * aero.dragForce - WEIGHT_N;
  let fz = fwd.z * thrustN + up.z * aero.liftForce + dragDirZ * aero.dragForce;

  // Subtle fjord crosswind turbulence when airborne at low altitude
  if (!state.onGround && state.y < 420) {
    const turbScale = (1 - state.y / 420) * 1400;
    const tSeed = state.x * 0.013 + state.z * 0.017;
    fy += Math.sin(tSeed * 1.7) * turbScale;
    fx += Math.cos(tSeed * 1.1) * turbScale * 0.5;
  }

  // Ground rolling friction & braking
  if (state.onGround) {
    const brakeFactor = controls.brake ? 14500 : 1200;
    fx += dragDirX * brakeFactor;
    fz += dragDirZ * brakeFactor;
  }

  // Integrate velocity & position
  state.vx += (fx / MASS_KG) * h;
  state.vy += (fy / MASS_KG) * h;
  state.vz += (fz / MASS_KG) * h;

  // Lateral keel stability (align velocity slightly with aircraft nose to prevent excessive sideslip)
  if (!state.onGround && speedMs > 18) {
    const vFwd = state.vx * fwd.x + state.vy * fwd.y + state.vz * fwd.z;
    const targetVx = fwd.x * vFwd + wx * 0.15;
    const targetVz = fwd.z * vFwd + wz * 0.15;
    const alignRate = Math.min(1, h * 1.85);
    state.vx = THREE.MathUtils.lerp(state.vx, targetVx, alignRate);
    state.vz = THREE.MathUtils.lerp(state.vz, targetVz, alignRate);
  }

  state.x += state.vx * h;
  state.y += state.vy * h;
  state.z += state.vz * h;

  // 5. Terrain & Runway interaction
  const runway = getRunwaySurfaceInfo ? getRunwaySurfaceInfo(state.x, state.z) : null;
  const terrainY = getTerrainElevation ? getTerrainElevation(state.x, state.z) : 0;

  if (runway && runway.onRunway) {
    const deckY = runway.surfaceY + GEAR_CLEARANCE_M;
    if (state.y <= deckY) {
      if (state.gear < 0.65 && !state.onGround) {
        // Gear-up belly scrape
        state.hullPct = Math.max(0, state.hullPct - 18);
        state.y = deckY + 0.6;
        state.vy = Math.max(3.5, Math.abs(state.vy) * 0.4);
        events.push('GEAR_UP_SCRAPE');
      } else {
        if (!state.onGround) {
          const vsiBefore = state.vy * MS_TO_FPM;
          const spdKt = Math.hypot(state.vx, state.vy, state.vz) * MS_TO_KT;
          if (Math.abs(vsiBefore) > 950 || Math.abs(state.roll) > 0.42) {
            state.hullPct = Math.max(0, state.hullPct - 28);
            state.y = deckY + 0.8;
            state.vy = 5.0;
            events.push('RUNWAY_CRASH');
          } else {
            touchdownGrade = evaluateTouchdownGrade(vsiBefore, spdKt, state.roll, runway.centerOffset ?? 0);
            state.lastTouchdown = touchdownGrade;
            state.onGround = true;
            state.y = deckY;
            state.vy = 0;
            state.fuelPct = Math.min(100, state.fuelPct + touchdownGrade.bonusFuelPct);
            events.push('TOUCHDOWN');
            events.push(`TOUCHDOWN_${touchdownGrade.grade}`);
          }
        } else {
          // Rolling on runway
          state.y = deckY;
          if (state.vy < 0) state.vy = 0;

          // Takeoff rotation check
          if (speedMs * MS_TO_KT > 58 && state.elevatorInput > 0.12 && aero.liftForce > WEIGHT_N * 0.96) {
            state.onGround = false;
            state.vy = Math.max(2.2, state.vy);
            events.push('TAKEOFF');
          }

          // Refuel & repair when slow on runway
          if (speedMs * MS_TO_KT < 18) {
            if (state.fuelPct < 99.5 || state.hullPct < 99.5) {
              state.fuelPct = Math.min(100, state.fuelPct + 14 * h);
              state.hullPct = Math.min(100, state.hullPct + 6 * h);
              events.push('REFUELING');
            }
          }
        }
      }
    } else if (state.onGround && state.y > deckY + 0.4) {
      state.onGround = false;
    }
  } else {
    state.onGround = false;
    const groundY = Math.max(0, terrainY);
    if (state.y <= groundY + 1.8) {
      const impactSpeed = Math.hypot(state.vx, state.vy, state.vz);
      const dmg = Math.min(45, Math.max(12, impactSpeed * 0.45));
      state.hullPct = Math.max(0, state.hullPct - dmg);
      state.y = groundY + 4.5;
      state.vy = Math.max(8, Math.abs(state.vy) * 0.45);
      state.vx *= 0.72;
      state.vz *= 0.72;
      state.pitch = Math.max(0.08, state.pitch);
      events.push(groundY <= 0.35 ? 'WATER_CRASH' : 'TERRAIN_CRASH');
    }
  }

  // 6. Update derived telemetry
  const finalSpeedMs = Math.hypot(state.vx, state.vy, state.vz);
  state.speedKt = Math.round(finalSpeedMs * MS_TO_KT);
  state.altitudeM = Math.max(0, Math.round(state.y));
  state.vsiFpm = Math.round(state.vy * MS_TO_FPM);

  return { events, touchdownGrade };
}
