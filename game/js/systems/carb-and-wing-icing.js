// Storm & high-altitude structural/venturi icing plus De-Ice Boot (H) and Carb Heat (B).

import { clamp } from '../flight/aerodynamics-lift-drag.js';

const MOISTURE = { clear_harbor: 0.12, golden_fjord: 0.28, dusk_ils: 0.58, storm_rescue: 1.0 };

export function stepIceAccretionAndDeIce(state, dt = 1 / 60) {
  const altM = Math.max(0, state.y || 0);
  const moisture = MOISTURE[state.weatherPreset] ?? 0.35;
  const oatC = 7.5 - altM * 0.0065 - (state.weatherPreset === 'storm_rescue' ? 6.5 : 0);

  const inRimeBand = oatC <= 1.5 && oatC >= -18;
  const wingBuild = inRimeBand && !state.onGround
    ? moisture * (0.65 + clamp((altM - 160) / 420, 0, 0.95)) * 1.45
    : -0.35;

  const venturiChill = (1.15 - clamp(state.throttle ?? 0.7, 0.15, 1)) * 1.35;
  const carbBuild = oatC <= 11 && moisture >= 0.25 && !state.onGround
    ? moisture * venturiChill * 1.55
    : -0.25;

  const bootClear = state.deIceBootsOn ? 9.5 : 0;
  const carbClear = state.carbHeatOn ? 11.0 : 0;

  state.wingIcePct = Number(clamp((state.wingIcePct || 0) + (wingBuild - bootClear) * dt, 0, 100).toFixed(1));
  state.carbIcePct = Number(clamp((state.carbIcePct || 0) + (carbBuild - carbClear) * dt, 0, 100).toFixed(1));
  state.oatC = Number(oatC.toFixed(1));
  state.icingCaution = state.wingIcePct >= 18 || state.carbIcePct >= 20;

  return {
    oatC: state.oatC,
    wingIcePct: state.wingIcePct,
    carbIcePct: state.carbIcePct,
    deIceBootsOn: Boolean(state.deIceBootsOn),
    carbHeatOn: Boolean(state.carbHeatOn),
    icingCaution: state.icingCaution,
  };
}
