export function computeCrosswindAndTideStripMargin(state, time = 0) {
  const baseLenM = state?.sortie?.runwayLenM ?? 320;
  const tidePhase = Math.sin((time || 0) * 0.045 + 0.7);
  const tideM = Number((tidePhase * 1.4).toFixed(2));
  const usableRunwayM = Math.max(220, Math.round(baseLenM - 46 + (tidePhase < 0 ? Math.abs(tidePhase) * 14 : -tidePhase * 18)));
  const rwyHdg = (state?.sortie?.ilsRunwayId === 'RWY27' ? 270 : 90) * Math.PI / 180;
  const windRad = ((state?.windDirDeg ?? 272) * Math.PI) / 180;
  const windKt = state?.windKt ?? 12;
  const rel = windRad - rwyHdg;
  const headwindKt = Math.round(Math.cos(rel) * windKt);
  const crosswindKt = Math.round(Math.sin(rel) * windKt);
  const spdKt = Math.max(45, state?.speedKt ?? 92);
  const crabDeg = Number((Math.asin(Math.max(-0.5, Math.min(0.5, crosswindKt / spdKt))) * 180 / Math.PI).toFixed(1));
  const out = { usableRunwayM, tideM, headwindKt, crosswindKt, crabDeg, marginLabel: `TIDE ROLLOUT ${usableRunwayM}M` };
  if (state) state.tideMargin = out;
  return out;
}
