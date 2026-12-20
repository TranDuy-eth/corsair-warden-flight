import { initSortie } from './sortie-director.js';
const P = {
  '1': [0, { x: 240, y: 120, z: 320, yaw: -.35, pitch: .03, roll: -.38, vx: -29.5, vy: 2.6, vz: -80.8, speedKt: 168, altitudeM: 120, vsiFpm: 420, throttle: .84, gear: 0, gearTarget: 0, flaps: 0, flapsDeg: 0, fuelPct: 84, bingoFuelPct: 20, cargoMassKg: 260, massKg: 4980, stallKt: 62, windDirDeg: 265, windKt: 12, score: 750, onGround: false, debriefOpen: false, zones: { nose: 100, portWing: 88, stbdWing: 100, fuselage: 96, tail: 100, gear: 100 }, iceZones: { portWing: 24, stbdWing: 8, tail: 4, carb: 10 }, trimHint: 'PORT WING ICE · HOLD 2° R', papiDots: [1, 1, 0, 0] }],
  '2': [1, { x: 1190, y: 64, z: -1600, yaw: 1.571, pitch: -.06, roll: 0, vx: 64, vy: -4.2, vz: 0, speedKt: 124, altitudeM: 64, vsiFpm: -640, throttle: .54, gear: 1, gearTarget: 1, flaps: .67, flapsDeg: 20, fuelPct: 48, bingoFuelPct: 20, cargoMassKg: 190, massKg: 4688, stallKt: 59, windDirDeg: 280, windKt: 14, score: 1120, onGround: false, debriefOpen: false, zones: { nose: 94, portWing: 76, stbdWing: 96, fuselage: 92, tail: 98, gear: 100 }, iceZones: { portWing: 36, stbdWing: 18, tail: 10, carb: 30 }, carbIceWarn: true, trimHint: 'PORT WING ICE · HOLD 2° R', papiDots: [1, 1, 0, 0] }],
  '3': [2, { x: -195, y: 245, z: 265, yaw: .12, pitch: .03, roll: -.14, vx: 10, vy: 1.5, vz: -74, speedKt: 145, altitudeM: 245, vsiFpm: 280, throttle: .78, gear: 0, gearTarget: 0, flaps: .33, flapsDeg: 10, fuelPct: 31, bingoFuelPct: 24, cargoMassKg: 190, massKg: 4582, stallKt: 58, windDirDeg: 305, windKt: 18, score: 1480, dropsLeft: 1, onGround: false, debriefOpen: false, zones: { nose: 92, portWing: 72, stbdWing: 90, fuselage: 94, tail: 88, gear: 100 }, iceZones: { portWing: 48, stbdWing: 22, tail: 14, carb: 34 }, carbIceWarn: true, trimHint: 'PORT WING ICE · HOLD 2° R', papiDots: [1, 0, 0, 0] }],
  '4': [1, { x: 1960, y: 9.55, z: -1600, yaw: -1.571, pitch: .08, roll: 0, vx: -48, vy: -.5, vz: 0, speedKt: 92, altitudeM: 10, vsiFpm: -114, throttle: .18, gear: 1, gearTarget: 1, flaps: 1, flapsDeg: 30, fuelPct: 19, bingoFuelPct: 20, cargoMassKg: 0, massKg: 4318, stallKt: 55, windDirDeg: 272, windKt: 10, score: 2150, onGround: true, debriefOpen: true, bingoFuelWarn: true, zones: { nose: 90, portWing: 82, stbdWing: 96, fuselage: 94, tail: 98, gear: 92 }, iceZones: { portWing: 18, stbdWing: 6, tail: 2, carb: 8 }, trimHint: 'TOUCHDOWN OK · REFIT READY', papiDots: [1, 1, 0, 0], lastTouchdown: { grade: 'S', vsiFpm: -114, centerOffset: 0.4, bonusFuelPct: 18, score: 500, runwayId: 'RWY 27' } }],
};
export function applyShowcasePreset(state, shotId, cargoDropSys = null) {
  const entry = P[String(shotId)];
  if (!entry) return state;
  initSortie(state, entry[0]);
  Object.assign(state, entry[1]);
  if (String(shotId) === '3' && cargoDropSys?.spawnDrop) cargoDropSys.spawnDrop(state.x, state.y - 6, state.z - 12);
  return state;
}
