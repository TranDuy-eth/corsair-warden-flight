import * as THREE from '../vendor/three.module.min.js';
import { getTerrainElevation } from './terrain-ocean.js';

export const WEATHER_PRESETS = {
  golden_fjord: {
    key: 'golden_fjord',
    label: 'Golden Fjord',
    sunElevationDeg: 18,
    sunAzimuthDeg: 215,
    sunColor: new THREE.Color(1.0, 0.88, 0.68),
    sunIntensity: 3.1,
    hemiSkyColor: new THREE.Color(0.58, 0.74, 0.92),
    hemiGroundColor: new THREE.Color(0.18, 0.20, 0.22),
    hemiIntensity: 0.9,
    zenithColor: new THREE.Color(0.16, 0.36, 0.66),
    horizonColor: new THREE.Color(0.84, 0.72, 0.56),
    fogDensity: 0.000095,
    cloudCoverage: 0.48,
    cloudDensity: 0.85,
    cloudDarkness: 0.18,
    rainIntensity: 0.0,
    windSpeed: 12.0
  },
  dusk_ils: {
    key: 'dusk_ils',
    label: 'Dusk ILS',
    sunElevationDeg: 5.5,
    sunAzimuthDeg: 245,
    sunColor: new THREE.Color(1.0, 0.62, 0.36),
    sunIntensity: 2.3,
    hemiSkyColor: new THREE.Color(0.32, 0.42, 0.64),
    hemiGroundColor: new THREE.Color(0.09, 0.10, 0.14),
    hemiIntensity: 0.7,
    zenithColor: new THREE.Color(0.08, 0.16, 0.38),
    horizonColor: new THREE.Color(0.68, 0.44, 0.34),
    fogDensity: 0.00015,
    cloudCoverage: 0.58,
    cloudDensity: 0.95,
    cloudDarkness: 0.35,
    rainIntensity: 0.0,
    windSpeed: 16.0
  },
  alpine_storm: {
    key: 'alpine_storm',
    label: 'Alpine Storm',
    sunElevationDeg: 24,
    sunAzimuthDeg: 185,
    sunColor: new THREE.Color(0.72, 0.78, 0.86),
    sunIntensity: 1.5,
    hemiSkyColor: new THREE.Color(0.34, 0.40, 0.48),
    hemiGroundColor: new THREE.Color(0.12, 0.14, 0.16),
    hemiIntensity: 0.9,
    zenithColor: new THREE.Color(0.16, 0.21, 0.29),
    horizonColor: new THREE.Color(0.36, 0.42, 0.48),
    fogDensity: 0.00028,
    cloudCoverage: 0.78,
    cloudDensity: 1.25,
    cloudDarkness: 0.52,
    rainIntensity: 1.0,
    windSpeed: 28.0
  },
  clear_harbor: {
    key: 'clear_harbor',
    label: 'Clear Harbor',
    sunElevationDeg: 38,
    sunAzimuthDeg: 165,
    sunColor: new THREE.Color(1.0, 0.97, 0.92),
    sunIntensity: 3.4,
    hemiSkyColor: new THREE.Color(0.52, 0.76, 0.98),
    hemiGroundColor: new THREE.Color(0.18, 0.24, 0.26),
    hemiIntensity: 0.95,
    zenithColor: new THREE.Color(0.10, 0.34, 0.68),
    horizonColor: new THREE.Color(0.62, 0.78, 0.92),
    fogDensity: 0.000075,
    cloudCoverage: 0.32,
    cloudDensity: 0.75,
    cloudDarkness: 0.10,
    rainIntensity: 0.0,
    windSpeed: 8.0
  }
};

function sunDirFromAngles(elevDeg, azimDeg, out = new THREE.Vector3()) {
  const elev = THREE.MathUtils.degToRad(elevDeg);
  const azim = THREE.MathUtils.degToRad(azimDeg);
  const cosE = Math.cos(elev);
  return out.set(
    Math.sin(azim) * cosE,
    Math.sin(elev),
    -Math.cos(azim) * cosE
  ).normalize();
}

function createSkyDomeMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.5, 0.3, -0.8).normalize() },
      uSunColor: { value: new THREE.Color(1.0, 0.88, 0.68) },
      uZenithColor: { value: new THREE.Color(0.16, 0.36, 0.66) },
      uHorizonColor: { value: new THREE.Color(0.84, 0.72, 0.56) }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vec4 clipPos = projectionMatrix * viewMatrix * wp;
        // Pin sky dome to far plane (z = w * 0.99999) so it never clips regardless of camera.far
        gl_Position = vec4(clipPos.xy, clipPos.w * 0.99999, clipPos.w);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      varying vec3 vWorldDir;

      void main() {
        vec3 dir = normalize(vWorldDir);
        float y = clamp(dir.y, 0.0, 1.0);

        // Rayleigh zenith-to-horizon scattering
        vec3 sky = mix(uHorizonColor, uZenithColor, pow(y, 0.52));

        // Subtle below-horizon darkening
        if (dir.y < 0.0) {
          sky = mix(uHorizonColor, uHorizonColor * 0.48, clamp(-dir.y * 4.0, 0.0, 1.0));
        }

        // Mie forward scattering & aureole
        float mu = max(dot(dir, normalize(uSunDir)), 0.0);
        float mieWide = pow(mu, 6.0) * 0.32;
        float mieAureole = pow(mu, 72.0) * 0.75;
        sky += uSunColor * (mieWide + mieAureole);

        // 0.53 deg apparent solar disc
        float sunDisc = smoothstep(0.99993, 0.999985, mu);
        sky += uSunColor * sunDisc * 9.0;

        gl_FragColor = vec4(max(sky, vec3(0.0)), 1.0);
      }
    `
  });
}

function createVolumetricCloudMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.5, 0.3, -0.8).normalize() },
      uSunColor: { value: new THREE.Color(1.0, 0.88, 0.68) },
      uHorizonColor: { value: new THREE.Color(0.76, 0.73, 0.68) },
      uZenithColor: { value: new THREE.Color(0.14, 0.31, 0.58) },
      uCoverage: { value: 0.48 },
      uDensity: { value: 0.85 },
      uDarkness: { value: 0.18 },
      uWindSpeed: { value: 12.0 }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uZenithColor;
      uniform float uCoverage;
      uniform float uDensity;
      uniform float uDarkness;
      uniform float uWindSpeed;

      varying vec3 vWorldPos;

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
              mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
              mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }

      float cloudFBM(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise3(p);
          p = p * 2.07 + vec3(13.1, 7.7, 5.3);
          a *= 0.5;
        }
        return v;
      }

      float sampleCloudDensity(vec3 wp) {
        // Bounded altitude slab 550m - 1100m
        float hNorm = clamp((wp.y - 550.0) / 550.0, 0.0, 1.0);
        // Flat base, billowy anvil/cumulus top profile
        float vertProfile = smoothstep(0.0, 0.18, hNorm) * (1.0 - smoothstep(0.55, 1.0, hNorm));
        if (vertProfile <= 0.001) return 0.0;

        vec3 windOffset = vec3(uTime * uWindSpeed * 0.45, 0.0, uTime * uWindSpeed * 0.18);
        vec3 q = (wp + windOffset) * 0.00072;
        float base = cloudFBM(q);
        float erode = noise3(q * 3.4 + vec3(0.0, uTime * 0.02, 0.0));
        float shaped = base - (1.0 - erode) * 0.24;

        float threshold = 1.0 - uCoverage;
        float d = smoothstep(threshold, threshold + 0.34, shaped) * vertProfile;
        return d * uDensity;
      }

      void main() {
        vec3 ro = cameraPosition;
        vec3 rayVec = vWorldPos - ro;
        float maxBoxDist = length(rayVec);
        vec3 rd = rayVec / max(maxBoxDist, 0.0001);

        // Intersect ray with y in [550, 1100]
        float invDy = abs(rd.y) > 0.0001 ? 1.0 / rd.y : 1e6;
        float t0 = (550.0 - ro.y) * invDy;
        float t1 = (1100.0 - ro.y) * invDy;
        float tNear = max(0.0, min(t0, t1));
        float tFar = min(maxBoxDist, max(t0, t1));
        if (abs(rd.y) <= 0.0001) {
          if (ro.y >= 550.0 && ro.y <= 1100.0) {
            tNear = 0.0;
            tFar = min(maxBoxDist, 9500.0);
          } else {
            discard;
          }
        }
        tFar = min(tFar, 9800.0);
        if (tFar <= tNear) discard;

        const int STEPS = 8;
        float span = min(tFar - tNear, 4200.0);
        float dt = span / float(STEPS);
        float jitter = hash31(vWorldPos * 0.05 + uTime) * dt;

        vec3 L = normalize(uSunDir);
        float cosTheta = dot(rd, L);
        // Henyey-Greenstein silver-lining forward scatter
        float hg = 0.25 + 0.75 * pow(clamp(cosTheta * 0.5 + 0.5, 0.0, 1.0), 6.0);

        float transmittance = 1.0;
        vec3 accumLight = vec3(0.0);

        for (int i = 0; i < STEPS; i++) {
          float t = tNear + jitter + float(i) * dt;
          if (t > tFar) break;
          vec3 p = ro + rd * t;

          float dens = sampleCloudDensity(p);
          if (dens > 0.004) {
            // 1-step directional light occlusion toward sun
            float sunDens = sampleCloudDensity(p + L * 140.0);
            float lightEnergy = exp(-sunDens * (1.8 + uDarkness * 2.0));
            float powder = 1.0 - exp(-dens * 3.0);

            vec3 litCol = mix(uHorizonColor * 0.55, uSunColor * (1.05 + hg * 0.65), lightEnergy * powder);
            vec3 ambientCol = mix(uHorizonColor, uZenithColor, 0.35) * (0.55 - uDarkness * 0.25);
            vec3 sampleCol = litCol + ambientCol;

            float stepAlpha = 1.0 - exp(-dens * dt * 0.0028);
            accumLight += transmittance * sampleCol * stepAlpha;
            transmittance *= (1.0 - stepAlpha);
            if (transmittance < 0.03) break;
          }
        }

        float alpha = clamp(1.0 - transmittance, 0.0, 1.0);
        if (alpha < 0.005) discard;

        // Smooth aerial fade at far distance so zero box seam appears
        float distFade = 1.0 - smoothstep(4000.0, 8800.0, tNear);
        alpha *= distFade;
        vec3 cloudCol = accumLight / max(1.0 - transmittance, 0.001);
        vec3 finalCol = max(vec3(0.0), mix(uHorizonColor, cloudCol, distFade));

        gl_FragColor = vec4(finalCol, clamp(alpha, 0.0, 1.0));
      }
    `
  });
}

export function createAtmosphereAndClouds(scene, renderer) {
  const sunDir = new THREE.Vector3();
  let currentPreset = WEATHER_PRESETS.golden_fjord;

  // FogExp2 matched to horizon inscatter
  const fog = new THREE.FogExp2(currentPreset.horizonColor.getHex(), currentPreset.fogDensity);
  scene.fog = fog;

  // Sky Dome (7500m radius, pinned to far plane, rendered first)
  const skyGeo = new THREE.SphereGeometry(7500, 48, 32);
  const skyMat = createSkyDomeMaterial();
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.frustumCulled = false;
  skyDome.renderOrder = -100;
  scene.add(skyDome);

  // Bounded Volumetric Cloud Deck (550m - 1100m, well inside camera.far)
  const cloudGeo = new THREE.BoxGeometry(14000, 550, 14000);
  const cloudMat = createVolumetricCloudMaterial();
  const cloudDeck = new THREE.Mesh(cloudGeo, cloudMat);
  cloudDeck.position.set(0, 825, 0);
  cloudDeck.frustumCulled = false;
  cloudDeck.renderOrder = 2;
  scene.add(cloudDeck);

  // Directional Sun Light with crisp shadow frustum following aircraft
  const sunLight = new THREE.DirectionalLight(currentPreset.sunColor, currentPreset.sunIntensity);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 20;
  sunLight.shadow.camera.far = 1400;
  const d = 260;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Hemisphere Fill Light
  const hemiLight = new THREE.HemisphereLight(
    currentPreset.hemiSkyColor,
    currentPreset.hemiGroundColor,
    currentPreset.hemiIntensity
  );
  scene.add(hemiLight);

  // Rain Streaks (LineSegments) for alpine_storm
  const rainCount = 900;
  const rainPositions = new Float32Array(rainCount * 6);
  const rainOffsets = [];
  for (let i = 0; i < rainCount; i++) {
    rainOffsets.push({
      x: (Math.random() - 0.5) * 160,
      y: (Math.random() - 0.5) * 90,
      z: (Math.random() - 0.5) * 160,
      speed: 45 + Math.random() * 25
    });
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xcbd5e1,
    transparent: true,
    opacity: 0.38
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  rainLines.visible = false;
  scene.add(rainLines);

  // Distress Flare & Rising Smoke Column at (-680, elev, -1450)
  const flareX = -680;
  const flareZ = -1450;
  const flareY = getTerrainElevation(flareX, flareZ);

  const flareCore = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xff5a1f })
  );
  flareCore.position.set(flareX + 4, flareY + 1.0, flareZ + 2);
  scene.add(flareCore);

  const flareHalo = new THREE.Mesh(
    new THREE.SphereGeometry(3.8, 12, 12),
    new THREE.MeshBasicMaterial({
      color: 0xff7b29,
      transparent: true,
      opacity: 0.38,
      depthWrite: false
    })
  );
  flareHalo.position.copy(flareCore.position);
  scene.add(flareHalo);

  const flareLight = new THREE.PointLight(0xff5500, 18, 95, 1.5);
  flareLight.position.set(flareX + 4, flareY + 3.0, flareZ + 2);
  scene.add(flareLight);

  // Rising smoke column (48 particles)
  const smokeCount = 48;
  const smokePos = new Float32Array(smokeCount * 3);
  const smokeState = [];
  for (let i = 0; i < smokeCount; i++) {
    smokeState.push({
      age: (i / smokeCount) * 8.0,
      life: 8.0,
      driftX: (Math.random() - 0.5) * 1.4,
      driftZ: (Math.random() - 0.5) * 1.4
    });
  }
  const smokeGeo = new THREE.BufferGeometry();
  smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));
  const smokeMat = new THREE.PointsMaterial({
    color: 0xe2e8f0,
    size: 7.5,
    transparent: true,
    opacity: 0.42,
    depthWrite: false
  });
  const smokePoints = new THREE.Points(smokeGeo, smokeMat);
  smokePoints.frustumCulled = false;
  scene.add(smokePoints);

  // PMREMGenerator sky IBL
  const pmrem = renderer ? new THREE.PMREMGenerator(renderer) : null;
  if (pmrem) pmrem.compileEquirectangularShader();
  const iblScene = new THREE.Scene();
  const iblSky = new THREE.Mesh(
    new THREE.SphereGeometry(50, 24, 16),
    skyMat
  );
  iblScene.add(iblSky);
  let currentEnvRT = null;

  function refreshPMREM() {
    if (!pmrem) return;
    if (currentEnvRT) currentEnvRT.dispose();
    currentEnvRT = pmrem.fromScene(iblScene, 0.02);
    scene.environment = currentEnvRT.texture;
  }

  function setWeatherPreset(key) {
    const preset = WEATHER_PRESETS[key] || WEATHER_PRESETS.golden_fjord;
    currentPreset = preset;

    sunDirFromAngles(preset.sunElevationDeg, preset.sunAzimuthDeg, sunDir);

    skyMat.uniforms.uSunDir.value.copy(sunDir);
    skyMat.uniforms.uSunColor.value.copy(preset.sunColor);
    skyMat.uniforms.uZenithColor.value.copy(preset.zenithColor);
    skyMat.uniforms.uHorizonColor.value.copy(preset.horizonColor);

    cloudMat.uniforms.uSunDir.value.copy(sunDir);
    cloudMat.uniforms.uSunColor.value.copy(preset.sunColor);
    cloudMat.uniforms.uHorizonColor.value.copy(preset.horizonColor);
    cloudMat.uniforms.uZenithColor.value.copy(preset.zenithColor);
    cloudMat.uniforms.uCoverage.value = preset.cloudCoverage;
    cloudMat.uniforms.uDensity.value = preset.cloudDensity;
    cloudMat.uniforms.uDarkness.value = preset.cloudDarkness;
    cloudMat.uniforms.uWindSpeed.value = preset.windSpeed;

    sunLight.color.copy(preset.sunColor);
    sunLight.intensity = preset.sunIntensity;
    hemiLight.color.copy(preset.hemiSkyColor);
    hemiLight.groundColor.copy(preset.hemiGroundColor);
    hemiLight.intensity = preset.hemiIntensity;

    fog.color.copy(preset.horizonColor);
    fog.density = preset.fogDensity;

    rainLines.visible = preset.rainIntensity > 0.01;
    refreshPMREM();
  }

  setWeatherPreset('golden_fjord');

  function updateAtmosphere(dt, elapsedSec, aircraftPos, cameraPos) {
    const safeDt = Math.min(dt || 0.016, 0.1);
    cloudMat.uniforms.uTime.value = elapsedSec;

    // Keep sky dome & cloud deck centered horizontally around camera
    if (cameraPos) {
      skyDome.position.copy(cameraPos);
      cloudDeck.position.set(cameraPos.x, 825, cameraPos.z);
    }

    // Keep directional sun shadow frustum centered on aircraft
    const focus = aircraftPos || cameraPos || new THREE.Vector3(0, 8, 0);
    sunLight.target.position.copy(focus);
    sunLight.position.copy(focus).addScaledVector(sunDir, 650);
    sunLight.target.updateMatrixWorld();

    // Update rain streaks in alpine_storm
    if (rainLines.visible && cameraPos) {
      const posArr = rainGeo.attributes.position.array;
      const windX = currentPreset.windSpeed * 0.35;
      for (let i = 0; i < rainCount; i++) {
        const r = rainOffsets[i];
        r.y -= r.speed * safeDt;
        r.x += windX * safeDt;
        if (r.y < -45) r.y += 90;
        if (r.x > 80) r.x -= 160;

        const wx = cameraPos.x + r.x;
        const wy = cameraPos.y + r.y;
        const wz = cameraPos.z + r.z;
        const idx = i * 6;
        posArr[idx] = wx;
        posArr[idx + 1] = wy;
        posArr[idx + 2] = wz;
        posArr[idx + 3] = wx - windX * 0.05;
        posArr[idx + 4] = wy + 2.4;
        posArr[idx + 5] = wz;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    // Pulse distress flare & animate rising smoke column
    const pulse = 0.85 + Math.sin(elapsedSec * 13.0) * 0.25 + Math.cos(elapsedSec * 23.0) * 0.12;
    flareLight.intensity = 16.0 * pulse;
    flareHalo.scale.setScalar(0.9 + pulse * 0.35);

    const sArr = smokeGeo.attributes.position.array;
    for (let i = 0; i < smokeCount; i++) {
      const s = smokeState[i];
      s.age += safeDt;
      if (s.age >= s.life) s.age -= s.life;
      const t = s.age;
      const idx = i * 3;
      sArr[idx] = flareX + 4 + s.driftX * t + currentPreset.windSpeed * 0.12 * t + Math.sin(elapsedSec * 1.5 + i) * 1.2;
      sArr[idx + 1] = flareY + 1.5 + t * 14.5;
      sArr[idx + 2] = flareZ + 2 + s.driftZ * t + Math.cos(elapsedSec * 1.2 + i) * 1.2;
    }
    smokeGeo.attributes.position.needsUpdate = true;
  }

  return {
    sunDir,
    get currentPreset() {
      return currentPreset;
    },
    setWeatherPreset,
    updateAtmosphere
  };
}
