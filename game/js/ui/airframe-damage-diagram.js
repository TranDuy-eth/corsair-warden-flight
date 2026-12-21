export function renderAirframeDamageDiagram(state) {
  const el = document.getElementById('airframe-diagram-box');
  if (!el) return;
  const z = state.zones || { nose: 100, portWing: 100, stbdWing: 100, fuselage: 100, tail: 100, gear: 100 };
  const ice = state.iceZones || { portWing: 0, stbdWing: 0, tail: 0, carb: 0 };
  const mass = Math.round(state.massKg ?? 4650), vs = Math.round(state.stallKt ?? 58);
  const fuel = Math.round(state.fuelPct ?? 84), bingo = Math.round(state.bingoFuelPct ?? 20);
  const hint = state.trimHint || (ice.portWing >= 15 ? `PORT WING ICE ${Math.round(ice.portWing)}% · HOLD 2.5° R` : 'TRIM NOMINAL');
  const fuelAlert = fuel <= bingo, iceAlert = ice.portWing >= 15 || ice.stbdWing >= 15;
  el.innerHTML = `
    <div class="af-head"><span>${state.airframeName || 'CW-9 SKUA'}</span><span class="af-tag">${iceAlert ? 'ICE ALERT' : fuelAlert ? 'BINGO' : '6-ZONE OK'}</span></div>
    <div class="af-body">
      <svg class="af-svg" viewBox="0 0 180 116">
        <path d="M83 8h14l3 24H80z" fill="${zc(z.nose)}" stroke="#0f172a" stroke-width="1.5"/>
        <path d="M82 32h16l-1 42H83z" fill="${zc(z.fuselage)}" stroke="#0f172a" stroke-width="1.5"/>
        <path d="M10 42l72-7v19l-68 4z" fill="${zc(z.portWing, ice.portWing)}" stroke="#0f172a" stroke-width="1.5"/>
        <path d="M98 35l72 7-4 16-68-4z" fill="${zc(z.stbdWing, ice.stbdWing)}" stroke="#0f172a" stroke-width="1.5"/>
        <path d="M55 48h7v50h-7zm63 0h7v50h-7z" fill="${zc(z.tail, ice.tail)}" stroke="#0f172a" stroke-width="1.2"/>
        <path d="M48 92h84v11H48z" fill="${zc(z.tail, ice.tail)}" stroke="#0f172a" stroke-width="1.5"/>
        <circle cx="90" cy="24" r="4" fill="${zc(z.gear)}" stroke="#0f172a"/><circle cx="72" cy="58" r="4" fill="${zc(z.gear)}" stroke="#0f172a"/><circle cx="108" cy="58" r="4" fill="${zc(z.gear)}" stroke="#0f172a"/>
        <text x="44" y="50" text-anchor="middle" fill="#07111a" font-size="8" font-weight="800">L ${Math.round(z.portWing)}%</text>
        <text x="136" y="50" text-anchor="middle" fill="#07111a" font-size="8" font-weight="800">R ${Math.round(z.stbdWing)}%</text>
      </svg>
      <div class="af-stats">
        <div class="af-stat"><span>MASS</span><b>${mass} kg</b></div>
        <div class="af-stat"><span>Vs</span><b>${vs} kt</b></div>
        <div class="af-stat ${fuelAlert ? 'bad' : ''}"><span>FUEL/BINGO</span><b>${fuel}% / ${bingo}%</b></div>
        <div class="af-stat ${iceAlert ? 'ice' : ''}"><span>ICE L/R</span><b>${Math.round(ice.portWing)}% / ${Math.round(ice.stbdWing)}%</b></div>
      </div>
    </div>
    <div class="af-trim ${iceAlert ? 'ice' : fuelAlert ? 'bad' : ''}">${hint}</div>`;
}
const zc = (hp = 100, ice = 0) => (ice >= 22 ? '#38bdf8' : hp >= 88 ? '#4ade80' : hp >= 65 ? '#fbbf24' : '#f87171');
