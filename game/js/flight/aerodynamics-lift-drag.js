// Aerodynamic lift, induced/parasitic drag, flaps/gear drag, and bank-induced lift loss.
export function computeAeroForces(state, airDensity, wingArea) {
  const s = state, rho = airDensity ?? computeAirDensity(s.y), area = wingArea ?? s.airframe?.wingAreaM2 ?? 24.6;
  const w = s.windVecMs || {}, rx = s.vx - (w.wx || 0), ry = s.vy - (w.wy || 0), rz = s.vz - (w.wz || 0);
  const vAir = Math.hypot(rx, ry, rz), b = computeAircraftBasis(s.pitch, s.yaw, s.roll);

  const vf = Math.max(4, Math.abs(rx * b.fwd.x + ry * b.fwd.y + rz * b.fwd.z));
  const aoa = clamp(Math.atan2(-(rx * b.up.x + ry * b.up.y + rz * b.up.z), vf), -0.65, 0.75);
  const slip = clamp(Math.atan2(rx * b.right.x + ry * b.right.y + rz * b.right.z, Math.max(6, vf)), -0.6, 0.6);
  const flp = clamp(s.flaps || 0, 0, 1), gr = clamp(s.gear || 0, 0, 1), ice = clamp((s.wingIcePct || 0) / 100, 0, 1);

  const sf = clamp((Math.abs(aoa) - (15.8 + flp * 2.4 - ice * 3.8) * DEG_TO_RAD) / (8.5 * DEG_TO_RAD), 0, 1);
  const cl = lerp((0.24 + flp * 0.56 + 4.72 * aoa) * (1 - ice * 0.22), Math.sin(2 * aoa) * 0.98, sf * 0.84);
  const cd0 = 0.023 + (s.damageTrim?.dragPenalty || 0) + (s.engineOutState?.dragPenalty || 0) + ice * 0.026;
  const cd = cd0 + Math.pow(flp, 1.25) * 0.052 + gr * 0.038 + slip * slip * 0.18 + 0.045 * cl * cl + sf * 0.64;

  const qPa = 0.5 * rho * vAir * vAir, liftN = qPa * area * cl, dragN = qPa * area * cd, cosR = Math.cos(s.roll);
  return {
    basis: b, vAir, qPa, cl, cd, aoaRad: aoa, stallFactor: sf, liftForceN: liftN, dragForceN: dragN,
    aoaDeg: round1(aoa * RAD_TO_DEG), sideslipDeg: round1(slip * RAD_TO_DEG), verticalLiftN: liftN * cosR,
    bankLiftLossPct: round1(clamp((1 - Math.max(0, cosR)) * 100, 0, 100)),
    gLoad: round2(clamp(liftN / (Math.max(1800, s.totalMassKg || 4200) * GRAVITY), -3.5, 8.5)),
  };
}

export function computeAircraftBasis(p = 0, y = 0, r = 0) {
  const cp = Math.cos(p), sp = Math.sin(p), cy = Math.cos(y), sy = Math.sin(y), cr = Math.cos(r), sr = Math.sin(r);
  return { fwd: { x: cp * sy, y: sp, z: -cp * cy }, up: { x: cy * sr - sy * sp * cr, y: cp * cr, z: sy * sr + cy * sp * cr }, right: { x: cy * cr + sy * sp * sr, y: -cp * sr, z: sy * cr - cy * sp * sr } };
}

export const computeAirDensity = (h = 0) => 1.225 * Math.exp(-Math.max(0, h) / 8500);
export const DEG_TO_RAD = Math.PI / 180, RAD_TO_DEG = 180 / Math.PI;
export const MS_TO_KT = 1.943844, KT_TO_MS = 1 / MS_TO_KT, MS_TO_FPM = 196.8504, GRAVITY = 9.81;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
export const round1 = (v) => Math.round(v * 10) / 10, round2 = (v) => Math.round(v * 100) / 100;
