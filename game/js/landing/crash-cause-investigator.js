// Crash & water-ditching cause investigator reporting exact sink, bank, and speed telemetry.

import { MS_TO_FPM, MS_TO_KT, RAD_TO_DEG, round1 } from '../flight/aerodynamics-lift-drag.js';

export function investigateCrashOrDitchCause(s, groundY = 0) {
  const sinkFpm = Math.round(Math.max(0, -(s.vy ?? -4) * MS_TO_FPM));
  const bankDeg = round1(Math.abs((s.roll || 0) * RAD_TO_DEG));
  const speedKt = Math.round(Math.hypot(s.vx || 0, s.vy || 0, s.vz || 0) * MS_TO_KT);
  const stallKts = Math.round(s.stallSpeedKts || 63), aoaDeg = round1(s.aoaDeg || 0);

  let cause = 'TERRAIN CFIT', faultyZone = 'tail', advice = 'CLIMB CLEAR OF FJORD GRANITE WALLS';
  if (groundY <= 0.35) {
    cause = 'WATER DITCHING'; faultyZone = 'gear'; advice = 'HOLD ALTITUDE OVER FJORD OR DIVERT TO HARBOR';
  } else if (bankDeg >= 24) {
    cause = 'WINGTIP GROUND STRIKE'; faultyZone = (s.roll || 0) >= 0 ? 'rightWing' : 'leftWing'; advice = 'LEVEL WINGS BEFORE FLARE';
  } else if (s.stallWarn || speedKt <= stallKts + 2 || aoaDeg >= 15.2) {
    cause = 'STALL ON FINAL'; faultyZone = 'leftWing'; advice = `CARRY ${Math.round(stallKts * 1.25)} KT ON FINAL`;
  } else if (sinkFpm >= 900) {
    cause = 'EXCESSIVE SINK RATE'; faultyZone = 'gear'; advice = 'FLARE & CUSHION SINK BELOW 500 FPM';
  }

  return (s.lastCrashReport = {
    cause, faultyZone, sinkFpm, bankDeg, speedKt, stallKts, aoaDeg, groundY: round1(groundY),
    telemetry: `${speedKt} KT • -${sinkFpm} FPM • BANK ${bankDeg}° • AOA ${aoaDeg}°`,
    advice, summary: `${cause} (${speedKt} KT, -${sinkFpm} FPM, ${bankDeg}° BANK)`,
  });
}
