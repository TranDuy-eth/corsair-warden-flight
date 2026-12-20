export function createFlightAudio() {
  let ctx = null, pO = null, sO = null, flt = null, gn = null, muted = false, lastB = 0;
  function init() {
    if (muted || ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ctx = new AC(); flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 240;
      gn = ctx.createGain(); gn.gain.value = 0.0001;
      pO = ctx.createOscillator(); pO.type = 'sawtooth'; pO.frequency.value = 62;
      sO = ctx.createOscillator(); sO.type = 'triangle'; sO.frequency.value = 31;
      pO.connect(flt); sO.connect(flt); flt.connect(gn); gn.connect(ctx.destination);
      pO.start(); sO.start();
    } catch { ctx = null; }
  }
  function tone(f, d, type = 'sine', v = 0.07) {
    if (!ctx || muted || ctx.state !== 'running') return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + d + 0.02);
  }
  return {
    unlock() { init(); if (ctx?.state === 'suspended') ctx.resume().catch(() => {}); },
    setMuted(v) { muted = Boolean(v); if (gn && ctx) gn.gain.setTargetAtTime(muted ? 0.0001 : 0.035, ctx.currentTime, 0.08); },
    updateEngine(thr = 0.6, wep = false, stall = false, paused = false, sec = 0) {
      if (!ctx || muted || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      if (paused) { gn.gain.setTargetAtTime(0.0001, t, 0.08); return; }
      const p = Math.max(0.1, thr + (wep ? 0.25 : 0));
      pO.frequency.setTargetAtTime(52 + p * 74, t, 0.06); sO.frequency.setTargetAtTime(26 + p * 37, t, 0.06);
      flt.frequency.setTargetAtTime(180 + p * 420, t, 0.08); gn.gain.setTargetAtTime(0.025 + p * 0.032, t, 0.08);
      if (stall && sec - lastB > 0.45) { lastB = sec; tone(780, 0.12, 'square', 0.05); }
    },
    playRadioSquelch() { tone(1320, 0.05, 'square', 0.04); setTimeout(() => tone(940, 0.06, 'triangle', 0.04), 45); },
    playGateChime() { tone(587, 0.14, 'triangle', 0.08); setTimeout(() => tone(880, 0.2, 'triangle', 0.07), 75); },
    playDropRelease() { tone(150, 0.2, 'sawtooth', 0.07); },
    playTouchdown(g) { tone(g === 'S' ? 660 : g === 'A' ? 520 : 340, 0.26, 'triangle', 0.08); },
  };
}
