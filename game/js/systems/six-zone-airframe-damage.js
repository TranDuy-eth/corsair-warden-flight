// Six-zone airframe integrity (engine, wings, tail, gear, avionics) & asymmetric trim bias.

import { clamp, round2 } from '../flight/aerodynamics-lift-drag.js';

const ZONES = ['engine', 'leftWing', 'rightWing', 'tail', 'gear', 'avionics'];

export function createAirframeHealth() {
  return Object.fromEntries(ZONES.map((k) => [k, { health: 100, fault: 'NOMINAL' }]));
}

export function computeDamageAsymmetryTrim(s) {
  if (!s.zones) s.zones = createAirframeHealth();
  const z = s.zones;
  const lLoss = (100 - clamp(z.leftWing.health, 0, 100)) / 100;
  const rLoss = (100 - clamp(z.rightWing.health, 0, 100)) / 100;
  const diff = rLoss - lLoss;

  let sum = 0;
  const activeFaults = [];
  for (const k of ZONES) {
    sum += clamp(z[k]?.health ?? 100, 0, 100);
    if (z[k] && z[k].fault !== 'NOMINAL') activeFaults.push(`${k}:${z[k].fault}`);
  }
  s.hullPct = Math.round(sum / ZONES.length);

  const rollBias = Math.round(diff * 380) / 1000;
  return (s.damageTrim = {
    rollBias,
    yawBias: Math.round(diff * 190) / 1000,
    pitchAuthority: round2(clamp(0.45 + (z.tail.health / 100) * 0.55, 0.45, 1)),
    dragPenalty: Math.round(((lLoss + rLoss) * 0.016 + ((100 - z.gear.health) / 100) * 0.009) * 10000) / 10000,
    gearJammed: z.gear.health < 42,
    avionicsGlitch: z.avionics.health < 55,
    requiredAileronTrim: -rollBias,
    activeFaults,
    summary: activeFaults[0] || 'ALL ZONES NOMINAL',
  });
}

export function applyZoneFault(s, zone, amount = 18, faultLabel = 'HAIL LEADING-EDGE DENT') {
  if (!s.zones) s.zones = createAirframeHealth();
  const entry = s.zones[ZONES.includes(zone) ? zone : 'leftWing'];
  entry.health = Math.round(clamp(entry.health - Math.max(0, amount), 0, 100));
  entry.fault = entry.health < 96 && faultLabel ? faultLabel : 'NOMINAL';
  return computeDamageAsymmetryTrim(s);
}
