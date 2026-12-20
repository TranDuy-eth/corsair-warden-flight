const STORAGE_KEY = 'corsair_warden_logbook_v2';
const memoryEntries = [];

function loadEntries() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Offline / restricted storage fallback
  }
  return memoryEntries.slice();
}

function saveEntries(list) {
  memoryEntries.length = 0;
  memoryEntries.push(...list.slice(-48));
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryEntries));
  } catch {
    // Ignore storage quota / privacy block
  }
}

export function recordSortieResult(state) {
  const td = state.lastTouchdown || {};
  const entry = {
    sortieIndex: state.sortieIndex ?? 0,
    title: state.sortie?.title ?? 'Fjord Patrol',
    kind: state.sortie?.kind ?? 'PATROL',
    grade: td.grade ?? 'B',
    vsiFpm: Math.round(td.vsiFpm ?? state.vsiFpm ?? -180),
    centerOffset: Number((td.centerOffset ?? 0.5).toFixed(1)),
    score: state.score ?? 0,
    fuelLeft: Math.round(state.fuelPct ?? 0),
    ts: Date.now(),
  };
  const list = loadEntries();
  list.push(entry);
  saveEntries(list);
  return entry;
}

export function getCareerSummary() {
  const list = loadEntries();
  const sRanks = list.filter((e) => e.grade === 'S').length;
  const totalScore = list.reduce((sum, e) => sum + (e.score || 0), 0);
  const bestVsi = list.length ? Math.min(...list.map((e) => Math.abs(e.vsiFpm || 999))) : 114;
  return {
    sortiesFlown: list.length,
    totalCampaign: 24,
    kindsCount: 6,
    airframesCount: 4,
    sRanks,
    totalScore,
    bestVsi,
    recent: list.slice(-3),
  };
}
