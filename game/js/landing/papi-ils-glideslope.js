// Localizer, 3-deg glideslope needle, 4-lamp PAPI array, and approach on-speed flag.

import { DEG_TO_RAD, RAD_TO_DEG, clamp, round1, round2 } from '../flight/aerodynamics-lift-drag.js';

const STRIPS = [
  { id: 'RWY36', x: 0, y: 8.0, z: 0, len: 900, headingDeg: 0 },
  { id: 'RWY09', x: 1800, y: 7.5, z: -1600, len: 780, headingDeg: 90 },
];

export function evaluateIlsAndPapi(s, inp) {
  const list = Array.isArray(inp) && inp.length ? inp : STRIPS;
  const rwy = (inp && typeof inp.x === 'number' ? inp : inp?.runway) ||
    (s.divertRunwayId && list.find((r) => r.id === s.divertRunwayId)) ||
    list.reduce((b, r) => (Math.hypot((s.x || 0) - r.x, (s.z || 0) - r.z) < Math.hypot((s.x || 0) - b.x, (s.z || 0) - b.z) ? r : b), list[0]);

  const rad = (rwy.headingDeg ?? 90) * DEG_TO_RAD;
  let fx = Math.sin(rad), fz = -Math.cos(rad);
  const dx = (s.x || 0) - rwy.x, dz = (s.z || 0) - rwy.z;
  if (dx * fx + dz * fz > 140) { fx = -fx; fz = -fz; }

  const alongM = dx * fx + dz * fz, crossM = dx * (-fz) + dz * fx;
  const distM = Math.hypot(dx, dz), halfL = (rwy.len || rwy.length || 840) * 0.5;
  const aimM = Math.max(45, -alongM - Math.max(90, halfL - 150));
  const gsDeg = Math.atan2((s.y || 0) - (rwy.y ?? 7.5), aimM) * RAD_TO_DEG;

  const localizerDot = round2(clamp((Math.atan2(crossM, aimM) * RAD_TO_DEG) / 1.25, -2, 2));
  const glideslopeDot = round2(clamp((gsDeg - 3.0) / 0.35, -2, 2));
  const whites = gsDeg > 3.5 ? 4 : gsDeg > 3.17 ? 3 : gsDeg >= 2.83 ? 2 : gsDeg >= 2.5 ? 1 : 0;
  const papiLamps = [0, 1, 2, 3].map((i) => (i < whites ? 'white' : 'red'));

  const targetKts = Math.round((s.stallSpeedKts || 62) * 1.26), errKts = Math.round((s.speedKt || 110) - targetKts);
  return (s.ils = {
    active: distM < 3600 && alongM < halfL, runwayId: rwy.id || 'RWY09', distToRwyM: Math.round(distM),
    crossTrackM: round1(crossM), glideAngleDeg: round2(gsDeg), localizerDot, glideslopeDot,
    locDev: round2(clamp(localizerDot * 0.5, -1, 1)), gsDev: round2(clamp(glideslopeDot * 0.5, -1, 1)),
    papiLamps, targetApproachKts: targetKts, speedErrorKts: errKts, onSpeed: Math.abs(errKts) <= 8,
  });
}
