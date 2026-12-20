import * as THREE from '../vendor/three.module.min.js';

const RAD_TO_DEG = 180 / Math.PI;
const DEG_TO_RAD = Math.PI / 180;
const DIAL_CIRCUMFERENCE = 2 * Math.PI * 25; // r=25 -> ~157.08

export const MISSION_SORTIES = [
  {
    id: 'fjord-slalom',
    index: 0,
    tag: 'SORTIE 01 // PATROL',
    title: 'Fjord Beacon Slalom',
    shortDesc: 'Thread 6 coastal patrol beacon rings through the Skagerrak granite narrows at high speed.',
    weatherKey: 'golden_fjord',
    windDirDeg: 265,
    windKt: 11,
    portrait: 'assets/commander.jpg',
    speaker: 'CDR. ASTRID SOLBERG // FJORD OPS',
    briefingLine: 'Skua-01 cleared for coastal beacon slalom. Keep wings level through the granite narrows.',
    spawn: { x: 0, y: 175, z: 1450, yaw: 0, pitch: 0.02, roll: 0, speedMs: 84, throttle: 0.78, gear: 0, flaps: 0 },
    gates: [
      { x: 160, y: 125, z: 140, radius: 46, label: 'GATE 01 — SOUND ENTRY' },
      { x: 60, y: 122, z: -260, radius: 46, label: 'GATE 02 — WEST NARROWS' },
      { x: -120, y: 145, z: -720, radius: 46, label: 'GATE 03 — GRANITE BEND' },
      { x: 40, y: 175, z: -1180, radius: 46, label: 'GATE 04 — GLACIER REACH' },
      { x: -140, y: 190, z: -1620, radius: 48, label: 'GATE 05 — NORTH HEADLAND' },
      { x: 0, y: 160, z: -2060, radius: 52, label: 'GATE 06 — PATROL EXIT' },
    ],
    dropZones: [],
    ilsRunwayId: 'RWY09',
  },
  {
    id: 'harbor-ils',
    index: 1,
    tag: 'SORTIE 02 // INSTRUMENT',
    title: 'Harbor Island Dusk ILS',
    shortDesc: 'Intercept the dusk ILS glideslope and execute a precision flare touchdown on Harbor RWY 09.',
    weatherKey: 'dusk_ils',
    windDirDeg: 280,
    windKt: 14,
    portrait: 'assets/commander.jpg',
    speaker: 'CDR. ASTRID SOLBERG // HARBOR TOWER',
    briefingLine: 'Dusk squall over Harbor Island. Capture localizer & 3° glideslope for RWY 09 landing.',
    spawn: { x: 450, y: 120, z: -1600, yaw: Math.PI / 2, pitch: -0.04, roll: 0, speedMs: 68, throttle: 0.56, gear: 1, flaps: 0.67 },
    gates: [
      { x: 900, y: 74, z: -1600, radius: 52, label: 'OUTER MARKER 09' },
      { x: 1260, y: 36, z: -1600, radius: 48, label: 'MIDDLE MARKER 09' },
    ],
    dropZones: [],
    ilsRunwayId: 'RWY09',
  },
  {
    id: 'alpine-rescue',
    index: 2,
    tag: 'SORTIE 03 // RESCUE',
    title: 'Alpine Ridge Rescue Drop',
    shortDesc: 'Brave storm crosswinds to deploy twin parachute rescue pods onto the Alpine Ridge flare zones.',
    weatherKey: 'alpine_storm',
    windDirDeg: 305,
    windKt: 18,
    portrait: 'assets/rescuer.jpg',
    speaker: 'LT. MIKKEL LINDQVIST // RESCUE LEAD',
    briefingLine: 'Storm front over Alpine Ridge! Press [SPACE] over each orange flare pillar to drop rescue pods.',
    spawn: { x: -420, y: 310, z: 820, yaw: 0.25, pitch: 0.02, roll: 0, speedMs: 76, throttle: 0.76, gear: 0, flaps: 0.33 },
    gates: [],
    dropZones: [
      { x: -190, y: 190, z: 220, radius: 130, label: 'ALPHA RIDGE FLARE' },
      { x: 260, y: 220, z: -480, radius: 130, label: 'BRAVO RIDGE FLARE' },
    ],
    ilsRunwayId: 'RWY27',
  },
];

function createProceduralAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineSub = null;
  let engineGain = null;
  let filter = null;
  let muted = false;
  let lastStallBeep = 0;

  function ensureContext() {
    if (muted || ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      ctx = new AudioCtx();
      filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 260;

      engineGain = ctx.createGain();
      engineGain.gain.value = 0.0001;

      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 64;

      engineSub = ctx.createOscillator();
      engineSub.type = 'triangle';
      engineSub.frequency.value = 32;

      engineOsc.connect(filter);
      engineSub.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(ctx.destination);

      engineOsc.start();
      engineSub.start();
    } catch {
      ctx = null;
    }
  }

  function unlock() {
    ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  function playTone(freq, dur, type = 'sine', vol = 0.08) {
    if (!ctx || muted || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    unlock,
    setMuted(v) {
      muted = Boolean(v);
      if (engineGain && ctx) {
        engineGain.gain.setTargetAtTime(muted ? 0.0001 : 0.04, ctx.currentTime, 0.08);
      }
    },
    updateEngine(throttle, wep, stallWarn, paused, elapsedSec) {
      if (!ctx || muted || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      if (paused) {
        engineGain.gain.setTargetAtTime(0.0001, t, 0.08);
        return;
      }
      const pwr = Math.max(0.1, throttle + (wep ? 0.25 : 0));
      engineOsc.frequency.setTargetAtTime(52 + pwr * 74, t, 0.06);
      engineSub.frequency.setTargetAtTime(26 + pwr * 37, t, 0.06);
      filter.frequency.setTargetAtTime(180 + pwr * 420, t, 0.08);
      engineGain.gain.setTargetAtTime(0.028 + pwr * 0.036, t, 0.08);

      if (stallWarn && elapsedSec - lastStallBeep > 0.45) {
        lastStallBeep = elapsedSec;
        playTone(760, 0.14, 'square', 0.05);
      }
    },
    playGateChime() {
      playTone(587.33, 0.16, 'triangle', 0.09);
      setTimeout(() => playTone(880, 0.24, 'triangle', 0.08), 80);
    },
    playDropRelease() {
      playTone(150, 0.22, 'sawtooth', 0.08);
    },
    playTouchdown(grade) {
      const f = grade === 'S' ? 660 : grade === 'A' ? 520 : 330;
      playTone(f, 0.28, 'triangle', 0.09);
    },
  };
}

export function createMissionAndHudController(scene, worldApi = {}) {
  const audio = createProceduralAudio();

  // DOM references
  const dom = {
    missionTag: document.getElementById('mission-tag'),
    missionTitle: document.getElementById('mission-title'),
    missionObjective: document.getElementById('mission-objective'),
    missionTimer: document.getElementById('mission-timer'),
    camBadge: document.getElementById('mission-camera-badge'),
    compassTrack: document.getElementById('compass-track'),
    hdgReadout: document.getElementById('hdg-readout'),
    windReadout: document.getElementById('wind-readout'),
    ilsStatusLabel: document.getElementById('ils-status-label'),
    rwyDistLabel: document.getElementById('rwy-dist-label'),
    radarCanvas: document.getElementById('radar-canvas'),
    spdTicks: document.getElementById('spd-ticks'),
    spdReadout: document.getElementById('spd-readout'),
    machAoaReadout: document.getElementById('mach-aoa-readout'),
    altTicks: document.getElementById('alt-ticks'),
    altReadout: document.getElementById('alt-readout'),
    vsiReadout: document.getElementById('vsi-readout'),
    pitchLadder: document.getElementById('pitch-ladder'),
    fpvMarker: document.getElementById('fpv-marker'),
    ilsCrossbars: document.getElementById('ils-crossbars'),
    ilsLocBar: document.getElementById('ils-loc-bar'),
    ilsGsBar: document.getElementById('ils-gs-bar'),
    hudWarning: document.getElementById('hud-warning'),
    touchdownBanner: document.getElementById('touchdown-banner'),
    tdGrade: document.getElementById('td-grade'),
    tdTitle: document.getElementById('td-title'),
    tdMetrics: document.getElementById('td-metrics'),
    gaugeThrArc: document.getElementById('gauge-thr-arc'),
    gaugeThrVal: document.getElementById('gauge-thr-val'),
    gaugeIasArc: document.getElementById('gauge-ias-arc'),
    gaugeIasVal: document.getElementById('gauge-ias-val'),
    gaugeAltArc: document.getElementById('gauge-alt-arc'),
    gaugeAltVal: document.getElementById('gauge-alt-val'),
    gaugeVsiArc: document.getElementById('gauge-vsi-arc'),
    gaugeVsiVal: document.getElementById('gauge-vsi-val'),
    gaugeGArc: document.getElementById('gauge-g-arc'),
    gaugeGVal: document.getElementById('gauge-g-val'),
    badgeGear: document.getElementById('badge-gear'),
    badgeFlaps: document.getElementById('badge-flaps'),
    badgeWep: document.getElementById('badge-wep'),
    scoreReadout: document.getElementById('score-readout'),
    dispatchPortrait: document.getElementById('dispatch-portrait'),
    dispatchSpeaker: document.getElementById('dispatch-speaker'),
    dispatchLine: document.getElementById('dispatch-line'),
    briefingOverlay: document.getElementById('briefing-overlay'),
    briefingMissionList: document.getElementById('briefing-mission-list'),
  };

  // Build static SVG pitch ladder (-30 to +30 deg)
  function buildPitchLadder() {
    if (!dom.pitchLadder) return;
    let html = '';
    const pxPerDeg = 5.2;
    for (let deg = -30; deg <= 30; deg += 5) {
      if (deg === 0) {
        html += `<line x1="-95" y1="0" x2="-24" y2="0" stroke="#4ade80" stroke-width="1.8" />`;
        html += `<line x1="24" y1="0" x2="95" y2="0" stroke="#4ade80" stroke-width="1.8" />`;
        continue;
      }
      const y = -deg * pxPerDeg;
      const dash = deg < 0 ? 'stroke-dasharray="6 4"' : '';
      const tickDir = deg > 0 ? 7 : -7;
      html += `<g transform="translate(0, ${y.toFixed(1)})">`;
      html += `<path d="M -56 ${tickDir} L -56 0 L -22 0" fill="none" stroke="#4ade80" stroke-width="1.5" ${dash} />`;
      html += `<path d="M 22 0 L 56 0 L 56 ${tickDir}" fill="none" stroke="#4ade80" stroke-width="1.5" ${dash} />`;
      html += `<text x="-64" y="4" text-anchor="end" fill="#4ade80" font-family="Consolas, monospace" font-size="10.5">${deg}</text>`;
      html += `<text x="64" y="4" text-anchor="start" fill="#4ade80" font-family="Consolas, monospace" font-size="10.5">${deg}</text>`;
      html += `</g>`;
    }
    dom.pitchLadder.innerHTML = html;
  }

  // Build compass track (-180 to 540 deg for seamless wrap)
  function buildCompassTrack() {
    if (!dom.compassTrack) return;
    const labels = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
    let html = '';
    const pxPerDeg = 3.2;
    for (let deg = -180; deg <= 540; deg += 15) {
      const norm = ((deg % 360) + 360) % 360;
      const txt = labels[norm] ?? String(norm).padStart(3, '0');
      const left = (deg + 180) * pxPerDeg;
      html += `<span class="compass-tick" style="left:${left}px">${txt}</span>`;
    }
    dom.compassTrack.innerHTML = html;
  }

  buildPitchLadder();
  buildCompassTrack();

  // 3D Mission Props Group
  const missionGroup = new THREE.Group();
  missionGroup.name = 'MissionSortieObjects';
  scene.add(missionGroup);

  let activeMissionIdx = 0;
  let score = 0;
  let missionElapsed = 0;
  let gateProgress = 0;
  let dropProgress = 0;
  let gateMeshes = [];
  let dropMeshes = [];
  let activePods = [];
  let hudOverride = null;
  let touchdownBannerTimer = 0;
  let dispatchOverrideTimer = 0;

  function clearMissionObjects() {
    for (const child of [...missionGroup.children]) {
      missionGroup.remove(child);
    }
    gateMeshes = [];
    dropMeshes = [];
    activePods = [];
  }

  function createBeaconGateMesh(gate, idx) {
    const g = new THREE.Group();
    g.position.set(gate.x, gate.y, gate.z);
    if (activeMissionIdx === 1) {
      g.rotation.y = Math.PI / 2;
    }

    const radius = activeMissionIdx === 1 ? 62 : gate.radius;
    const tube = activeMissionIdx === 1 ? 0.9 : 1.3;
    const ringGeo = new THREE.TorusGeometry(radius, tube, 12, 44);
    const ringMat = new THREE.MeshStandardMaterial({
      color: idx === 0 ? 0xf59e0b : 0x38bdf8,
      emissive: idx === 0 ? 0xd97706 : 0x0284c7,
      emissiveIntensity: 1.15,
      roughness: 0.25,
      metalness: 0.65,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    g.add(ring);

    const innerGeo = new THREE.TorusGeometry(radius * 0.88, 0.45, 8, 36);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.55,
    });
    const inner = new THREE.Mesh(innerGeo, innerMat);
    g.add(inner);

    missionGroup.add(g);
    return { group: g, ring, ringMat, inner, passed: false, data: gate };
  }

  function createDropZoneMesh(dz) {
    const groundY = typeof worldApi.getTerrainElevation === 'function'
      ? Math.max(0, worldApi.getTerrainElevation(dz.x, dz.z))
      : dz.y;

    const g = new THREE.Group();
    g.position.set(dz.x, groundY, dz.z);

    const ringGeo = new THREE.RingGeometry(24, 34, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 1.5;
    g.add(ring);

    // 4 slim corner flare beacons (radius 1.2m, height 18m) — unobstructed air corridor
    const pylonGeo = new THREE.CylinderGeometry(0.9, 1.2, 18, 10);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 1.4,
      roughness: 0.35,
    });
    for (const [px, pz] of [[-26, -26], [26, -26], [-26, 26], [26, 26]]) {
      const pylon = new THREE.Mesh(pylonGeo, pillarMat);
      pylon.position.set(px, 9, pz);
      g.add(pylon);
    }

    // Low orange flare smoke puffs
    const smokePuffs = [];
    const puffGeo = new THREE.SphereGeometry(5.5, 10, 10);
    for (let i = 0; i < 6; i++) {
      const puffMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfb923c : 0xfdba74,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      });
      const puff = new THREE.Mesh(puffGeo, puffMat);
      puff.position.set((Math.random() - 0.5) * 14, 6 + i * 7, (Math.random() - 0.5) * 14);
      g.add(puff);
      smokePuffs.push(puff);
    }

    missionGroup.add(g);
    return { group: g, pillarMat, ringMat, smokePuffs, completed: false, data: { ...dz, groundY } };
  }

  function spawnRescuePod(x, y, z, vx, vz, idxOffset = 0) {
    const podGroup = new THREE.Group();
    podGroup.position.set(x + idxOffset * 3.5, y - 1.5, z);

    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.8, 1.4),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45, metalness: 0.25 })
    );
    podGroup.add(crate);

    const chute = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.18,
        side: THREE.DoubleSide,
        roughness: 0.7,
      })
    );
    chute.position.y = 4.2;
    podGroup.add(chute);

    const shroudMat = new THREE.LineBasicMaterial({ color: 0xe2e8f0 });
    for (const [sx, sz] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) {
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.8, 0),
        new THREE.Vector3(sx, 4.2, sz),
      ]);
      podGroup.add(new THREE.Line(lineGeo, shroudMat));
    }

    missionGroup.add(podGroup);
    activePods.push({
      group: podGroup,
      vx: vx * 0.35,
      vy: -14,
      vz: vz * 0.35,
      landed: false,
    });
  }

  function setDispatch(speaker, line, portrait = 'assets/commander.jpg', holdSec = 6) {
    if (dom.dispatchSpeaker) dom.dispatchSpeaker.textContent = speaker;
    if (dom.dispatchLine) dom.dispatchLine.textContent = line;
    if (dom.dispatchPortrait && portrait) dom.dispatchPortrait.src = portrait;
    dispatchOverrideTimer = holdSec;
  }

  function setMission(idx) {
    activeMissionIdx = ((idx % MISSION_SORTIES.length) + MISSION_SORTIES.length) % MISSION_SORTIES.length;
    const sortie = MISSION_SORTIES[activeMissionIdx];
    clearMissionObjects();

    gateProgress = 0;
    dropProgress = 0;
    missionElapsed = 0;

    gateMeshes = sortie.gates.map((g, i) => createBeaconGateMesh(g, i));
    dropMeshes = sortie.dropZones.map((dz) => createDropZoneMesh(dz));

    if (dom.missionTag) dom.missionTag.textContent = sortie.tag;
    if (dom.missionTitle) dom.missionTitle.textContent = sortie.title;
    setDispatch(sortie.speaker, sortie.briefingLine, sortie.portrait, 10);

    // Highlight active card in briefing overlay
    if (dom.briefingMissionList) {
      const btns = dom.briefingMissionList.querySelectorAll('.mission-card-btn');
      btns.forEach((b, i) => b.classList.toggle('active', i === activeMissionIdx));
    }

    return sortie;
  }

  function renderBriefingList(onSelectMission) {
    if (!dom.briefingMissionList) return;
    dom.briefingMissionList.innerHTML = '';
    MISSION_SORTIES.forEach((s, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mission-card-btn ${idx === activeMissionIdx ? 'active' : ''}`;
      btn.innerHTML = `
        <div class="mc-title">${idx + 1}. ${s.title}</div>
        <div class="mc-desc">${s.shortDesc}</div>
      `;
      btn.addEventListener('click', () => {
        if (typeof onSelectMission === 'function') onSelectMission(idx);
      });
      dom.briefingMissionList.appendChild(btn);
    });
  }

  function computeIlsGuidance(state) {
    const sortie = MISSION_SORTIES[activeMissionIdx];
    const runways = worldApi.runways || [];
    const rwy = runways.find((r) => r.id === sortie.ilsRunwayId) || runways[0] || {
      id: 'RWY09',
      x: 0,
      y: 4,
      z: 0,
      headingDeg: 90,
      length: 900,
    };

    const hdgRad = (rwy.headingDeg ?? 90) * DEG_TO_RAD;
    const fx = Math.sin(hdgRad);
    const fz = -Math.cos(hdgRad);
    const rx = Math.cos(hdgRad);
    const rz = Math.sin(hdgRad);

    // Touchdown aim point ~180m past threshold along runway
    const dx = state.x - rwy.x;
    const dz = state.z - rwy.z;
    const alongDist = dx * fx + dz * fz; // negative when on approach before threshold
    const crossTrackM = dx * rx + dz * rz;
    const distToRwyM = Math.hypot(dx, dz);

    const approachDistM = Math.max(50, -alongDist + 140);
    const idealAltM = (rwy.y ?? 4) + approachDistM * Math.tan(3.2 * DEG_TO_RAD);
    const gsErrorM = state.y - idealAltM;

    const locDev = THREE.MathUtils.clamp(crossTrackM / 120, -1, 1);
    const gsDev = THREE.MathUtils.clamp(gsErrorM / 45, -1, 1);
    const active = distToRwyM < 3200 && alongDist < 300;

    return {
      runwayId: rwy.id || 'RWY 09',
      distToRwyM,
      crossTrackM,
      gsErrorM,
      locDev,
      gsDev,
      active,
    };
  }

  function triggerRescueDrop(state) {
    if ((state.dropsLeft ?? 0) <= 0) return false;
    state.dropsLeft -= 1;
    audio.playDropRelease();

    // Twin parachute pods
    spawnRescuePod(state.x, state.y, state.z, state.vx, state.vz, -1);
    spawnRescuePod(state.x, state.y, state.z, state.vx, state.vz, 1);

    // Check if near any drop zone
    let hitZone = false;
    for (const dz of dropMeshes) {
      if (dz.completed) continue;
      const dist = Math.hypot(state.x - dz.data.x, state.z - dz.data.z);
      if (dist <= dz.data.radius + 90) {
        dz.completed = true;
        dz.pillarMat.color.setHex(0x4ade80);
        dz.ringMat.color.setHex(0x4ade80);
        dropProgress += 1;
        score += 450;
        hitZone = true;
        audio.playGateChime();
        setDispatch(
          'LT. MIKKEL LINDQVIST // RESCUE LEAD',
          `Twin pods away over ${dz.data.label}! Parachutes deployed cleanly on target.`,
          'assets/rescuer.jpg',
          7
        );
        break;
      }
    }

    if (!hitZone) {
      setDispatch(
        'LT. MIKKEL LINDQVIST // RESCUE LEAD',
        `Pods released (${state.dropsLeft} salvos left). Align directly over orange flare pillars!`,
        'assets/rescuer.jpg',
        5
      );
    }
    return true;
  }

  function showTouchdownBanner(info) {
    if (!dom.touchdownBanner || !info) return;
    dom.touchdownBanner.classList.remove('hidden');
    if (dom.tdGrade) dom.tdGrade.textContent = info.gradeLabel || `GRADE ${info.grade || 'S'}`;
    if (dom.tdTitle) dom.tdTitle.textContent = info.title || 'PRECISION HARBOR TOUCHDOWN';
    if (dom.tdMetrics) {
      dom.tdMetrics.textContent = info.metrics || `VSI ${info.vsiFpm ?? -110} FPM • SCORE +${info.score ?? 500}`;
    }
    touchdownBannerTimer = info.persist ? 9999 : 6.0;
  }

  function updateRadarMinimap(state, ils) {
    const canvas = dom.radarCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const rangeM = 2400;
    const scale = (w * 0.44) / rangeM;

    ctx.clearRect(0, 0, w, h);

    // Range rings
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.22)';
    ctx.lineWidth = 1;
    for (const r of [0.33, 0.66, 1.0]) {
      ctx.beginPath();
      ctx.arc(cx, cy, (w * 0.44) * r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Crosshairs
    ctx.beginPath();
    ctx.moveTo(cx, 6);
    ctx.lineTo(cx, h - 6);
    ctx.moveTo(6, cy);
    ctx.lineTo(w - 6, cy);
    ctx.stroke();

    const toScreen = (wx, wz) => ({
      sx: cx + (wx - state.x) * scale,
      sy: cy + (wz - state.z) * scale,
    });

    // Runways
    const runways = worldApi.runways || [];
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    for (const rwy of runways) {
      const hdg = (rwy.headingDeg ?? 90) * DEG_TO_RAD;
      const half = (rwy.len ?? rwy.length ?? 800) * 0.5;
      const p1 = toScreen(rwy.x - Math.sin(hdg) * half, rwy.z + Math.cos(hdg) * half);
      const p2 = toScreen(rwy.x + Math.sin(hdg) * half, rwy.z - Math.cos(hdg) * half);
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.stroke();
    }

    // Gates
    for (const gm of gateMeshes) {
      if (gm.passed) continue;
      const p = toScreen(gm.data.x, gm.data.z);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Drop zones
    for (const dz of dropMeshes) {
      const p = toScreen(dz.data.x, dz.data.z);
      ctx.fillStyle = dz.completed ? '#4ade80' : '#f97316';
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wind vector arrow in corner
    const windRad = (state.windDirDeg ?? 270) * DEG_TO_RAD;
    ctx.save();
    ctx.translate(22, 22);
    ctx.rotate(windRad + Math.PI);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.lineTo(0, -9);
    ctx.lineTo(-3.5, -4);
    ctx.moveTo(0, -9);
    ctx.lineTo(3.5, -4);
    ctx.stroke();
    ctx.restore();

    // Aircraft chevron at center
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(state.yaw);
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (dom.windReadout) {
      dom.windReadout.textContent = `WINDS ${String(Math.round(state.windDirDeg ?? 270)).padStart(3, '0')}° / ${Math.round(state.windKt ?? 12)} KT`;
    }
    if (dom.ilsStatusLabel) {
      dom.ilsStatusLabel.textContent = ils.active ? 'ILS LOCKED' : 'ILS STBY';
      dom.ilsStatusLabel.style.color = ils.active ? '#4ade80' : '#94a3b8';
    }
    if (dom.rwyDistLabel) {
      dom.rwyDistLabel.textContent = `${ils.runwayId}: ${(ils.distToRwyM / 1000).toFixed(1)} km`;
    }
  }

  function updateVerticalTape(container, centerVal, stepVal, pxPerUnit) {
    if (!container) return;
    const base = Math.floor(centerVal / stepVal) * stepVal;
    let html = '';
    for (let i = -3; i <= 3; i++) {
      const val = base + i * stepVal;
      if (val < 0) continue;
      const offsetPx = (centerVal - val) * pxPerUnit;
      const topPct = 50 + (offsetPx / 180) * 50;
      if (topPct < 4 || topPct > 96) continue;
      html += `<div class="vt-item" style="top:${topPct.toFixed(1)}%"><span>${Math.round(val)}</span></div>`;
    }
    container.innerHTML = html;
  }

  function setDial(arcEl, valEl, pct, text) {
    if (arcEl) {
      const clamped = THREE.MathUtils.clamp(pct, 0, 1);
      arcEl.style.strokeDashoffset = (DIAL_CIRCUMFERENCE * (1 - clamped)).toFixed(1);
    }
    if (valEl) valEl.textContent = text;
  }

  function updateMissionsAndHud(state, dt, elapsedSec, viewMode) {
    missionElapsed += dt;
    const sortie = MISSION_SORTIES[activeMissionIdx];

    // Animate 3D beacon rings & check gate passage
    for (let i = 0; i < gateMeshes.length; i++) {
      const gm = gateMeshes[i];
      if (gm.passed) continue;
      gm.inner.rotation.z = elapsedSec * 1.6 + i;
      const dist = Math.hypot(state.x - gm.data.x, state.y - gm.data.y, state.z - gm.data.z);
      if (dist <= gm.data.radius + 14) {
        gm.passed = true;
        gm.ringMat.color.setHex(0xfacc15);
        gm.ringMat.emissive.setHex(0xca8a04);
        gm.ringMat.emissiveIntensity = 0.5;
        gateProgress += 1;
        score += 250;
        audio.playGateChime();
        setDispatch(
          sortie.speaker,
          `${gm.data.label} cleared! (${gateProgress}/${gateMeshes.length})`,
          sortie.portrait,
          4.5
        );
      }
    }

    // Animate drop zone flare smoke
    for (const dz of dropMeshes) {
      for (let i = 0; i < dz.smokePuffs.length; i++) {
        const p = dz.smokePuffs[i];
        p.position.y += dt * 16;
        if (p.position.y > 125) p.position.y = 8;
        p.scale.setScalar(0.8 + (p.position.y / 125) * 1.4);
      }
    }

    // Animate dropped rescue pods
    for (const pod of activePods) {
      if (pod.landed) continue;
      pod.group.position.x += pod.vx * dt;
      pod.group.position.y += pod.vy * dt;
      pod.group.position.z += pod.vz * dt;
      pod.group.rotation.z = Math.sin(elapsedSec * 3.5) * 0.12;
      const groundY = typeof worldApi.getTerrainElevation === 'function'
        ? Math.max(0, worldApi.getTerrainElevation(pod.group.position.x, pod.group.position.z))
        : 0;
      if (pod.group.position.y <= groundY + 1.2) {
        pod.group.position.y = groundY + 1.2;
        pod.landed = true;
      }
    }

    // Timers
    if (touchdownBannerTimer > 0) {
      touchdownBannerTimer -= dt;
      if (touchdownBannerTimer <= 0 && dom.touchdownBanner) {
        dom.touchdownBanner.classList.add('hidden');
      }
    }
    if (dispatchOverrideTimer > 0) {
      dispatchOverrideTimer -= dt;
    }

    // Apply optional deterministic HUD telemetry override (for showcase shots)
    const effective = hudOverride ? { ...state, ...hudOverride } : state;

    // Mission objective line
    if (dom.missionObjective) {
      if (sortie.gates.length > 0) {
        const nextGate = gateMeshes.find((g) => !g.passed);
        if (nextGate) {
          const d = Math.round(Math.hypot(state.x - nextGate.data.x, state.y - nextGate.data.y, state.z - nextGate.data.z));
          dom.missionObjective.textContent = `${nextGate.data.label} — ${d} m`;
        } else {
          dom.missionObjective.textContent = `ALL GATES CLEARED — RTB HARBOR`;
        }
      } else if (sortie.dropZones.length > 0) {
        const nextDz = dropMeshes.find((d) => !d.completed);
        if (nextDz) {
          const d = Math.round(Math.hypot(state.x - nextDz.data.x, state.z - nextDz.data.z));
          dom.missionObjective.textContent = `${nextDz.data.label} — ${d} m (${state.dropsLeft} PODS)`;
        } else {
          dom.missionObjective.textContent = `RESCUE COMPLETE — RTB HARBOR`;
        }
      }
    }

    if (dom.missionTimer) {
      const mins = String(Math.floor(missionElapsed / 60)).padStart(2, '0');
      const secs = String(Math.floor(missionElapsed % 60)).padStart(2, '0');
      dom.missionTimer.textContent = `T+ ${mins}:${secs}`;
    }
    if (dom.camBadge) {
      dom.camBadge.textContent = viewMode === 'cockpit' ? '3D COCKPIT' : 'CHASE CAM';
    }

    // Heading / Compass
    const hdgDeg = ((effective.yaw * RAD_TO_DEG) % 360 + 360) % 360;
    if (dom.hdgReadout) dom.hdgReadout.textContent = `${String(Math.round(hdgDeg)).padStart(3, '0')}°`;
    if (dom.compassTrack) {
      const viewportW = dom.compassTrack.parentElement?.clientWidth || 306;
      const pxPerDeg = 3.2;
      const xShift = viewportW / 2 - (hdgDeg + 180) * pxPerDeg;
      dom.compassTrack.style.transform = `translateX(${xShift.toFixed(1)}px)`;
    }

    // Airspeed & Altitude Tapes
    const spdKt = Math.round(effective.speedKt ?? 160);
    const altM = Math.round(effective.altitudeM ?? effective.y ?? 140);
    const vsiMs = (effective.vsiFpm ?? 0) / 196.8504;
    if (dom.spdReadout) dom.spdReadout.textContent = String(spdKt);
    if (dom.altReadout) dom.altReadout.textContent = String(altM);
    if (dom.machAoaReadout) dom.machAoaReadout.textContent = `AOA ${(effective.aoaDeg ?? 2.0) >= 0 ? '+' : ''}${(effective.aoaDeg ?? 2.0).toFixed(1)}°`;
    if (dom.vsiReadout) dom.vsiReadout.textContent = `VSI ${vsiMs >= 0 ? '+' : ''}${vsiMs.toFixed(1)} m/s`;

    updateVerticalTape(dom.spdTicks, spdKt, 20, 2.2);
    updateVerticalTape(dom.altTicks, altM, 50, 0.9);

    // Collimated SVG Pitch Ladder + FPV
    const pitchDeg = (effective.pitch ?? 0) * RAD_TO_DEG;
    const rollDeg = (effective.roll ?? 0) * RAD_TO_DEG;
    if (dom.pitchLadder) {
      const dy = pitchDeg * 5.2;
      dom.pitchLadder.setAttribute('transform', `translate(400, 260) rotate(${(-rollDeg).toFixed(2)}) translate(0, ${dy.toFixed(2)})`);
    }
    if (dom.fpvMarker) {
      const aoaPx = THREE.MathUtils.clamp((effective.aoaDeg ?? 2.0) * 4.5, -55, 55);
      const slipPx = THREE.MathUtils.clamp((effective.rudderInput ?? 0) * 28, -45, 45);
      dom.fpvMarker.setAttribute('transform', `translate(${(400 + slipPx).toFixed(1)}, ${(260 + aoaPx).toFixed(1)})`);
    }

    // ILS Guidance Crossbars
    const ils = computeIlsGuidance(state);
    if (dom.ilsCrossbars) {
      const showIls = ils.active || activeMissionIdx === 1 || Boolean(hudOverride?.forceIls);
      dom.ilsCrossbars.setAttribute('visibility', showIls ? 'visible' : 'hidden');
      if (showIls) {
        const locX = 400 + (hudOverride?.ilsLocDev ?? ils.locDev) * 70;
        const gsY = 260 + (hudOverride?.ilsGsDev ?? ils.gsDev) * 70;
        dom.ilsLocBar?.setAttribute('x1', locX.toFixed(1));
        dom.ilsLocBar?.setAttribute('x2', locX.toFixed(1));
        dom.ilsGsBar?.setAttribute('y1', gsY.toFixed(1));
        dom.ilsGsBar?.setAttribute('y2', gsY.toFixed(1));
      }
    }

    // Stall warning
    if (dom.hudWarning) {
      dom.hudWarning.setAttribute('visibility', effective.stallWarn ? 'visible' : 'hidden');
    }

    // Coastal Radar Minimap
    updateRadarMinimap(state, ils);

    // 5 Bottom Circular Gauges
    const thrPct = Math.round((effective.throttle ?? 0.75) * 100);
    setDial(dom.gaugeThrArc, dom.gaugeThrVal, effective.throttle ?? 0.75, `${thrPct}%`);
    setDial(dom.gaugeIasArc, dom.gaugeIasVal, spdKt / 260, `${spdKt}`);
    setDial(dom.gaugeAltArc, dom.gaugeAltVal, altM / 800, `${altM}`);
    setDial(dom.gaugeVsiArc, dom.gaugeVsiVal, (vsiMs + 15) / 30, `${vsiMs >= 0 ? '+' : ''}${vsiMs.toFixed(1)}`);
    setDial(dom.gaugeGArc, dom.gaugeGVal, ((effective.gLoad ?? 1.0) + 1) / 6, `${(effective.gLoad ?? 1.0).toFixed(1)}G`);

    // Systems Status Badges
    if (dom.badgeGear) {
      const gearDown = (effective.gear ?? 0) > 0.5;
      dom.badgeGear.textContent = gearDown ? 'GEAR DOWN' : 'GEAR UP';
      dom.badgeGear.className = `sys-badge ${gearDown ? 'on' : 'off'}`;
    }
    if (dom.badgeFlaps) {
      const fDeg = effective.flapsDeg ?? Math.round((effective.flaps ?? 0) * 30);
      dom.badgeFlaps.textContent = `FLAPS ${fDeg}°`;
      dom.badgeFlaps.className = `sys-badge ${fDeg > 0 ? 'on' : 'off'}`;
    }
    if (dom.badgeWep) {
      const wepOn = Boolean(effective.wep);
      dom.badgeWep.textContent = wepOn ? 'WEP ACTIVE' : 'WEP STBY';
      dom.badgeWep.className = `sys-badge ${wepOn ? 'warn' : 'off'}`;
    }
    if (dom.scoreReadout) {
      dom.scoreReadout.textContent = String(hudOverride?.score ?? score).padStart(4, '0');
    }

    return { ils, score };
  }

  function toggleBriefing(forceOpen) {
    if (!dom.briefingOverlay) return false;
    const isHidden = dom.briefingOverlay.classList.contains('hidden');
    const nextOpen = typeof forceOpen === 'boolean' ? forceOpen : isHidden;
    dom.briefingOverlay.classList.toggle('hidden', !nextOpen);
    return nextOpen;
  }

  function isBriefingOpen() {
    return dom.briefingOverlay ? !dom.briefingOverlay.classList.contains('hidden') : false;
  }

  function setHudTelemetryOverride(data) {
    hudOverride = data;
    if (data?.touchdownBanner) {
      showTouchdownBanner({ ...data.touchdownBanner, persist: true });
    }
    if (data?.dispatch) {
      setDispatch(data.dispatch.speaker, data.dispatch.line, data.dispatch.portrait, 9999);
    }
    if (data?.spawnPods && activePods.length === 0) {
      spawnRescuePod(data.spawnPods.x, data.spawnPods.y, data.spawnPods.z, 25, -40, -1.5);
      spawnRescuePod(data.spawnPods.x, data.spawnPods.y, data.spawnPods.z, 25, -40, 1.5);
    }
  }

  return {
    setMission,
    renderBriefingList,
    updateMissionsAndHud,
    setHudTelemetryOverride,
    computeIlsGuidance,
    triggerRescueDrop,
    showTouchdownBanner,
    toggleBriefing,
    isBriefingOpen,
    addScore(pts) {
      score += pts;
    },
    audio,
  };
}
