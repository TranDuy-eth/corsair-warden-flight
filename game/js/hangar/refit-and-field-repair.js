export const REFIT_CATALOG = [
  {
    id: 'patch-hail-dent',
    key: 'F1',
    label: 'Patch Hail Dent',
    costPts: 150,
    effect: '+18% PORT/NOSE HULL',
    apply(state) {
      if (!state.zones) return;
      state.zones.nose = Math.min(100, state.zones.nose + 18);
      state.zones.portWing = Math.min(100, state.zones.portWing + 18);
      state.hullPct = Math.min(100, (state.hullPct ?? 90) + 14);
    },
  },
  {
    id: 'deice-boots',
    key: 'F2',
    label: 'De-Ice Boots',
    costPts: 120,
    effect: 'CLEAR ICE · -2 Vs',
    apply(state) {
      state.iceZones = { portWing: 0, stbdWing: 0, tail: 0, carb: 0 };
      state.deiceActive = true;
      state.carbIceWarn = false;
      state.stallKt = Math.max(52, (state.stallKt ?? 58) - 2);
      state.trimHint = 'DE-ICE BOOTS ARMED';
    },
  },
  {
    id: 'aux-ferry-tank',
    key: 'F3',
    label: 'Aux Ferry Tank',
    costPts: 200,
    effect: '+28% FUEL · +175 KG',
    apply(state) {
      state.fuelPct = Math.min(100, (state.fuelPct ?? 50) + 28);
      state.massKg = (state.massKg ?? 4200) + 175;
      state.bingoFuelWarn = state.fuelPct <= (state.bingoFuelPct ?? 20);
    },
  },
];

export function applyRefitOrRepair(state, refitId) {
  const item = REFIT_CATALOG.find((r) => r.id === refitId || r.key === refitId);
  if (!item) return { ok: false, reason: 'UNKNOWN_REFIT' };
  const pts = state.score ?? 0;
  if (pts < item.costPts) return { ok: false, reason: 'INSUFFICIENT_PTS', item };
  state.score = pts - item.costPts;
  item.apply(state);
  if (!Array.isArray(state.refitLog)) state.refitLog = [];
  state.refitLog.push(item.label);
  state.lastRefit = item;
  return { ok: true, item };
}
