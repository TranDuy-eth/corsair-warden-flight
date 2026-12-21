export function applyRefitOrRepair(state, refitId) {
  const item = REFIT_CATALOG.find((r) => r.id === refitId || r.key === refitId);
  if (!item) return { ok: false, reason: 'UNKNOWN_REFIT' };
  const pts = state.score ?? 0;
  if (pts < item.costPts) return { ok: false, reason: 'INSUFFICIENT_PTS', item };
  state.score = pts - item.costPts;
  item.apply(state);
  (state.refitLog = state.refitLog || []).push(item.label);
  state.lastRefit = item;
  return { ok: true, item };
}
import { applyBorrowedPartHandlingQuirk } from './borrowed-part-quirks.js';
export const REFIT_CATALOG = [
  { id: 'repair', key: 'F1', label: 'Repair', costPts: 150, effect: '+18% PORT/NOSE HULL',
    apply(s) { if (!s.zones) return; s.zones.nose = Math.min(100, s.zones.nose + 18); s.zones.portWing = Math.min(100, s.zones.portWing + 18); s.hullPct = Math.min(100, (s.hullPct ?? 90) + 14); } },
  { id: 'borrowed-slat', key: 'F2', label: 'Borrowed Slat', costPts: 120, effect: '-2 Vs · +2.5°R BIAS',
    apply(s) { applyBorrowedPartHandlingQuirk(s, 'BORROWED_PORT_SLAT'); } },
  { id: 'deice-refit', key: 'F3', label: 'De-Ice Refit', costPts: 160, effect: 'CLEAR ICE · BOOTS ON',
    apply(s) { applyBorrowedPartHandlingQuirk(s, 'DEICE_BOOT_PATCH'); } },
];
