import * as THREE from '../vendor/three.module.min.js';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * Generates a 2D NACA 4-digit airfoil shape in XY (leading edge at x=0, trailing edge at x=-chord).
 */
function createNacaAirfoilShape(chord = 1.6, thickness = 0.12, camber = 0.02, samples = 22) {
  const shape = new THREE.Shape();
  const upper = [];
  const lower = [];

  for (let i = 0; i <= samples; i++) {
    const beta = (i / samples) * Math.PI;
    const xc = 0.5 * (1 - Math.cos(beta)); // cosine spacing for smooth leading edge
    const yt =
      5 *
      thickness *
      (0.2969 * Math.sqrt(xc) -
        0.126 * xc -
        0.3516 * xc * xc +
        0.2843 * xc * xc * xc -
        0.1015 * xc * xc * xc * xc);

    let yc = 0;
    let dyc = 0;
    const p = 0.4;
    if (camber !== 0) {
      if (xc < p) {
        yc = (camber / (p * p)) * (2 * p * xc - xc * xc);
        dyc = ((2 * camber) / (p * p)) * (p - xc);
      } else {
        yc = (camber / ((1 - p) * (1 - p))) * (1 - 2 * p + 2 * p * xc - xc * xc);
        dyc = ((2 * camber) / ((1 - p) * (1 - p))) * (p - xc);
      }
    }
    const theta = Math.atan(dyc);
    // Map chord along -X in 2D shape so after rotation it aligns with -Z forward
    const xu = (0.35 - xc) * chord - yt * Math.sin(theta) * chord;
    const yu = (yc + yt * Math.cos(theta)) * chord;
    const xl = (0.35 - xc) * chord + yt * Math.sin(theta) * chord;
    const yl = (yc - yt * Math.cos(theta)) * chord;

    upper.push(new THREE.Vector2(xu, yu));
    lower.push(new THREE.Vector2(xl, yl));
  }

  shape.moveTo(upper[0].x, upper[0].y);
  for (let i = 1; i < upper.length; i++) {
    shape.lineTo(upper[i].x, upper[i].y);
  }
  for (let i = lower.length - 1; i >= 0; i--) {
    shape.lineTo(lower[i].x, lower[i].y);
  }
  shape.closePath();
  return shape;
}

/**
 * Builds an extruded airfoil wing panel oriented along +X (span) with chord along -Z (forward) -> +Z (aft).
 */
function createWingPanelGeometry(chord, span, thickness = 0.12, camber = 0.02) {
  const shape = createNacaAirfoilShape(chord, thickness, camber, 20);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: span,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 2,
    steps: 1,
  });
  // Extrude is along +Z, shape X is chord, shape Y is thickness.
  // Rotate +90 deg around Y so extrusion (+Z) becomes +X (span), and shape +X becomes -Z (nose forward).
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export function buildTwinBoomSkuaAircraft() {
  const rootGroup = new THREE.Group();
  rootGroup.rotation.order = 'YXZ';

  // Studio PBR Materials: Nordic Slate-Navy & Ice-Silver + SAR Amber-Gold & Crimson
  const slateNavyMat = new THREE.MeshStandardMaterial({
    color: 0x1c2b3a,
    metalness: 0.46,
    roughness: 0.34,
  });
  const iceSilverMat = new THREE.MeshStandardMaterial({
    color: 0xd0dbe6,
    metalness: 0.64,
    roughness: 0.25,
  });
  const sarAmberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.22,
    roughness: 0.36,
  });
  const sarCrimsonMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    metalness: 0.22,
    roughness: 0.38,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x242a32,
    metalness: 0.78,
    roughness: 0.3,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x17191d,
    metalness: 0.08,
    roughness: 0.85,
  });
  const canopyGlassMat = new THREE.MeshStandardMaterial({
    color: 0x89c4e1,
    metalness: 0.25,
    roughness: 0.08,
    transparent: true,
    opacity: 0.44,
  });
  const propBlurMat = new THREE.MeshBasicMaterial({
    color: 0xcbd5e1,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // 1. Central Fuselage Pod (LatheGeometry rotated to align along Z: nose -Z, tail +Z)
  const fusePoints = [
    new THREE.Vector2(0.0, -3.25),
    new THREE.Vector2(0.18, -3.12),
    new THREE.Vector2(0.42, -2.55),
    new THREE.Vector2(0.62, -1.65),
    new THREE.Vector2(0.68, -0.4),
    new THREE.Vector2(0.64, 0.85),
    new THREE.Vector2(0.46, 1.85),
    new THREE.Vector2(0.2, 2.55),
    new THREE.Vector2(0.0, 2.8),
  ];
  const fuseGeo = new THREE.LatheGeometry(fusePoints, 28);
  fuseGeo.rotateX(Math.PI / 2);
  fuseGeo.scale(0.92, 1.06, 1.0);
  const fuselage = new THREE.Mesh(fuseGeo, iceSilverMat);
  fuselage.castShadow = true;
  fuselage.receiveShadow = true;
  rootGroup.add(fuselage);

  // Dorsal Slate-Navy Spine & Radar Nose Cone
  const spineGeo = new THREE.CylinderGeometry(0.32, 0.44, 3.2, 16);
  spineGeo.rotateX(Math.PI / 2);
  const spine = new THREE.Mesh(spineGeo, slateNavyMat);
  spine.position.set(0, 0.36, 0.55);
  spine.scale.set(1.0, 0.55, 1.0);
  rootGroup.add(spine);

  const noseCapGeo = new THREE.ConeGeometry(0.29, 0.65, 20);
  noseCapGeo.rotateX(-Math.PI / 2);
  const noseCap = new THREE.Mesh(noseCapGeo, slateNavyMat);
  noseCap.position.set(0, 0, -3.12);
  rootGroup.add(noseCap);

  // SAR Belly Rescue Pod / FLIR Turret
  const flirGeo = new THREE.SphereGeometry(0.22, 16, 12);
  const flirTurret = new THREE.Mesh(flirGeo, darkMetalMat);
  flirTurret.position.set(0, -0.58, -2.05);
  rootGroup.add(flirTurret);

  // 2. Glazed Bubble Canopy + Interior Silhouette
  const canopyGeo = new THREE.SphereGeometry(0.56, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58);
  canopyGeo.scale(0.86, 0.88, 2.35);
  const canopy = new THREE.Mesh(canopyGeo, canopyGlassMat);
  canopy.position.set(0, 0.38, -0.55);
  rootGroup.add(canopy);

  // Canopy Bow Frame
  const bowGeo = new THREE.TorusGeometry(0.5, 0.032, 8, 22, Math.PI);
  const bow = new THREE.Mesh(bowGeo, slateNavyMat);
  bow.position.set(0, 0.42, -0.55);
  bow.scale.set(0.95, 0.92, 1.0);
  rootGroup.add(bow);

  // Pilot helmet silhouette inside canopy
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), sarAmberMat);
  helmet.position.set(0, 0.6, -0.65);
  rootGroup.add(helmet);

  // 3. Cranked Gull Wings (Inner Stub + Outer Dihedral Wing)
  const wingGroup = new THREE.Group();
  rootGroup.add(wingGroup);

  const innerWingGeo = createWingPanelGeometry(1.95, 1.7, 0.13, 0.025);
  const outerWingGeo = createWingPanelGeometry(1.55, 5.25, 0.11, 0.02);

  const aileronPivots = [];
  const flapPivots = [];
  const wingTipPoints = [];

  for (const side of [-1, 1]) {
    // Inner gull stub (slight anhedral -4 deg)
    const innerPivot = new THREE.Group();
    innerPivot.position.set(side * 0.46, 0.08, -0.35);
    innerPivot.rotation.z = side * -0.07;
    wingGroup.add(innerPivot);

    const innerMesh = new THREE.Mesh(innerWingGeo, iceSilverMat);
    if (side === -1) innerMesh.scale.x = -1;
    innerMesh.castShadow = true;
    innerMesh.receiveShadow = true;
    innerPivot.add(innerMesh);

    // Outer gull wing (dihedral +6 deg, slight sweep)
    const outerPivot = new THREE.Group();
    outerPivot.position.set(side * 1.66, -0.11, 0.0);
    outerPivot.rotation.z = side * 0.105;
    outerPivot.rotation.y = side * -0.06;
    innerPivot.add(outerPivot);

    const outerMesh = new THREE.Mesh(outerWingGeo, slateNavyMat);
    if (side === -1) outerMesh.scale.x = -1;
    outerMesh.castShadow = true;
    outerMesh.receiveShadow = true;
    outerPivot.add(outerMesh);

    // SAR Amber-Gold & Crimson Wing Chevrons
    const chevronAmber = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 1.15), sarAmberMat);
    chevronAmber.position.set(side * 3.1, 0.08, 0.05);
    outerPivot.add(chevronAmber);

    const chevronCrimson = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.045, 1.16), sarCrimsonMat);
    chevronCrimson.position.set(side * 4.15, 0.08, 0.05);
    outerPivot.add(chevronCrimson);

    // Wingtip SAR Pod & Nav Strobe
    const tipPod = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.9, 6, 12), sarAmberMat);
    tipPod.rotation.x = Math.PI / 2;
    tipPod.position.set(side * 5.28, 0.02, 0.08);
    outerPivot.add(tipPod);

    const strobeMat = new THREE.MeshBasicMaterial({ color: side === -1 ? 0xff3344 : 0x22ff66 });
    const strobe = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), strobeMat);
    strobe.position.set(side * 5.34, 0.06, -0.35);
    outerPivot.add(strobe);
    wingTipPoints.push(strobe);

    // Animated Slotted Flap (inboard trailing edge)
    const flapPivot = new THREE.Group();
    flapPivot.position.set(side * 1.4, -0.02, 0.72);
    outerPivot.add(flapPivot);
    const flapMesh = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.05, 0.36), iceSilverMat);
    flapMesh.position.set(0, 0, 0.16);
    flapPivot.add(flapMesh);
    flapPivots.push(flapPivot);

    // Animated Aileron (outboard trailing edge)
    const aileronPivot = new THREE.Group();
    aileronPivot.position.set(side * 3.85, -0.01, 0.68);
    outerPivot.add(aileronPivot);
    const aileronMesh = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.045, 0.32), sarAmberMat);
    aileronMesh.position.set(0, 0, 0.14);
    aileronPivot.add(aileronMesh);
    aileronPivots.push({ pivot: aileronPivot, side });
  }

  // 4. Twin Booms, Turboprop Nacelles, 5-Blade Spinners & Canted Bridged Tail
  const nacPoints = [
    new THREE.Vector2(0.0, -2.55),
    new THREE.Vector2(0.24, -2.42),
    new THREE.Vector2(0.36, -1.85),
    new THREE.Vector2(0.34, -0.65),
    new THREE.Vector2(0.28, 0.8),
    new THREE.Vector2(0.22, 2.4),
    new THREE.Vector2(0.16, 4.15),
    new THREE.Vector2(0.1, 5.15),
    new THREE.Vector2(0.0, 5.32),
  ];
  const boomGeo = new THREE.LatheGeometry(nacPoints, 20);
  boomGeo.rotateX(Math.PI / 2);

  const spinnerPoints = [
    new THREE.Vector2(0.0, -0.45),
    new THREE.Vector2(0.14, -0.25),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.0, 0.05),
  ];
  const spinnerGeo = new THREE.LatheGeometry(spinnerPoints, 18);
  spinnerGeo.rotateX(Math.PI / 2);

  const finGeo = createWingPanelGeometry(1.18, 1.75, 0.09, 0);
  finGeo.rotateZ(Math.PI / 2); // stand vertical

  const propSpinners = [];
  const rudderPivots = [];

  for (const side of [-1, 1]) {
    const boomX = side * 2.15;
    const boom = new THREE.Mesh(boomGeo, iceSilverMat);
    boom.position.set(boomX, -0.04, 0.0);
    boom.castShadow = true;
    rootGroup.add(boom);

    // Intake lip under nacelle
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.55), darkMetalMat);
    intake.position.set(boomX, -0.34, -1.85);
    rootGroup.add(intake);

    // 5-Blade Turboprop Spinner & Blur Disc
    const propGroup = new THREE.Group();
    propGroup.position.set(boomX, -0.04, -2.56);
    rootGroup.add(propGroup);

    const spinner = new THREE.Mesh(spinnerGeo, sarCrimsonMat);
    propGroup.add(spinner);

    for (let b = 0; b < 5; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.05, 0.028), darkMetalMat);
      const angle = (b / 5) * Math.PI * 2;
      blade.position.set(Math.cos(angle) * 0.54, Math.sin(angle) * 0.54, -0.06);
      blade.rotation.z = angle - Math.PI / 2;
      blade.rotation.y = 0.34;
      propGroup.add(blade);
    }

    const blurDisc = new THREE.Mesh(new THREE.CircleGeometry(1.08, 28), propBlurMat);
    blurDisc.position.set(0, 0, -0.06);
    propGroup.add(blurDisc);
    propSpinners.push({ propGroup, blurDisc, dir: side });

    // Canted Vertical Fin
    const finGroup = new THREE.Group();
    finGroup.position.set(boomX, 0.05, 4.72);
    finGroup.rotation.z = side * -0.14;
    rootGroup.add(finGroup);

    const finMesh = new THREE.Mesh(finGeo, slateNavyMat);
    finGroup.add(finMesh);

    const finTip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.95), sarAmberMat);
    finTip.position.set(0, 1.65, 0.15);
    finGroup.add(finTip);

    // Animated Rudder
    const rudderPivot = new THREE.Group();
    rudderPivot.position.set(0, 0.85, 0.58);
    finGroup.add(rudderPivot);
    const rudderMesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.35, 0.34), sarCrimsonMat);
    rudderMesh.position.set(0, 0, 0.16);
    rudderPivot.add(rudderMesh);
    rudderPivots.push(rudderPivot);
  }

  // Bridged High Horizontal Stabilizer + Elevator
  const hStabGeo = createWingPanelGeometry(1.05, 4.7, 0.09, 0);
  const hStab = new THREE.Mesh(hStabGeo, iceSilverMat);
  hStab.position.set(-2.35, 1.72, 4.92);
  hStab.castShadow = true;
  rootGroup.add(hStab);

  const elevatorPivot = new THREE.Group();
  elevatorPivot.position.set(0, 1.72, 5.42);
  rootGroup.add(elevatorPivot);
  const elevatorMesh = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.05, 0.32), slateNavyMat);
  elevatorMesh.position.set(0, 0, 0.15);
  elevatorPivot.add(elevatorMesh);

  // White Tail Beacon
  const tailStrobe = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  tailStrobe.position.set(0, 1.82, 5.55);
  rootGroup.add(tailStrobe);

  // 5. Retractable Tricycle Oleo Landing Gear
  const gearPivots = [];
  const noseGearPivot = new THREE.Group();
  noseGearPivot.position.set(0, -0.52, -2.15);
  rootGroup.add(noseGearPivot);
  const noseStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.92, 10), iceSilverMat);
  noseStrut.position.set(0, -0.45, 0);
  noseGearPivot.add(noseStrut);
  const noseTire = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.075, 10, 18), tireMat);
  noseTire.rotation.y = Math.PI / 2;
  noseTire.position.set(0, -0.92, 0);
  noseGearPivot.add(noseTire);
  gearPivots.push({ pivot: noseGearPivot, retractAxis: 'x', retractAngle: 1.52 });

  for (const side of [-1, 1]) {
    const mainPivot = new THREE.Group();
    mainPivot.position.set(side * 2.15, -0.32, 0.35);
    rootGroup.add(mainPivot);
    const mainStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 1.15, 10), iceSilverMat);
    mainStrut.position.set(0, -0.56, 0);
    mainPivot.add(mainStrut);
    const mainTire = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.1, 10, 20), tireMat);
    mainTire.rotation.y = Math.PI / 2;
    mainTire.position.set(side * 0.12, -1.12, 0);
    mainPivot.add(mainTire);
    gearPivots.push({ pivot: mainPivot, retractAxis: 'x', retractAngle: -1.52 });
  }

  // 6. Wingtip Condensation Trails (BufferGeometry ribbons)
  const TRAIL_POINTS = 28;
  const trails = wingTipPoints.map((tipObj) => {
    const positions = new Float32Array(TRAIL_POINTS * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.38,
    });
    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false;
    return {
      tipObj,
      line,
      mat,
      history: [],
      attached: false,
    };
  });

  // 7. Rescue Drop Pods & Touchdown Smoke Effects Pool
  const activeDrops = [];
  const activeSmokePuffs = [];
  const _tmpVec = new THREE.Vector3();
  let cachedScene = null;

  function resolveSceneAndState(arg1, arg2) {
    if (arg2 !== undefined) {
      const sc = arg1 && typeof arg1.add === 'function' ? arg1 : (rootGroup.parent || cachedScene);
      return { scene: sc, state: arg2 };
    }
    return { scene: rootGroup.parent || cachedScene, state: arg1 };
  }

  function setExteriorVisible(visible) {
    rootGroup.visible = Boolean(visible);
    for (const tr of trails) {
      tr.line.visible = Boolean(visible);
    }
  }

  function updateAircraftVisuals(state, dt, elapsedSec) {
    rootGroup.position.set(state.x, state.y, state.z);
    rootGroup.rotation.set(state.pitch, -state.yaw, -state.roll);

    // Spin 5-blade props
    const rpmSpeed = 18 + (state.throttle || 0) * 44 + (state.wep ? 18 : 0);
    for (const p of propSpinners) {
      p.propGroup.rotation.z += p.dir * rpmSpeed * dt;
      p.blurDisc.material.opacity = THREE.MathUtils.clamp(0.1 + (state.throttle || 0) * 0.25, 0.08, 0.38);
    }

    // Control surfaces
    for (const f of flapPivots) {
      f.rotation.x = -(state.flaps || 0) * 0.58;
    }
    for (const a of aileronPivots) {
      a.pivot.rotation.x = a.side * (state.aileronInput || 0) * 0.42;
    }
    for (const r of rudderPivots) {
      r.rotation.y = -(state.rudderInput || 0) * 0.38;
    }
    elevatorPivot.rotation.x = -(state.elevatorInput || 0) * 0.35;

    // Retractable landing gear
    const gearVal = THREE.MathUtils.clamp(state.gear ?? 0, 0, 1);
    for (const g of gearPivots) {
      g.pivot.rotation[g.retractAxis] = (1 - gearVal) * g.retractAngle;
      g.pivot.visible = gearVal > 0.04;
    }

    // Nav strobe pulse
    const pulse = Math.sin(elapsedSec * 7.5) > 0.85 ? 1.45 : 0.85;
    tailStrobe.scale.setScalar(pulse);

    // Wingtip condensation trails (attach to parent scene lazily)
    const parentScene = rootGroup.parent;
    if (parentScene) cachedScene = parentScene;
    const showTrail = !state.onGround && (state.speedKt > 115 || Math.abs(state.gLoad) > 1.65);
    for (const tr of trails) {
      if (parentScene && !tr.attached) {
        parentScene.add(tr.line);
        tr.attached = true;
      }
      if (!showTrail) {
        tr.history.length = 0;
        tr.mat.opacity = 0;
        continue;
      }
      tr.tipObj.getWorldPosition(_tmpVec);
      tr.history.unshift(_tmpVec.clone());
      if (tr.history.length > TRAIL_POINTS) tr.history.pop();
      const posAttr = tr.line.geometry.getAttribute('position');
      for (let i = 0; i < TRAIL_POINTS; i++) {
        const pt = tr.history[Math.min(i, tr.history.length - 1)] || _tmpVec;
        posAttr.setXYZ(i, pt.x, pt.y, pt.z);
      }
      posAttr.needsUpdate = true;
      tr.mat.opacity = THREE.MathUtils.clamp((state.speedKt - 105) / 140, 0.12, 0.45);
    }
  }

  function spawnRescueDrop(arg1, arg2) {
    const { scene, state } = resolveSceneAndState(arg1, arg2);
    if (!scene || !state) return null;
    const podGroup = new THREE.Group();
    const podBody = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.28, 0.85, 6, 12),
      sarAmberMat
    );
    podBody.rotation.x = Math.PI / 2;
    podGroup.add(podBody);

    const chute = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      sarCrimsonMat
    );
    chute.position.set(0, 1.85, 0);
    chute.scale.setScalar(0.15);
    podGroup.add(chute);

    podGroup.position.set(state.x, state.y - 1.2, state.z);
    scene.add(podGroup);

    // Water-suppressant mist plume
    const mistMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const mist = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 10), mistMat);
    mist.position.set(state.x, state.y - 1.6, state.z);
    scene.add(mist);

    const entry = {
      podGroup,
      chute,
      mist,
      vx: state.vx * 0.55,
      vy: Math.min(-4, state.vy * 0.5),
      vz: state.vz * 0.55,
      age: 0,
      maxAge: 9.0,
    };
    activeDrops.push(entry);
    return entry;
  }

  function triggerTouchdownSmoke(arg1, arg2) {
    const { scene, state } = resolveSceneAndState(arg1, arg2);
    if (!scene || !state) return;
    for (const side of [-1, 1]) {
      const smokeMat = new THREE.MeshBasicMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
      });
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 8), smokeMat);
      const cosY = Math.cos(state.yaw);
      const sinY = Math.sin(state.yaw);
      puff.position.set(
        state.x + side * 2.15 * cosY,
        Math.max(0.4, state.y - 1.3),
        state.z + side * 2.15 * sinY
      );
      scene.add(puff);
      activeSmokePuffs.push({
        mesh: puff,
        vy: 1.4 + Math.random() * 0.9,
        age: 0,
        maxAge: 2.4,
      });
    }
  }

  function updateEffects(dt) {
    for (let i = activeDrops.length - 1; i >= 0; i--) {
      const d = activeDrops[i];
      d.age += dt;
      d.vx *= 1 - Math.min(0.8, dt * 0.9);
      d.vz *= 1 - Math.min(0.8, dt * 0.9);
      d.vy = Math.max(-9.5, d.vy - 9.81 * 0.45 * dt);

      d.podGroup.position.x += d.vx * dt;
      d.podGroup.position.y = Math.max(0.5, d.podGroup.position.y + d.vy * dt);
      d.podGroup.position.z += d.vz * dt;

      const chuteScale = THREE.MathUtils.clamp(d.age * 1.4, 0.15, 1.0);
      d.chute.scale.setScalar(chuteScale);

      d.mist.scale.setScalar(1 + d.age * 3.2);
      d.mist.material.opacity = Math.max(0, 0.55 - d.age * 0.18);

      if (d.age >= d.maxAge) {
        d.podGroup.parent?.remove(d.podGroup);
        d.mist.parent?.remove(d.mist);
        activeDrops.splice(i, 1);
      }
    }

    for (let i = activeSmokePuffs.length - 1; i >= 0; i--) {
      const s = activeSmokePuffs[i];
      s.age += dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.scale.setScalar(1 + s.age * 2.2);
      s.mesh.material.opacity = Math.max(0, 0.62 * (1 - s.age / s.maxAge));
      if (s.age >= s.maxAge) {
        s.mesh.parent?.remove(s.mesh);
        activeSmokePuffs.splice(i, 1);
      }
    }
  }

  return {
    rootGroup,
    setExteriorVisible,
    updateAircraftVisuals,
    spawnRescueDrop,
    triggerTouchdownSmoke,
    updateEffects,
  };
}

// ============================================================================
// Framed 3D Cockpit + 6 Backlit Recessed Analog/Digital Gauges
// ============================================================================

function createGaugeCanvas(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { canvas, ctx, texture };
}

function drawDialBase(ctx, size, title) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.46;

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = '#09111a';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title, cx, cy - r * 0.46);
}

function drawNeedle(ctx, cx, cy, angleRad, length, color = '#f8fafc', width = 4) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.lineTo(0, -length);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, Math.PI * 2);
  ctx.fill();
}

export function buildFramed3DCockpit(camera) {
  const cockpitGroup = new THREE.Group();
  if (camera) {
    camera.add(cockpitGroup);
  }

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x16202c,
    metalness: 0.62,
    roughness: 0.42,
  });
  const dashMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.35,
    roughness: 0.68,
  });
  const trimSilverMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.72,
    roughness: 0.28,
  });
  const amberAccentMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.3,
    roughness: 0.4,
  });

  // 1. Wrap-around Canopy Bow & Thin Far-Side Slate-Titanium A-Pillars
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x1a2430,
    metalness: 0.58,
    roughness: 0.45,
  });

  const topBow = new THREE.Mesh(
    new THREE.TorusGeometry(0.54, 0.014, 8, 32, Math.PI),
    pillarMat
  );
  topBow.position.set(0, 0.14, -0.52);
  topBow.scale.set(1.16, 0.62, 1.0);
  cockpitGroup.add(topBow);

  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.56, 10), pillarMat);
    pillar.position.set(side * 0.48, 0.06, -0.52);
    pillar.rotation.z = side * 0.24;
    pillar.rotation.x = 0.22;
    cockpitGroup.add(pillar);

    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.85), pillarMat);
    sill.position.set(side * 0.48, -0.18, -0.24);
    cockpitGroup.add(sill);
  }

  // 2. Glareshield (top edge at y=-0.055) & Compact Matte Magnetic Wet-Compass Pod at Top Arch
  const glareshield = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.024, 0.20), dashMat);
  glareshield.position.set(0, -0.067, -0.58);
  cockpitGroup.add(glareshield);

  const compassPod = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.034, 14), dashMat);
  compassPod.position.set(0, 0.39, -0.5);
  cockpitGroup.add(compassPod);

  const compassSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0x0f172a })
  );
  compassSphere.position.set(0, 0.385, -0.48);
  cockpitGroup.add(compassSphere);

  // 3. Main Instrument Panel (compact, opens upper 62% windshield while clearing bottom 84px HUD)
  const panelGroup = new THREE.Group();
  panelGroup.position.set(0, -0.145, -0.62);
  panelGroup.rotation.x = -0.12;
  cockpitGroup.add(panelGroup);

  const panelPlate = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.22, 0.04), dashMat);
  panelGroup.add(panelPlate);

  // 4. Side Throttle Quadrant (left)
  const throttleBase = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.28), dashMat);
  throttleBase.position.set(-0.36, -0.28, -0.42);
  cockpitGroup.add(throttleBase);

  const throttleLeverPivot = new THREE.Group();
  throttleLeverPivot.position.set(-0.36, -0.21, -0.42);
  cockpitGroup.add(throttleLeverPivot);
  const leverArm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.11, 8), trimSilverMat);
  leverArm.position.set(0, 0.055, 0);
  throttleLeverPivot.add(leverArm);
  const leverKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 12), amberAccentMat);
  leverKnob.rotation.z = Math.PI / 2;
  leverKnob.position.set(0, 0.11, 0);
  throttleLeverPivot.add(leverKnob);

  // 5. Visible Nose Cowling & Twin Boom Prop Discs Ahead
  const noseCowling = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 1.35, 18), trimSilverMat);
  noseCowling.rotation.x = Math.PI / 2;
  noseCowling.position.set(0, -0.38, -1.35);
  noseCowling.scale.set(1.15, 0.6, 1.0);
  cockpitGroup.add(noseCowling);

  const cockpitPropDiscs = [];
  for (const side of [-1, 1]) {
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.45, 24),
      new THREE.MeshBasicMaterial({
        color: 0xcbd5e1,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    disc.position.set(side * 0.92, -0.18, -1.65);
    cockpitGroup.add(disc);
    cockpitPropDiscs.push(disc);
  }

  // 6. Six Large Backlit 3D Recessed Gauges (compact 0.72 scale, 0.125 rowGap)
  const gaugeSpecs = [
    { key: 'ias', x: -0.21, y: 0.062, title: 'IAS KT' },
    { key: 'adi', x: 0.0, y: 0.062, title: 'ADI' },
    { key: 'alt', x: 0.21, y: 0.062, title: 'ALT M' },
    { key: 'trq', x: -0.21, y: -0.063, title: 'TRQ %' },
    { key: 'hsi', x: 0.0, y: -0.063, title: 'HSI/ILS' },
    { key: 'fuel', x: 0.21, y: -0.063, title: 'FUEL/G' },
  ];

  const gauges = {};
  const bezelGeo = new THREE.TorusGeometry(0.049, 0.0055, 8, 24);
  const faceGeo = new THREE.CircleGeometry(0.047, 24);

  for (const spec of gaugeSpecs) {
    const { canvas, ctx, texture } = createGaugeCanvas(256);
    const faceMat = new THREE.MeshBasicMaterial({ map: texture });
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.position.set(spec.x, spec.y, 0.022);
    panelGroup.add(faceMesh);

    const bezel = new THREE.Mesh(bezelGeo, trimSilverMat);
    bezel.position.set(spec.x, spec.y, 0.024);
    panelGroup.add(bezel);

    gauges[spec.key] = { canvas, ctx, texture, title: spec.title };
  }

  function setCockpitVisible(visible) {
    cockpitGroup.visible = Boolean(visible);
  }

  function updateCockpitInstruments(state, ilsInfo = null, elapsedSec = 0) {
    if (!state) return;

    // Throttle lever tilt
    throttleLeverPivot.rotation.x = THREE.MathUtils.lerp(0.45, -0.48, state.throttle ?? 0.5);

    // Subtle prop blur shimmer
    for (const d of cockpitPropDiscs) {
      d.material.opacity = 0.09 + 0.05 * Math.sin(elapsedSec * 32) + (state.throttle || 0) * 0.09;
    }

    const size = 256;
    const cx = 128;
    const cy = 128;

    // 1. IAS Gauge
    {
      const g = gauges.ias;
      drawDialBase(g.ctx, size, g.title);
      g.ctx.strokeStyle = '#22c55e';
      g.ctx.lineWidth = 8;
      g.ctx.beginPath();
      g.ctx.arc(cx, cy, 98, -Math.PI * 0.5, Math.PI * 0.45);
      g.ctx.stroke();

      g.ctx.strokeStyle = '#ef4444';
      g.ctx.beginPath();
      g.ctx.arc(cx, cy, 98, Math.PI * 0.6, Math.PI * 0.9);
      g.ctx.stroke();

      const kt = THREE.MathUtils.clamp(state.speedKt || 0, 0, 260);
      const ang = -Math.PI * 0.75 + (kt / 260) * Math.PI * 1.5;
      drawNeedle(g.ctx, cx, cy, ang, 86, '#f8fafc', 5);
      g.ctx.fillStyle = '#38bdf8';
      g.ctx.font = 'bold 22px monospace';
      g.ctx.textAlign = 'center';
      g.ctx.fillText(`${Math.round(kt)}`, cx, cy + 54);
      g.texture.needsUpdate = true;
    }

    // 2. ADI Artificial Horizon
    {
      const g = gauges.adi;
      const ctx = g.ctx;
      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 114, 0, Math.PI * 2);
      ctx.clip();

      ctx.translate(cx, cy);
      ctx.rotate(state.roll || 0);
      const pitchPx = THREE.MathUtils.clamp((state.pitch || 0) * 160, -85, 85);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(-160, -180 + pitchPx, 320, 180);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-160, pitchPx, 320, 180);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-140, pitchPx);
      ctx.lineTo(140, pitchPx);
      ctx.stroke();
      ctx.restore();

      // Fixed yellow aircraft symbol
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx - 44, cy);
      ctx.lineTo(cx - 14, cy);
      ctx.lineTo(cx, cy + 12);
      ctx.lineTo(cx + 14, cy);
      ctx.lineTo(cx + 44, cy);
      ctx.stroke();

      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, 114, 0, Math.PI * 2);
      ctx.stroke();
      g.texture.needsUpdate = true;
    }

    // 3. Altimeter
    {
      const g = gauges.alt;
      drawDialBase(g.ctx, size, g.title);
      const alt = Math.max(0, state.altitudeM ?? state.y ?? 0);
      const ang100 = ((alt % 1000) / 1000) * Math.PI * 2;
      const ang1000 = ((alt % 10000) / 10000) * Math.PI * 2;
      drawNeedle(g.ctx, cx, cy, ang1000, 58, '#f59e0b', 6);
      drawNeedle(g.ctx, cx, cy, ang100, 90, '#f8fafc', 4);
      g.ctx.fillStyle = '#e2e8f0';
      g.ctx.font = 'bold 20px monospace';
      g.ctx.textAlign = 'center';
      g.ctx.fillText(`${Math.round(alt)}m`, cx, cy + 56);
      g.texture.needsUpdate = true;
    }

    // 4. Torque / RPM
    {
      const g = gauges.trq;
      drawDialBase(g.ctx, size, g.title);
      const trq = Math.round((state.throttle || 0) * (state.wep ? 115 : 100));
      const ang = -Math.PI * 0.75 + (THREE.MathUtils.clamp(trq, 0, 120) / 120) * Math.PI * 1.5;
      drawNeedle(g.ctx, cx, cy, ang, 86, state.wep ? '#f59e0b' : '#38bdf8', 5);
      g.ctx.fillStyle = state.wep ? '#fbbf24' : '#e2e8f0';
      g.ctx.font = 'bold 22px monospace';
      g.ctx.textAlign = 'center';
      g.ctx.fillText(state.wep ? 'WEP' : `${trq}%`, cx, cy + 54);
      g.texture.needsUpdate = true;
    }

    // 5. HSI + ILS Localizer & Glideslope
    {
      const g = gauges.hsi;
      drawDialBase(g.ctx, size, g.title);
      const hdgDeg = Math.round(((state.yaw || 0) * RAD_TO_DEG + 360) % 360);
      g.ctx.fillStyle = '#38bdf8';
      g.ctx.font = 'bold 22px monospace';
      g.ctx.textAlign = 'center';
      g.ctx.fillText(`HDG ${String(hdgDeg).padStart(3, '0')}`, cx, cy + 72);

      // ILS crosshairs
      const loc = THREE.MathUtils.clamp(ilsInfo?.locDeviation ?? 0, -1, 1);
      const gs = THREE.MathUtils.clamp(ilsInfo?.gsDeviation ?? 0, -1, 1);
      const ilsActive = Boolean(ilsInfo?.active);

      g.ctx.strokeStyle = ilsActive ? '#e879f9' : '#475569';
      g.ctx.lineWidth = 4;
      // Localizer vertical bar
      g.ctx.beginPath();
      g.ctx.moveTo(cx + loc * 55, cy - 52);
      g.ctx.lineTo(cx + loc * 55, cy + 44);
      g.ctx.stroke();
      // Glideslope horizontal bar
      g.ctx.beginPath();
      g.ctx.moveTo(cx - 52, cy + gs * 44);
      g.ctx.lineTo(cx + 52, cy + gs * 44);
      g.ctx.stroke();
      g.texture.needsUpdate = true;
    }

    // 6. Fuel / G-Load + Annunciators
    {
      const g = gauges.fuel;
      drawDialBase(g.ctx, size, g.title);
      const fuel = THREE.MathUtils.clamp(state.fuelPct ?? 0, 0, 100);
      const ang = -Math.PI * 0.75 + (fuel / 100) * Math.PI * 1.5;
      drawNeedle(g.ctx, cx, cy, ang, 82, fuel < 20 ? '#ef4444' : '#22c55e', 5);

      g.ctx.fillStyle = state.stallWarn ? '#ef4444' : '#e2e8f0';
      g.ctx.font = 'bold 18px monospace';
      g.ctx.textAlign = 'center';
      g.ctx.fillText(
        state.stallWarn ? 'STALL' : `${Math.round(fuel)}% ${(state.gLoad ?? 1).toFixed(1)}G`,
        cx,
        cy + 56
      );
      g.texture.needsUpdate = true;
    }
  }

  return {
    cockpitGroup,
    setCockpitVisible,
    updateCockpitInstruments,
  };
}
