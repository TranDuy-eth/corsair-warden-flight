// Rolling 24-sample glidepath & localizer ribbon for final-approach SVG sparkline.
import { round2 } from '../flight/aerodynamics-lift-drag.js';
export function recordApproachTrajectoryRibbon(state, dt = 1 / 60) {
  const s = state;
  if (!Array.isArray(s.approachRibbon) || !s.approachRibbon.length) {
    s.approachRibbon = seedRibbon(s);
    s._ribT = 0;
  }
  if (dt <= 0 || (s.onGround && (s.speedKt || 0) < 42)) return s.approachRibbon;
  s._ribT = (s._ribT || 0) + dt;
  if (s._ribT >= 0.4) {
    s._ribT = 0;
    s.approachRibbon.push({
      altFt: Math.round(Math.max(0, s.y || 0) * 3.28084),
      gsDev: round2(s.ils?.gsDev ?? 0),
      locDev: round2(s.ils?.locDev ?? 0),
      speedKt: Math.round(s.speedKt || 110),
    });
    if (s.approachRibbon.length > 24) s.approachRibbon.shift();
  }
  return s.approachRibbon;
}

function seedRibbon(s) {
  const endFt = Math.max(28, Math.round((s.y ?? 10) * 3.28084)), endKt = Math.round(s.speedKt || 94);
  return Array.from({ length: 24 }, (_, i) => {
    const r = (23 - i) / 23;
    return {
      altFt: Math.round(endFt + r * 360), gsDev: round2(Math.sin(r * 4.2) * 0.22 * r),
      locDev: round2(Math.cos(r * 3.6) * -0.18 * r), speedKt: Math.round(endKt + r * 28),
    };
  });
}
