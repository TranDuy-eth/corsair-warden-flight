import * as THREE from '../vendor/three.module.min.js';
import { createFlightSimulation, stepFlightSimulation, applyCargoDrop, applyTacticalChoice } from './flight/flight-sim-step.js';
import { updateFlightCamera } from './flight/chase-and-cockpit-camera.js';
import { createSkyAtmosphere } from './world/sky-atmosphere-dome.js';
import { RUNWAYS, getTerrainHeight, getRunwaySurfaceInfo } from './world/fjord-heightfield.js';
import { createFjordTerrain } from './world/fjord-granite-terrain.js';
import { createFjordWater } from './world/fjord-water-surface.js';
import { createCloudAndRainSystem } from './world/layered-cloud-banks.js';
import { createRunwayAndBeacons } from './world/runway-papi-beacons.js';
import { createCoastalProps } from './world/coastal-villages-ships.js';
import { createSkuaAircraft } from './aircraft/skua-airframe-mesh.js';
import { createControlVfx } from './aircraft/control-surfaces-vfx.js';
import { createCargoDropSystem } from './aircraft/cargo-parachute-drop.js';
import { createCockpitFrame } from './aircraft/cockpit-3d-frame.js';
import { createCockpitSixGauges } from './aircraft/cockpit-six-gauges.js';
import { CAMPAIGN_SORTIES } from './missions/campaign-24-sorties.js';
import { initSortie, stepSortieDirector, answerTacticalCall } from './missions/sortie-director.js';
import { applyShowcasePreset } from './missions/showcase-shot-presets.js';
import { applyRefitOrRepair } from './hangar/refit-and-field-repair.js';
import { recordSortieResult } from './hangar/debrief-logbook.js';
import { renderAnalogInstrumentStrip } from './ui/analog-instrument-strip.js';
import { renderPrimaryFlightTapes } from './ui/primary-flight-tapes.js';
import { renderAirframeDamageDiagram } from './ui/airframe-damage-diagram.js';
import { renderTacticalCallCard } from './ui/tactical-call-card.js';
import { renderDebriefAndHangar } from './ui/debrief-hangar-overlay.js';
import { createFlightAudio } from './audio/turboprop-and-radio-audio.js';

const FLAPS = [0, 0.33, 0.67, 1], AF = { skua: 'CW9_SKUA', shearwater: 'CW9B_SHEARWATER', gannet: 'CW11_GANNET', osprey: 'CW12_OSPREY' };
const $ = (id) => document.getElementById(id), txt = (id, v) => { const e = $(id); if (e) e.textContent = v; };
const pick = (o, ks) => Object.fromEntries(ks.map((k) => [k, o[k]]));
const COPY_KS = ['x','y','z','yaw','pitch','roll','speedKt','altitudeM','vsiFpm','throttle','gear','flaps','flapsDeg','fuelPct','windDirDeg','windKt','score','onGround','lastTouchdown','debriefOpen'];

const renderer = new THREE.WebGLRenderer({ canvas: $('flight-canvas'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.25, 35000); scene.add(camera);
const sky = createSkyAtmosphere(scene); createFjordTerrain(scene);
const water = createFjordWater(scene), clouds = createCloudAndRainSystem(scene), beacons = createRunwayAndBeacons(scene), coastal = createCoastalProps(scene);
const aircraft = createSkuaAircraft(scene), controlVfx = createControlVfx(aircraft.group, scene), cargoDrops = createCargoDropSystem(scene);
const cockpitFrame = createCockpitFrame(camera), cockpitGauges = createCockpitSixGauges(cockpitFrame.group), audio = createFlightAudio();
if ($('pitch-ladder')) $('pitch-ladder').innerHTML = [-20,-15,-10,-5,0,5,10,15,20].map((d) => {
  const y = -d * 4.8, da = d < 0 ? ' stroke-dasharray="6 4"' : '';
  return d ? `<line x1="-56" y1="${y}" x2="-18" y2="${y}" stroke="#4ade80" stroke-width="1.3"${da}/><line x1="18" y1="${y}" x2="56" y2="${y}" stroke="#4ade80" stroke-width="1.3"${da}/><text x="-66" y="${y+4}" text-anchor="end" fill="#4ade80" font-size="10">${Math.abs(d)}</text><text x="66" y="${y+4}" fill="#4ade80" font-size="10">${Math.abs(d)}</text>` : '<line x1="-115" y1="0" x2="-24" y2="0" stroke="#4ade80" stroke-width="1.8"/><line x1="24" y1="0" x2="115" y2="0" stroke="#4ade80" stroke-width="1.8"/>';
}).join('');

const keys = new Set(), urlShot = new URLSearchParams(location.search).get('shot');
let isShowcase = false, paused = true, activeIdx = 0, flapsIdx = 1, elapsedSec = 0, simTime = 0, lastHud = 0, frames = 0, mP = 0, mR = 0, drag = false;
let state = createFlightSimulation(), hud = {};

function syncHud() {
  const z = state.zones || {}, ic = state.wingIcePct ?? 0, ci = state.carbIcePct ?? 0;
  Object.assign(hud, pick(state, COPY_KS), {
    aoaDeg: state.aoaDeg, wep: state.wep, rudderInput: state.rudderInput, stallWarn: state.stallWarn,
    massKg: state.totalMassKg ?? hud.massKg, stallKt: state.stallSpeedKts ?? hud.stallKt, score: state.score ?? hud.score ?? 0,
    bingoFuelWarn: !!(state.bingoWarning || hud.bingoFuelWarn), carbIceWarn: !!(ci >= 20 || hud.carbIceWarn), deiceActive: !!state.deIceBootsOn,
    zones: { nose: z.engine?.health ?? 100, portWing: z.leftWing?.health ?? 100, stbdWing: z.rightWing?.health ?? 100, fuselage: z.avionics?.health ?? 100, tail: z.tail?.health ?? 100, gear: z.gear?.health ?? 100 },
    iceZones: { portWing: ic, stbdWing: ic * 0.75, tail: ic * 0.45, carb: ci },
    papiDots: state.ils?.papiLamps ? state.ils.papiLamps.map((c) => (c === 'white' ? 1 : 0)) : [1, 1, 0, 0],
    bingoFuelPct: state.maxFuelKg ? Math.round(((state.bingoFuelKg || 120) / state.maxFuelKg) * 100) : 20,
    trimHint: state.damageTrim?.activeFaults?.length ? state.damageTrim.summary : ic >= 18 ? 'PORT WING ICE · [H] BOOTS' : ci >= 20 ? 'CARB ICE · [B] HEAT' : state.bingoWarning ? 'BINGO FUEL · RTB RWY 09' : 'TRIM NOMINAL',
  });
  Object.assign(state, { activeCall: hud.activeCall, ilsLoc: state.ils?.locDev ?? 0, ilsGs: state.ils?.gsDev ?? 0, ilsActive: !!state.ils?.active });
}
function setView(m) {
  state.viewMode = m === 'cockpit' ? 'cockpit' : 'chase';
  cockpitFrame.setVisible(state.viewMode === 'cockpit'); aircraft.setVisible(state.viewMode !== 'cockpit');
  txt('mission-camera-badge', state.viewMode === 'cockpit' ? '3D COCKPIT' : 'CHASE CAM');
}
const setBriefing = (v) => { paused = !!v; $('briefing-overlay')?.classList.toggle('hidden', !paused); };

function updateHud(force = false) {
  const src = isShowcase ? hud : state, s = src.sortie || CAMPAIGN_SORTIES[activeIdx], nxt = (state.waypoints || []).find((w) => !w.passed), t = Math.floor(elapsedSec);
  txt('mission-tag', s.tag); txt('mission-title', s.title);
  txt('mission-objective', nxt ? `${nxt.label} — ${Math.round(Math.hypot(src.x - nxt.x, src.z - nxt.z))} m` : src.lastTouchdown ? `TOUCHDOWN GRADE ${src.lastTouchdown.grade}` : `RTB ${s.ilsRunwayId || 'RWY09'} · PODS ${state.dropsLeft ?? 0}`);
  txt('mission-timer', `T+ ${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`);
  txt('score-readout', String(src.score ?? 0).padStart(4, '0'));
  txt('rwy-dist-label', `${s.ilsRunwayId || 'RWY 09'}: ${(Math.min(...RUNWAYS.map((r) => Math.hypot(src.x - r.x, src.z - r.z))) / 1000).toFixed(1)} km`);
  const ilsOn = !!(isShowcase ? urlShot === '2' : state.ils?.active), ig = $('ils-crossbars');
  txt('ils-status-label', ilsOn ? 'ILS LOCK' : 'ILS STBY');
  if (ig) {
    ig.setAttribute('visibility', ilsOn ? 'visible' : 'hidden');
    if (ilsOn) {
      const lx = 400 + (isShowcase ? 0 : (state.ils?.locDev || 0) * 65), gy = 260 + (isShowcase ? 0 : (state.ils?.gsDev || 0) * 65);
      $('ils-loc-bar')?.setAttribute('x1', lx); $('ils-loc-bar')?.setAttribute('x2', lx); $('ils-gs-bar')?.setAttribute('y1', gy); $('ils-gs-bar')?.setAttribute('y2', gy);
    }
  }
  if (force || !isShowcase) [renderPrimaryFlightTapes, renderAnalogInstrumentStrip, renderAirframeDamageDiagram, renderTacticalCallCard, renderDebriefAndHangar].forEach((fn) => fn(hud));
}

function loadSortie(idx) {
  activeIdx = ((idx % CAMPAIGN_SORTIES.length) + CAMPAIGN_SORTIES.length) % CAMPAIGN_SORTIES.length;
  const s = CAMPAIGN_SORTIES[activeIdx]; hud = {}; initSortie(hud, activeIdx); cargoDrops.clearDrops();
  state = createFlightSimulation({ airframeId: AF[s.airframe?.id] || 'CW9_SKUA', ...s.spawn, weatherPreset: s.weatherKey, windDirDeg: s.windDirDeg, windKt: s.windKt, viewMode: state.viewMode || 'chase' });
  Object.assign(state, { score: 0, sortieIndex: activeIdx, sortie: s, snapCamera: true, waypoints: (s.gates || []).map((g) => ({ ...g, passed: false })) });
  flapsIdx = FLAPS.reduce((b, v, i) => (Math.abs(v - s.spawn.flaps) < Math.abs(FLAPS[b] - s.spawn.flaps) ? i : b), 0);
  state.flapsTarget = FLAPS[flapsIdx]; sky.applyLights(scene, s.weatherKey); syncHud(); updateHud(true);
  if ($('briefing-mission-list')) $('briefing-mission-list').innerHTML = CAMPAIGN_SORTIES.slice(0, 6).map((m) => `<button type="button" class="mission-card-btn${m.index === activeIdx ? ' active' : ''}" data-sortie="${m.index}"><strong>${m.tag}</strong> — ${m.title}<div style="font-size:10px;color:#94a3b8">${m.shortDesc}</div></button>`).join('');
}

function handleTactical(idx) {
  audio.playRadioSquelch(); const o = answerTacticalCall(hud, idx); if (!o) return;
  Object.assign(state, pick(hud, ['score','fuelPct','radioResolved','lastCallOutcome','activeCall']));
  if (state.maxFuelKg) state.fuelKg = (state.fuelPct / 100) * state.maxFuelKg;
  if (o.mass === 0) applyTacticalChoice(state, String(idx + 1));
  updateHud(true);
}
function handleDrop() {
  if (!applyCargoDrop(state).dropped) return;
  cargoDrops.spawnDrop(state.x, state.y - 1, state.z, { x: state.vx * 0.2, z: state.vz * 0.2 });
  audio.playDropRelease(); state.score = (state.score ?? 0) + 150; syncHud(); updateHud(true);
}
function handleRefit(k) {
  hud.score = state.score ?? hud.score ?? 0; if (!applyRefitOrRepair(hud, k).ok) return; state.score = hud.score;
  if (k === 'F2') { state.deIceBootsOn = true; state.wingIcePct = state.carbIcePct = 0; }
  if (k === 'F3' && state.maxFuelKg) state.fuelKg = Math.min(state.maxFuelKg, state.fuelKg + state.maxFuelKg * 0.28);
  audio.playGateChime(); updateHud(true);
}
function setupShowcase(id) {
  isShowcase = true; setBriefing(false); audio.setMuted(true); cargoDrops.clearDrops(); hud = {}; applyShowcasePreset(hud, id, cargoDrops);
  if (id === '3') cargoDrops.spawnDrop(hud.x + 14, hud.y - 2, hud.z - 22);
  const wKey = id === '4' ? 'clear_harbor' : (hud.sortie?.weatherKey || 'golden_fjord'); sky.applyLights(scene, wKey);
  Object.assign(state, pick(hud, COPY_KS), { weatherPreset: wKey, totalMassKg: hud.massKg, stallSpeedKts: hud.stallKt, ilsLoc: 0, ilsGs: 0, ilsActive: id === '2', waypoints: (hud.sortie?.gates || []).map((g) => ({ ...g, passed: false })) });
  setView(id === '2' ? 'cockpit' : 'chase'); updateHud(true);
}

$('btn-launch')?.addEventListener('click', () => { audio.unlock(); setBriefing(false); });
$('briefing-mission-list')?.addEventListener('click', (e) => { const b = e.target.closest('[data-sortie]'); if (b) { loadSortie(+b.dataset.sortie); audio.unlock(); setBriefing(false); } });
$('tactical-call-card')?.addEventListener('click', (e) => { const b = e.target.closest('[data-call-key]'); if (b) handleTactical(+b.dataset.callKey - 1); });
$('debrief-hangar-overlay')?.addEventListener('click', (e) => { const b = e.target.closest('[data-refit-id]'); if (b) handleRefit(b.dataset.refitId); });
$('flight-canvas')?.addEventListener('mousedown', () => { drag = true; audio.unlock(); });
addEventListener('mouseup', () => { drag = false; mP = mR = 0; });
addEventListener('mousemove', (e) => { if (drag && !paused) { mR = Math.max(-1, Math.min(1, (e.clientX / innerWidth - 0.5) * 2.2)); mP = Math.max(-1, Math.min(1, (e.clientY / innerHeight - 0.5) * 2.2)); } });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
addEventListener('keydown', (e) => {
  const c = e.code; if (c === 'Tab' || c === 'Space' || c.startsWith('Arrow') || /^F[1-3]$/.test(c)) e.preventDefault(); audio.unlock();
  if (!e.repeat) {
    if (c === 'KeyP') setBriefing(!paused); else if (c === 'KeyC') setView(state.viewMode === 'chase' ? 'cockpit' : 'chase');
    else if (c === 'KeyG') state.gearTarget = state.gearTarget > 0.5 ? 0 : 1;
    else if (c === 'KeyF') { flapsIdx = (flapsIdx + 1) % FLAPS.length; state.flapsTarget = FLAPS[flapsIdx]; }
    else if (c === 'Space' && !paused && !isShowcase) handleDrop();
    else if (c === 'KeyH') { state.deIceBootsOn = !state.deIceBootsOn; hud.deiceActive = state.deIceBootsOn; }
    else if (c === 'KeyB') state.carbHeatOn = !state.carbHeatOn;
    else if (/^Digit[1-3]$/.test(c)) handleTactical(+c.slice(-1) - 1); else if (/^F[1-3]$/.test(c)) handleRefit(c);
    else if (c === 'KeyN') { loadSortie(activeIdx + 1); setBriefing(false); } else if (c === 'KeyR') loadSortie(activeIdx);
  }
  keys.add(c);
});
addEventListener('keyup', (e) => keys.delete(e.code));

if (urlShot && ['1','2','3','4'].includes(urlShot)) setupShowcase(urlShot); else { loadSortie(0); setView('chase'); setBriefing(true); }
window.__FLIGHT_READY = false; window.__FLIGHT_DEBUG = { getState: () => state, getHudState: () => hud };
const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _f = new THREE.Vector3(), _r = new THREE.Vector3(); let lastTs = performance.now();

function animate(now) {
  requestAnimationFrame(animate); const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000)); lastTs = now; simTime += dt;
  if (!paused && !isShowcase) {
    elapsedSec += dt;
    const res = stepFlightSimulation(state, {
      pitchInput: (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) + mP * 0.65,
      rollInput: (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + mR * 0.65,
      yawInput: (keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0),
      throttleDelta: (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 0.55 : 0) - (keys.has('ControlLeft') || keys.has('ControlRight') ? 0.55 : 0),
      wep: keys.has('Tab'), gearTarget: state.gearTarget, flapsTarget: FLAPS[flapsIdx], runways: RUNWAYS,
    }, getTerrainHeight, getRunwaySurfaceInfo, dt);
    if (res.touchdownGrade) { state.lastTouchdown = { ...res.touchdownGrade, runwayId: state.ils?.runwayId || 'RWY 27' }; state.debriefOpen = true; state.score = (state.score ?? 0) + (res.touchdownGrade.score || 0); audio.playTouchdown(res.touchdownGrade.grade); recordSortieResult(state); }
    for (const w of state.waypoints || []) if (!w.passed && Math.hypot(state.x - w.x, state.y - w.y, state.z - w.z) <= (w.radius || 46)) { w.passed = true; state.score = (state.score ?? 0) + 250; audio.playGateChime(); }
    stepSortieDirector(hud, dt); syncHud();
  }
  const pal = sky.update(state.weatherPreset, simTime, state);
  water.update(simTime, sky.sunDir, pal); clouds.update(dt, state, pal); beacons.update(simTime, state); coastal.update(simTime);
  aircraft.update(state, dt); controlVfx.update(state); cargoDrops.update(dt);
  if (isShowcase && urlShot === '1') {
    _e.set(state.pitch, -state.yaw, -state.roll, 'YXZ'); _f.set(0, 0, -1).applyEuler(_e).normalize(); _r.set(1, 0, 0).applyEuler(_e).normalize();
    camera.position.set(state.x, state.y, state.z).addScaledVector(_f, -21).addScaledVector(_r, -10.5);
    camera.position.y = Math.max(camera.position.y + 3.6, getTerrainHeight(camera.position.x, camera.position.z) + 12);
    camera.lookAt(state.x + _f.x * 22, state.y + _f.y * 22, state.z + _f.z * 22);
  } else if (isShowcase && urlShot === '2') { updateFlightCamera(camera, state, getTerrainHeight, 0); camera.lookAt(1580, 7.5, -1600); }
  else updateFlightCamera(camera, state, getTerrainHeight, isShowcase ? 0 : dt);
  if (state.viewMode === 'cockpit') cockpitGauges.update(state);
  audio.updateEngine(state.throttle, state.wep, state.stallWarn, paused || isShowcase, simTime);
  if (now - lastHud >= 65) { lastHud = now; updateHud(false); }
  renderer.render(scene, camera);
  if (++frames >= 3 && !window.__FLIGHT_READY) window.__FLIGHT_READY = true;
}
requestAnimationFrame(animate);
