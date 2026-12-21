export function initSortie(state, sortieIndex = 0) {
  const idx = ((sortieIndex % 24) + 24) % 24, s = CAMPAIGN_SORTIES[idx], sp = s.spawn;
  Object.assign(state, {
    x: sp.x, y: sp.y, z: sp.z, yaw: sp.yaw, pitch: sp.pitch, roll: sp.roll,
    vx: Math.sin(sp.yaw) * Math.cos(sp.pitch) * sp.speedMs, vy: Math.sin(sp.pitch) * sp.speedMs,
    vz: -Math.cos(sp.yaw) * Math.cos(sp.pitch) * sp.speedMs, throttle: sp.throttle,
    gear: sp.gear, gearTarget: sp.gear, flaps: sp.flaps, flapsDeg: Math.round(sp.flaps * 30),
    wep: false, onGround: false, hullPct: 100, fuelPct: 86, dropsLeft: 3, cargoDrops: 0,
    windDirDeg: s.windDirDeg, windKt: s.windKt, sortie: s, activeCall: CALLS[idx % CALLS.length],
  });
  ensureAirframeState(state, s);
  return s;
}
import { CAMPAIGN_SORTIES } from './campaign-24-sorties.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const opt = (key, label, delta, fuel, ice, score, mass) => ({ key, label, delta, fuel, ice, score, mass });
const CALLS = [
  { id: 'ice', speaker: 'CDR. ASTRID SOLBERG // OPS', portrait: 'assets/commander.jpg',
    title: 'ICING FRONT AHEAD', text: 'Rime cloud at 600 ft. Pick route:',
    options: [
      opt('1', 'CLIMB OVER', '+1200FT · -7% FUEL', -7, -18, 180, 0),
      opt('2', 'HOLD DECK', 'ICE RISK · +220 PTS', -1, 16, 220, 0),
      opt('3', 'JETTISON POD', '-190 KG · -2 Vs', 0, -6, 90, -190),
    ] },
  { id: 'slot', speaker: 'CDR. ASTRID SOLBERG // TOWER', portrait: 'assets/commander.jpg',
    title: 'RWY 09 CROSSWIND SLOT', text: '2W/2R PAPI locked. 14 kt crosswind:',
    options: [
      opt('1', 'COMMIT LAND', 'SINK <150 · +300 PTS', -2, 0, 300, 0),
      opt('2', 'GO-AROUND', '-6% FUEL · SAFE', -6, -8, 140, 0),
      opt('3', 'FEATHER PROP', '+5% FUEL · +180 PTS', 5, 0, 180, 0),
    ] },
  { id: 'carb', speaker: 'LT. MIKKEL LINDQVIST // RESCUE', portrait: 'assets/rescuer.jpg',
    title: 'TRAWLER FLARE SIGHTED', text: 'Research vessel 280m ahead in squall.',
    options: [
      opt('1', 'DROP TWIN POD', '-240 KG · +350 PTS', -2, 0, 350, -240),
      opt('2', 'CARB HEAT ON', '-4% THR · NO ICE', -2, -22, 150, 0),
      opt('3', 'HOLD PATTERN', '-5% FUEL · SAFE', -5, 4, 110, 0),
    ] },
];
export function ensureAirframeState(s, so) {
  s.zones = s.zones || { nose: 100, portWing: 100, stbdWing: 100, fuselage: 100, tail: 100, gear: 100 };
  s.iceZones = s.iceZones || { portWing: 0, stbdWing: 0, tail: 0, carb: 0 };
  s.airframeName = so?.airframe?.name ?? 'CW-9 Skua';
  s.cargoMassKg = so?.cargoMassKg ?? 380; s.bingoFuelPct = so?.bingoFuelPct ?? 20;
  s.massKg = Math.round((so?.airframe?.baseMassKg ?? 4200) + s.cargoMassKg + (s.fuelPct ?? 86) * 6.2);
  s.stallKt = Math.round((so?.airframe?.stallKt ?? 58) * Math.sqrt(s.massKg / 4200));
  s.score = s.score ?? 0; s.sortieIndex = so?.index ?? 0; s.sortieElapsed = 0; s.radioResolved = 0;
  s.activeCall = s.activeCall === undefined ? CALLS[0] : s.activeCall;
  s.trimHint = ''; s.debriefOpen = false; s.refitLog = s.refitLog || [];
}
export function answerTacticalCall(s, idx) {
  const o = s.activeCall?.options[idx]; if (!o) return null;
  s.fuelPct = clamp((s.fuelPct ?? 80) + o.fuel, 0, 100);
  s.score = Math.max(0, (s.score ?? 0) + o.score); s.cargoMassKg = Math.max(0, (s.cargoMassKg ?? 0) + o.mass);
  if (o.mass < 0) s.cargoDrops = (s.cargoDrops ?? 0) + 1;
  if (s.iceZones) { s.iceZones.portWing = clamp(s.iceZones.portWing + o.ice, 0, 100); s.iceZones.carb = clamp(s.iceZones.carb + o.ice * .7, 0, 100); }
  s.radioResolved = (s.radioResolved ?? 0) + 1; s.lastCallOutcome = `${o.label} (${o.delta})`;
  s.activeCall = CALLS[(s.radioResolved + (s.sortieIndex ?? 0)) % CALLS.length]; return o;
}
export function stepSortieDirector(s, dt = .016) {
  const h = clamp(dt, 0, .1), so = s.sortie ?? CAMPAIGN_SORTIES[s.sortieIndex ?? 0];
  s.sortieElapsed = (s.sortieElapsed ?? 0) + h;
  const iz = (s.iceZones = s.iceZones || { portWing: 0, stbdWing: 0, tail: 0, carb: 0 }), rate = so?.icingRate ?? .14;
  if (!s.onGround && s.y > 160 && !s.deiceActive) { iz.portWing = Math.min(100, iz.portWing + rate * h * 1.4); iz.stbdWing = Math.min(100, iz.stbdWing + rate * h * .9); iz.carb = Math.min(100, iz.carb + rate * h * .8); }
  else if (s.deiceActive) { iz.portWing = Math.max(0, iz.portWing - 12 * h); iz.stbdWing = Math.max(0, iz.stbdWing - 12 * h); iz.carb = Math.max(0, iz.carb - 16 * h); }
  s.massKg = Math.round((so?.airframe?.baseMassKg ?? 4200) + (s.cargoMassKg ?? 0) + (s.fuelPct ?? 0) * 6.2);
  s.stallKt = Math.round((so?.airframe?.stallKt ?? 58) * Math.sqrt(s.massKg / 4200) + (iz.portWing + iz.stbdWing) * .05);
  s.carbIceWarn = iz.carb >= 25; s.bingoFuelWarn = (s.fuelPct ?? 100) <= (s.bingoFuelPct ?? 20);
  s.trimHint = iz.portWing >= 15 ? `PORT WING ICE ${Math.round(iz.portWing)}% · HOLD 2.5° R` : s.carbIceWarn ? 'CARB ICE · ENGAGE HEAT' : s.bingoFuelWarn ? 'BINGO FUEL · RTB' : 'TRIM NOMINAL';
  return s.trimHint;
}
