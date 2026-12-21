export function recordSortieResult(state) {
  const td = state.lastTouchdown || {}, entry = {
    sortieIndex: state.sortieIndex ?? 0, title: state.sortie?.title ?? 'Fjord Patrol',
    kind: state.sortie?.kind ?? 'PATROL', grade: td.grade ?? 'B',
    vsiFpm: Math.round(td.vsiFpm ?? state.vsiFpm ?? -112),
    centerOffset: Number((td.centerOffset ?? 0.3).toFixed(1)),
    score: state.score ?? 0, fuelLeft: Math.round(state.fuelPct ?? 0), ts: Date.now(),
  };
  const list = loadEntries();
  list.push(entry);
  saveEntries(list);
  return entry;
}
const STORAGE_KEY = 'corsair_warden_logbook_v3', memoryEntries = [];
function loadEntries() {
  try { const raw = window.localStorage.getItem(STORAGE_KEY); if (raw) { const p = JSON.parse(raw); if (Array.isArray(p)) return p; } } catch {}
  return memoryEntries.slice();
}
function saveEntries(list) {
  memoryEntries.length = 0; memoryEntries.push(...list.slice(-48));
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryEntries)); } catch {}
}
export function getCareerSummary() {
  const list = loadEntries(), sRanks = list.filter((e) => e.grade === 'S').length;
  return {
    sortiesFlown: list.length, totalCampaign: 24, kindsCount: 6, airframesCount: 4, sRanks,
    totalScore: list.reduce((sum, e) => sum + (e.score || 0), 0),
    bestVsi: list.length ? Math.min(...list.map((e) => Math.abs(e.vsiFpm || 999))) : 112,
    recent: list.slice(-3),
  };
}
