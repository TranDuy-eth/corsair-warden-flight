// Nordic Fjord Air Patrol fleet catalog: four original maritime turboprop airframes.

export const FLEET_AIRFRAMES = [
  {
    id: 'CW9_SKUA',
    code: 'CW-9 Skua',
    name: 'CW-9 Skua Twin-Boom Warden',
    role: 'All-Weather Fjord Patrol & Rescue',
    emptyMassKg: 3240,
    maxFuelKg: 680,
    wingAreaM2: 24.6,
    maxThrustN: 21800,
    wepMult: 1.32,
    baseStallKts: 63,
    cruiseKts: 168,
    vneKts: 245,
    fuelBurnKgPerMin: 7.4,
    podCapacity: 3,
    podMassKg: 120,
  },
  {
    id: 'KV4_TERN',
    code: 'KV-4 Tern',
    name: 'KV-4 Tern Coastal Scout',
    role: 'Fast Slalom & Beacon Reconnaissance',
    emptyMassKg: 2480,
    maxFuelKg: 510,
    wingAreaM2: 20.4,
    maxThrustN: 18600,
    wepMult: 1.36,
    baseStallKts: 58,
    cruiseKts: 184,
    vneKts: 265,
    fuelBurnKgPerMin: 6.1,
    podCapacity: 2,
    podMassKg: 120,
  },
  {
    id: 'NH12_FULMAR',
    code: 'NH-12 Fulmar',
    name: 'NH-12 Fulmar Heavy Lifter',
    role: 'Deep-Storm Heavy Cargo Airlift',
    emptyMassKg: 4350,
    maxFuelKg: 960,
    wingAreaM2: 31.8,
    maxThrustN: 28900,
    wepMult: 1.28,
    baseStallKts: 69,
    cruiseKts: 158,
    vneKts: 228,
    fuelBurnKgPerMin: 9.6,
    podCapacity: 4,
    podMassKg: 120,
  },
  {
    id: 'SV6_AUK',
    code: 'SV-6 Auk',
    name: 'SV-6 Auk STOL Utility',
    role: 'Short-Strip Harbor & Ridge Supply',
    emptyMassKg: 2790,
    maxFuelKg: 590,
    wingAreaM2: 27.2,
    maxThrustN: 19800,
    wepMult: 1.3,
    baseStallKts: 52,
    cruiseKts: 146,
    vneKts: 208,
    fuelBurnKgPerMin: 6.6,
    podCapacity: 3,
    podMassKg: 120,
  },
];

export function getFleetAirframe(idOrCode = 'CW9_SKUA') {
  const key = String(idOrCode).toUpperCase();
  return (
    FLEET_AIRFRAMES.find(
      (a) => a.id.toUpperCase() === key || a.code.toUpperCase() === key
    ) || FLEET_AIRFRAMES[0]
  );
}
