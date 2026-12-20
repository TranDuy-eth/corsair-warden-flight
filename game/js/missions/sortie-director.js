import { CAMPAIGN_SORTIES } from './campaign-24-sorties.js';
const opt = (key, label, delta, fuel, ice, score, mass) => ({ key, label, delta, fuel, ice, score, mass });
const CALLS = [
  { id: 'ice', speaker: 'CDR. ASTRID SOLBERG // OPS', portrait: 'assets/commander.jpg',
    title: 'ICING FRONT AHEAD', text: 'Rime cloud at 600 ft. Pick route:',
    options: [
      opt('1', 'CLIMB OVER', '+1200FT · -7% FUEL', -7, -18, 180, 0),
      opt('2', 'HOLD DECK', 'ICE RISK · +220 PTS', -1, 16, 220, 0),
      opt('3', 'JETTISON POD', '-190 KG · -2 Vs', 0, -6, 90, -190),
    ] },
  { id: 'slot', speaker: 'LT. MIKKEL LINDQVIST // RESCUE', portrait: 'assets/rescuer.jpg',
    title: 'HARBOR SLOT CALL', text: 'Skiff flares 2 nm north in 18 kt gust.',
    options: [
      opt('1', 'DROP NOW', '-190 KG · +300 PTS', -2, 0, 300, -190),
      opt('2', 'CIRCLE WIDE', '-5% FUEL · SAFE', -5, 0, 160, 0),
      opt('3', 'RTB DIRECT', '+8% MARGIN · -100', 0, -8, -100, 0),
    ] },
  { id: 'carb', speaker: 'CDR. ASTRID SOLBERG // TOWER', portrait: 'assets/commander.jpg',
    title: 'DEWPOINT DROP', text: 'Carb temp near 0°C on approach.',
    options: [
      opt('1', 'CARB HEAT ON', '-4% THR · NO ICE', -2, -22, 150, 0),
      opt('2', 'LEAN MIX', '+4% FUEL · WARM', 4, 6, 120, 0),
      opt('3', 'FULL POWER', '-6% FUEL · +180 PTS', -6, -10, 180, 0),
    ] },
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function ensureAirframeState(state, sortie) {
  state.zones = state.zones || { nose: 100, portWing: 100, stbdWing: 100, fuselage: 100, tail: 100, gear: 100 };
  state.iceZones = state.iceZones || { portWing: 0, stbdWing: 0, tail: 0, carb: 0 };
  const base = sortie?.airframe?.baseMassKg ?? 4200;
  state.airframeName = sortie?.airframe?.name ?? 'CW-9 Skua';
  state.cargoMassKg = sortie?.cargoMassKg ?? 380;
  state.bingoFuelPct = sortie?.bingoFuelPct ?? 20;
  state.massKg = Math.round(base + state.cargoMassKg + (state.fuelPct ?? 86) * 6.2);
  state.stallKt = Math.round((sortie?.airframe?.stallKt ?? 58) * Math.sqrt(state.massKg / 4200));
  state.score = state.score ?? 0;
  state.sortieIndex = sortie?.index ?? 0;
  state.sortieElapsed = 0;
  state.radioResolved = 0;
  state.activeCall = state.activeCall || CALLS[0];
  state.trimHint = '';
  state.debriefOpen = false;
  state.refitLog = state.refitLog || [];
}
export function initSortie(state, sortieIndex = 0) {
  const idx = ((sortieIndex % 24) + 24) % 24, s = CAMPAIGN_SORTIES[idx], sp = s.spawn;
  Object.assign(state, {
    x: sp.x, y: sp.y, z: sp.z, yaw: sp.yaw, pitch: sp.pitch, roll: sp.roll,
    vx: Math.sin(sp.yaw) * Math.cos(sp.pitch) * sp.speedMs, vy: Math.sin(sp.pitch) * sp.speedMs,
    vz: -Math.cos(sp.yaw) * Math.cos(sp.pitch) * sp.speedMs, throttle: sp.throttle,
    gear: sp.gear, gearTarget: sp.gear, flaps: sp.flaps, flapsDeg: Math.round(sp.flaps * 30),
    wep: false, onGround: false, hullPct: 100, fuelPct: 86, dropsLeft: 3,
    windDirDeg: s.windDirDeg, windKt: s.windKt, sortie: s, activeCall: CALLS[idx % CALLS.length],
  });
  ensureAirframeState(state, s);
  return s;
}
export function answerTacticalCall(state, idx) {
  const o = state.activeCall?.options[idx];
  if (!o) return null;
  state.fuelPct = clamp((state.fuelPct ?? 80) + o.fuel, 0, 100);
  state.score = Math.max(0, (state.score ?? 0) + o.score);
  state.cargoMassKg = Math.max(0, (state.cargoMassKg ?? 0) + o.mass);
  if (state.iceZones) {
    state.iceZones.portWing = clamp(state.iceZones.portWing + o.ice, 0, 100);
    state.iceZones.carb = clamp(state.iceZones.carb + o.ice * 0.7, 0, 100);
  }
  state.radioResolved = (state.radioResolved ?? 0) + 1;
  state.lastCallOutcome = `${o.label} (${o.delta})`;
  state.activeCall = CALLS[(state.radioResolved + (state.sortieIndex ?? 0)) % CALLS.length];
  return o;
}
export function stepSortieDirector(state, dt = 0.016) {
  const h = clamp(dt, 0, 0.1), s = state.sortie ?? CAMPAIGN_SORTIES[state.sortieIndex ?? 0];
  state.sortieElapsed = (state.sortieElapsed ?? 0) + h;
  const iz = (state.iceZones = state.iceZones || { portWing: 0, stbdWing: 0, tail: 0, carb: 0 });
  const rate = s?.icingRate ?? 0.14;
  if (!state.onGround && state.y > 160 && !state.deiceActive) {
    iz.portWing = Math.min(100, iz.portWing + rate * h * 1.4);
    iz.stbdWing = Math.min(100, iz.stbdWing + rate * h * 0.9);
    iz.carb = Math.min(100, iz.carb + rate * h * 0.8);
  } else if (state.deiceActive) {
    iz.portWing = Math.max(0, iz.portWing - 12 * h);
    iz.stbdWing = Math.max(0, iz.stbdWing - 12 * h);
    iz.carb = Math.max(0, iz.carb - 16 * h);
  }
  state.massKg = Math.round((s?.airframe?.baseMassKg ?? 4200) + (state.cargoMassKg ?? 0) + (state.fuelPct ?? 0) * 6.2);
  state.stallKt = Math.round((s?.airframe?.stallKt ?? 58) * Math.sqrt(state.massKg / 4200) + (iz.portWing + iz.stbdWing) * 0.05);
  state.carbIceWarn = iz.carb >= 25;
  state.bingoFuelWarn = (state.fuelPct ?? 100) <= (state.bingoFuelPct ?? 20);
  state.trimHint = iz.portWing >= 15 ? 'PORT WING ICE · HOLD 2° R' : state.carbIceWarn ? 'CARB ICE · ENGAGE HEAT' : state.bingoFuelWarn ? 'BINGO FUEL · RTB' : 'TRIM NOMINAL';
  return state.trimHint;
}
