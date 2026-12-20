import * as THREE from '../vendor/three.module.min.js';
import { RUNWAYS, getTerrainElevation, getRunwaySurfaceInfo, buildFjordWorld } from './terrain-ocean.js';
import { WEATHER_PRESETS, createAtmosphereAndClouds } from './atmosphere-clouds.js';
import { createAircraftState, stepAerodynamics } from './flight-physics.js';
import { buildTwinBoomSkuaAircraft, buildFramed3DCockpit } from './aircraft-cockpit.js';
import { MISSION_SORTIES, createMissionAndHudController } from './missions-hud.js';

const canvas = document.getElementById('flight-canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.25, 35000);
scene.add(camera);

// Build World, Atmosphere, Aircraft, Cockpit, and Missions/HUD
const world = buildFjordWorld(scene);
const atmosphere = createAtmosphereAndClouds(scene, renderer);
const aircraft = buildTwinBoomSkuaAircraft();
scene.add(aircraft.rootGroup);
const cockpit = buildFramed3DCockpit(camera);

const missionsHud = createMissionAndHudController(scene, {
  runways: RUNWAYS,
  getTerrainElevation,
  getRunwaySurfaceInfo,
});

const state = createAircraftState();
let viewMode = 'chase';
let paused = true;
let activeMissionIdx = 0;
let flapsStepIdx = 1;
const FLAPS_STEPS = [0, 0.33, 0.67, 1.0];

// Input tracking
const keys = new Set();

function applyMissionSpawn(idx) {
  activeMissionIdx = idx;
  const sortie = missionsHud.setMission(idx);
  const sp = sortie.spawn;

  state.x = sp.x;
  state.y = sp.y;
  state.z = sp.z;
  state.yaw = sp.yaw;
  state.pitch = sp.pitch;
  state.roll = sp.roll;
  state.vx = Math.sin(sp.yaw) * Math.cos(sp.pitch) * sp.speedMs;
  state.vy = Math.sin(sp.pitch) * sp.speedMs;
  state.vz = -Math.cos(sp.yaw) * Math.cos(sp.pitch) * sp.speedMs;
  state.throttle = sp.throttle;
  state.gear = sp.gear;
  state.gearTarget = sp.gear;
  state.flaps = sp.flaps;
  state.flapsDeg = Math.round(sp.flaps * 30);
  state.wep = false;
  state.onGround = false;
  state.hullPct = 100;
  state.fuelPct = 88;
  state.dropsLeft = 3;
  state.windDirDeg = sortie.windDirDeg;
  state.windKt = sortie.windKt;

  const presetKey = WEATHER_PRESETS[sortie.weatherKey] ? sortie.weatherKey : 'golden_fjord';
  atmosphere.setWeatherPreset(presetKey);
  return sortie;
}

function setCameraMode(mode) {
  viewMode = mode === 'cockpit' ? 'cockpit' : 'chase';
  cockpit.setCockpitVisible(viewMode === 'cockpit');
  aircraft.setExteriorVisible(viewMode !== 'cockpit');
}

// Briefing UI wiring
missionsHud.renderBriefingList((idx) => {
  applyMissionSpawn(idx);
  paused = false;
  missionsHud.toggleBriefing(false);
  missionsHud.audio.unlock();
});

const btnLaunch = document.getElementById('btn-launch');
if (btnLaunch) {
  btnLaunch.addEventListener('click', () => {
    paused = false;
    missionsHud.toggleBriefing(false);
    missionsHud.audio.unlock();
  });
}

// Keyboard Controls
window.addEventListener('keydown', (e) => {
  const code = e.code;
  if (code === 'Tab' || code === 'Space' || code.startsWith('Arrow')) {
    e.preventDefault();
  }
  missionsHud.audio.unlock();

  if (!e.repeat) {
    if (code === 'KeyC') {
      setCameraMode(viewMode === 'chase' ? 'cockpit' : 'chase');
    } else if (code === 'KeyG') {
      state.gearTarget = state.gearTarget > 0.5 ? 0 : 1;
    } else if (code === 'KeyF') {
      flapsStepIdx = (flapsStepIdx + 1) % FLAPS_STEPS.length;
    } else if (code === 'Space' && !paused) {
      if (missionsHud.triggerRescueDrop(state)) {
        aircraft.spawnRescueDrop(scene, state);
      }
    } else if (code === 'KeyP') {
      paused = missionsHud.toggleBriefing();
    } else if (code === 'KeyR') {
      applyMissionSpawn(activeMissionIdx);
    } else if (code === 'Digit1') {
      applyMissionSpawn(0);
    } else if (code === 'Digit2') {
      applyMissionSpawn(1);
    } else if (code === 'Digit3') {
      applyMissionSpawn(2);
    }
  }
  keys.add(code);
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Deterministic Showcase Hooks (?shot=1..4)
const urlParams = new URLSearchParams(window.location.search);
const shotParam = urlParams.get('shot');
let isShowcaseMode = false;

function configureShowcaseShot(shotId) {
  isShowcaseMode = true;
  paused = false;
  missionsHud.toggleBriefing(false);
  missionsHud.audio.setMuted(true);

  try {
    if (shotId === '1') {
      // Shot 1: Fjord Slalom Cover — dynamic -22 deg bank over open sapphire fjord water looking NNW
      applyMissionSpawn(0);
      setCameraMode('chase');
      state.x = 240;
      state.y = 120;
      state.z = 320;
      state.yaw = -0.35;
      state.pitch = 0.03;
      state.roll = -0.38;
      state.vx = Math.sin(state.yaw) * 86;
      state.vy = 2.6;
      state.vz = -Math.cos(state.yaw) * 86;
      state.speedKt = 168;
      state.throttle = 0.84;
    } else if (shotId === '2') {
      // Shot 2: Dusk 3D Cockpit ILS Approach aiming right down glideslope at RWY 09 (x=1410, y=7.5, z=-1600)
      applyMissionSpawn(1);
      setCameraMode('cockpit');
      state.x = 1190;
      state.y = 64;
      state.z = -1600;
      state.yaw = Math.PI / 2;
      state.pitch = -0.06;
      state.roll = 0.0;
      state.vx = 64;
      state.vy = -4.2;
      state.vz = 0;
      state.speedKt = 124;
      state.altitudeM = 64;
      state.vsiFpm = -640;
      state.throttle = 0.54;
      state.gear = 1;
      state.gearTarget = 1;
      state.flaps = 0.67;
      state.flapsDeg = 20;
      missionsHud.setHudTelemetryOverride({
        forceIls: true,
        ilsLocDev: 0.0,
        ilsGsDev: 0.0,
        speedKt: 124,
        altitudeM: 64,
        vsiFpm: -640,
        gear: 1,
        flaps: 0.67,
        flapsDeg: 20,
      });
      cockpit.updateCockpitInstruments(state, missionsHud.computeIlsGuidance(state), 0);
    } else if (shotId === '3') {
      // Shot 3: Storm Ridge Rescue Drop with twin pods + flare smoke
      applyMissionSpawn(2);
      setCameraMode('chase');
      state.x = -195;
      state.y = 245;
      state.z = 265;
      state.yaw = 0.12;
      state.pitch = 0.03;
      state.roll = -0.14;
      state.vx = 10;
      state.vy = 1.5;
      state.vz = -74;
      state.speedKt = 145;
      state.throttle = 0.78;
      aircraft.spawnRescueDrop(scene, state);
      missionsHud.setHudTelemetryOverride({
        spawnPods: { x: state.x, y: state.y - 6, z: state.z - 12 },
        dispatch: {
          speaker: 'LT. MIKKEL LINDQVIST // RESCUE LEAD',
          line: 'Twin rescue pods away over Alpha Ridge! Parachutes deployed cleanly in 18 kt crosswind.',
          portrait: 'assets/rescuer.jpg',
        },
        score: 950,
      });
    } else if (shotId === '4') {
      // Shot 4: Harbor RWY 27 Touchdown Flare with tire smoke & GRADE S banner
      applyMissionSpawn(1);
      atmosphere.setWeatherPreset('clear_harbor');
      setCameraMode('chase');
      state.x = 1960;
      state.y = 9.55;
      state.z = -1600;
      state.yaw = -Math.PI / 2;
      state.pitch = 0.08;
      state.roll = 0;
      state.vx = -48;
      state.vy = -0.5;
      state.vz = 0;
      state.speedKt = 92;
      state.throttle = 0.18;
      state.gear = 1;
      state.gearTarget = 1;
      state.flaps = 1.0;
      state.flapsDeg = 30;
      state.onGround = true;
      aircraft.triggerTouchdownSmoke(scene, state);
      missionsHud.setHudTelemetryOverride({
        speedKt: 92,
        altitudeM: 10,
        vsiFpm: -110,
        gear: 1,
        flaps: 1.0,
        flapsDeg: 30,
        score: 1450,
        touchdownBanner: {
          grade: 'S',
          gradeLabel: 'GRADE S',
          title: 'PRECISION HARBOR TOUCHDOWN',
          metrics: 'RWY 27 • VSI -110 FPM • ALIGN 0.3° • FLARE OPTIMAL',
        },
        dispatch: {
          speaker: 'CDR. ASTRID SOLBERG // HARBOR TOWER',
          line: 'Grease landing on RWY 27! Textbook flare and centerline discipline, Skua-01.',
          portrait: 'assets/commander.jpg',
        },
      });
    }
  } catch (err) {
    console.error('configureShowcaseShot failed:', err);
  }
}

if (shotParam && ['1', '2', '3', '4'].includes(shotParam)) {
  configureShowcaseShot(shotParam);
} else {
  applyMissionSpawn(0);
  setCameraMode('chase');
  paused = true;
  missionsHud.toggleBriefing(true);
}

// Camera smoothing vectors
const camTargetPos = new THREE.Vector3();
const camLookAtPos = new THREE.Vector3();
const _basisEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _fwd = new THREE.Vector3();
const _up = new THREE.Vector3();
const _right = new THREE.Vector3();

function updateCamera(dt) {
  _basisEuler.set(state.pitch, -state.yaw, -state.roll, 'YXZ');
  _fwd.set(0, 0, -1).applyEuler(_basisEuler).normalize();
  _up.set(0, 1, 0).applyEuler(_basisEuler).normalize();
  _right.set(1, 0, 0).applyEuler(_basisEuler).normalize();

  if (viewMode === 'cockpit') {
    const eyePos = new THREE.Vector3(state.x, state.y, state.z)
      .addScaledVector(_fwd, 1.35)
      .addScaledVector(_up, 0.85);
    camera.position.copy(eyePos);
    const minCamY = Math.max(0, getTerrainElevation(camera.position.x, camera.position.z)) + 1.8;
    camera.position.y = Math.max(camera.position.y, minCamY);
    if (isShowcaseMode && shotParam === '2') {
      camera.lookAt(1580, 7.5, -1600);
    } else {
      camera.quaternion.setFromEuler(_basisEuler);
    }
  } else if (isShowcaseMode && shotParam === '1') {
    // Dynamic 3/4 low-left chase framing over open sapphire fjord water
    camTargetPos.set(state.x, state.y, state.z)
      .addScaledVector(_fwd, -21)
      .addScaledVector(_right, -10.5)
      .add(new THREE.Vector3(0, 3.6, 0));
    camera.position.copy(camTargetPos);
    const minCamY = Math.max(0, getTerrainElevation(camera.position.x, camera.position.z)) + 12.0;
    camera.position.y = Math.max(camera.position.y, minCamY);
    camLookAtPos.set(state.x, state.y, state.z).addScaledVector(_fwd, 22);
    camera.lookAt(camLookAtPos);
  } else {
    const distBack = isShowcaseMode && shotParam === '4' ? 21 : 24;
    const heightUp = isShowcaseMode && shotParam === '4' ? 5.2 : 6.4;
    camTargetPos.set(state.x, state.y, state.z)
      .addScaledVector(_fwd, -distBack)
      .add(new THREE.Vector3(0, heightUp, 0));

    if (isShowcaseMode) {
      camera.position.copy(camTargetPos);
    } else {
      camera.position.lerp(camTargetPos, Math.min(1, dt * 7.5));
    }

    const minCamY = Math.max(0, getTerrainElevation(camera.position.x, camera.position.z)) + (state.onGround ? 3.2 : 12.0);
    camera.position.y = Math.max(camera.position.y, minCamY);

    camLookAtPos.set(state.x, state.y, state.z).addScaledVector(_fwd, 18);
    camera.lookAt(camLookAtPos);
  }
}

let lastTime = performance.now();
let elapsedSec = 0;
let frameCount = 0;
window.__FLIGHT_READY = false;

function animate(now) {
  requestAnimationFrame(animate);
  const rawDt = (now - lastTime) / 1000;
  lastTime = now;
  const dt = Math.min(0.05, Math.max(0.001, rawDt));

  if (!paused && !isShowcaseMode) {
    elapsedSec += dt;

    const pitchInput =
      (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) -
      (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
    const rollInput =
      (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
      (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    const yawInput =
      (keys.has('KeyE') ? 1 : 0) -
      (keys.has('KeyQ') ? 1 : 0);
    const throttleDelta =
      (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 0.45 : 0) -
      (keys.has('ControlLeft') || keys.has('ControlRight') ? 0.45 : 0);

    const { touchdownGrade } = stepAerodynamics(
      state,
      {
        pitchInput,
        rollInput,
        yawInput,
        throttleDelta,
        wep: keys.has('Tab'),
        gearTarget: state.gearTarget,
        flapsTarget: FLAPS_STEPS[flapsStepIdx],
      },
      dt,
      getTerrainElevation,
      getRunwaySurfaceInfo
    );

    if (touchdownGrade) {
      aircraft.triggerTouchdownSmoke(scene, state);
      missionsHud.addScore(touchdownGrade.score);
      missionsHud.audio.playTouchdown(touchdownGrade.grade);
      missionsHud.showTouchdownBanner({
        grade: touchdownGrade.grade,
        gradeLabel: `GRADE ${touchdownGrade.grade}`,
        title: 'RUNWAY TOUCHDOWN CONFIRMED',
        metrics: `VSI ${touchdownGrade.vsiFpm} FPM • FUEL +${touchdownGrade.bonusFuelPct}% • SCORE +${touchdownGrade.score}`,
      });
    }
  } else if (isShowcaseMode) {
    elapsedSec += dt;
  }

  // Update Visuals, World, Atmosphere, Cockpit, HUD
  const playerPos = new THREE.Vector3(state.x, state.y, state.z);
  world.updateWorld(elapsedSec, playerPos);
  atmosphere.updateAtmosphere(dt, elapsedSec, playerPos, state);
  aircraft.updateAircraftVisuals(state, dt, elapsedSec);
  aircraft.updateEffects(dt);
  updateCamera(dt);
  const hudResult = missionsHud.updateMissionsAndHud(state, paused ? 0 : dt, elapsedSec, viewMode);
  if (viewMode === 'cockpit') {
    cockpit.updateCockpitInstruments(state, hudResult?.ils, dt);
  }
  missionsHud.audio.updateEngine(state.throttle, state.wep, state.stallWarn, paused || isShowcaseMode, elapsedSec);

  renderer.render(scene, camera);

  frameCount += 1;
  if (frameCount >= 3 && !window.__FLIGHT_READY) {
    window.__FLIGHT_READY = true;
  }
}

requestAnimationFrame(animate);
