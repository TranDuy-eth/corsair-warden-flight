export function applyBorrowedPartHandlingQuirk(state, quirkId = 'BORROWED_PORT_SLAT') {
  const q = QUIRKS[quirkId]; if (!q || !state) return null;
  (state.borrowedQuirks = state.borrowedQuirks || []).includes(quirkId) || state.borrowedQuirks.push(quirkId);
  q.apply(state); state.lastQuirk = q; return q;
}
export const QUIRKS = {
  BORROWED_PORT_SLAT: { id: 'BORROWED_PORT_SLAT', label: 'Borrowed Slat', biasRollDeg: 2.5,
    note: 'BORROWED PORT SLAT · HOLD 2.5° R',
    apply(s) { s.rollTrimBiasDeg = 2.5; s.stallKt = Math.max(52, (s.stallKt ?? 60) - 2); s.trimHint = 'PORT WING ICE · BORROWED PORT SLAT · HOLD 2.5° R'; } },
  FERRY_TANK_FIT: { id: 'FERRY_TANK_FIT', label: 'Ferry Tank Fit', biasRollDeg: .4,
    note: 'AUX TANK +175 KG · +28% FUEL',
    apply(s) { s.fuelPct = Math.min(100, (s.fuelPct ?? 50) + 28); s.massKg = (s.massKg ?? 4400) + 175; s.stallKt = Math.round((s.stallKt ?? 58) + 2); s.bingoFuelWarn = s.fuelPct <= (s.bingoFuelPct ?? 20); } },
  DEICE_BOOT_PATCH: { id: 'DEICE_BOOT_PATCH', label: 'De-Ice Boot Patch', biasRollDeg: 0,
    note: 'BOOTS PATCHED · ICE CLEARED',
    apply(s) { s.iceZones = { portWing: 0, stbdWing: 0, tail: 0, carb: 0 }; s.deiceActive = true; s.carbIceWarn = false; s.trimHint = 'DE-ICE BOOTS ARMED'; } },
};
