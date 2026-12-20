// 24-sortie Nordic Coast-Guard campaign (6 kinds x 4 airframes).
export const AIRFRAMES = [
  { id: 'skua', name: 'CW-9 Skua', baseMassKg: 4200, stallKt: 58, fuelCapKg: 980 },
  { id: 'shearwater', name: 'CW-9B Shearwater', baseMassKg: 4480, stallKt: 60, fuelCapKg: 1120 },
  { id: 'gannet', name: 'CW-11 Gannet', baseMassKg: 4920, stallKt: 63, fuelCapKg: 1260 },
  { id: 'osprey', name: 'CW-12 Osprey', baseMassKg: 5250, stallKt: 65, fuelCapKg: 1420 },
];
export const MISSION_KINDS = ['PATROL', 'ILS', 'RESCUE', 'MEDEVAC', 'ICE_RECON', 'CARGO_DROP'];
const CDR = 'CDR. ASTRID SOLBERG // OPS', RES = 'LT. MIKKEL LINDQVIST // RESCUE';
const PC = 'assets/commander.jpg', PR = 'assets/rescuer.jpg';
const BASES = [
  { k: 'PATROL', t: 'Fjord Beacon Slalom', w: 'golden_fjord', s: CDR, p: PC,
    l: 'Thread granite narrows; keep wings level.',
    sp: { x: 0, y: 175, z: 1450, yaw: 0, pitch: .02, roll: 0, speedMs: 84, throttle: .78, gear: 0, flaps: 0 },
    g: [[160,125,140,46,'GATE 01'],[60,122,-260,46,'GATE 02'],[-120,145,-720,46,'GATE 03'],[40,175,-1180,46,'GATE 04']],
    d: [], r: 'RWY09' },
  { k: 'ILS', t: 'Harbor Island Dusk ILS', w: 'dusk_ils', s: CDR, p: PC,
    l: 'Hold 3 deg glideslope onto Harbor RWY 09.',
    sp: { x: 450, y: 120, z: -1600, yaw: 1.571, pitch: -.04, roll: 0, speedMs: 68, throttle: .56, gear: 1, flaps: .67 },
    g: [[960,82,-1600,52,'OM 09'],[1340,26,-1600,48,'MM 09']],
    d: [], r: 'RWY09' },
  { k: 'RESCUE', t: 'Alpine Ridge Rescue Drop', w: 'alpine_storm', s: RES, p: PR,
    l: 'Press SPACE over orange flares to drop twin pods.',
    sp: { x: -420, y: 310, z: 820, yaw: .25, pitch: .02, roll: 0, speedMs: 76, throttle: .76, gear: 0, flaps: .33 },
    g: [], d: [[-190,190,220,130,'ALPHA FLARE'],[260,220,-480,130,'BRAVO FLARE']], r: 'RWY27' },
  { k: 'MEDEVAC', t: 'Skerry Outpost Medevac', w: 'dusk_ils', s: CDR, p: PC,
    l: 'Priority serum run. Mind bingo fuel margin.',
    sp: { x: 220, y: 210, z: 1200, yaw: -.18, pitch: .01, roll: 0, speedMs: 82, throttle: .76, gear: 0, flaps: 0 },
    g: [[80,145,350,48,'CORRIDOR A'],[-60,110,-600,48,'SKERRY IN']],
    d: [[180,140,-1200,140,'MED PAD']], r: 'RWY27' },
  { k: 'ICE_RECON', t: 'Glacier Shelf Ice Patrol', w: 'alpine_storm', s: RES, p: PR,
    l: 'Sub-zero cloud deck. Watch wing ice & carb heat.',
    sp: { x: -300, y: 260, z: 980, yaw: .14, pitch: .02, roll: 0, speedMs: 79, throttle: .74, gear: 0, flaps: 0 },
    g: [[-120,210,120,50,'ICE LINE 1'],[140,230,-840,50,'ICE LINE 2']],
    d: [], r: 'RWY09' },
  { k: 'CARGO_DROP', t: 'Lighthouse Crate Supply', w: 'clear_harbor', s: RES, p: PR,
    l: 'Heavy crates aft; each drop trims mass & Vs.',
    sp: { x: 120, y: 185, z: 960, yaw: -.1, pitch: .02, roll: 0, speedMs: 74, throttle: .75, gear: 0, flaps: .33 },
    g: [], d: [[-120,130,160,135,'WEST LIGHT'],[220,120,-560,135,'NORTH PIER']], r: 'RWY27' },
];
const SECTORS = ['Skagerrak', 'Lofoten', 'Nordkap', 'Hardanger'];
export const CAMPAIGN_SORTIES = Array.from({ length: 24 }, (_, i) => {
  const b = BASES[i % 6], tier = Math.floor(i / 6), f = AIRFRAMES[tier % 4];
  const windKt = 9 + tier * 4 + (i % 3) * 2;
  return {
    index: i, id: `sortie-${String(i + 1).padStart(2, '0')}-${b.k.toLowerCase()}`,
    tag: `SORTIE ${String(i + 1).padStart(2, '0')} // ${b.k}`, kind: b.k,
    title: `${SECTORS[tier]} ${b.t}`, shortDesc: `${f.name} · ${windKt} kt · ${b.k}`,
    airframe: f, weatherKey: b.w, windDirDeg: (255 + i * 17) % 360, windKt,
    bingoFuelPct: 18 + tier * 3,
    cargoMassKg: b.k === 'CARGO_DROP' ? 680 : b.k === 'RESCUE' || b.k === 'MEDEVAC' ? 420 : 180,
    icingRate: b.k === 'ICE_RECON' || b.w === 'alpine_storm' ? 0.55 : 0.12,
    portrait: b.p, speaker: b.s, briefingLine: b.l, spawn: { ...b.sp },
    gates: b.g.map(([x, y, z, radius, label]) => ({ x, y, z, radius, label })),
    dropZones: b.d.map(([x, y, z, radius, label]) => ({ x, y, z, radius, label })),
    ilsRunwayId: b.r,
  };
});
