import * as THREE from '../vendor/three.module.min.js';

export const RUNWAYS = [
  { id: 'RWY36', name: 'Fjord Main RWY 36/18', x: 0, y: 8.0, z: 0, len: 900, width: 46, headingDeg: 0, axis: 'Z' },
  { id: 'RWY09', name: 'Harbor Island RWY 09/27', x: 1800, y: 7.5, z: -1600, len: 780, width: 44, headingDeg: 90, axis: 'X' }
];

// --- Deterministic Fast 2D Value/Gradient Noise & Ridged Multifractal ---
function hash2(ix, iz) {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function noise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = smoothstep(x - ix);
  const fz = smoothstep(z - iz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return lerp(lerp(a, b, fx), lerp(c, d, fx), fz) * 2 - 1;
}

function ridgedFBM(x, z, octaves = 5) {
  let sum = 0;
  let amp = 0.52;
  let freq = 1.0;
  let weight = 1.0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    // Slight domain rotation per octave to break grid alignment
    const rx = x * freq * 0.866 - z * freq * 0.5;
    const rz = x * freq * 0.5 + z * freq * 0.866;
    let n = 1.0 - Math.abs(noise2D(rx, rz));
    n = Math.pow(n, 2.2) * weight;
    weight = clamp(n * 2.1, 0.12, 1.0);
    sum += n * amp;
    norm += amp;
    amp *= 0.48;
    freq *= 2.07;
  }
  return sum / norm;
}

function smoothFBM(x, z, octaves = 3) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1.0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += noise2D(x * freq, z * freq) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return sum / norm;
}

// Runway terrace & 240m flared clear approach corridor blending
function applyRunwayTerrace(x, z, baseElev, rwy, halfW, halfL) {
  const dx = rwy.axis === 'Z' ? Math.abs(x - rwy.x) : Math.abs(z - rwy.z);
  const dz = rwy.axis === 'Z' ? Math.abs(z - rwy.z) : Math.abs(x - rwy.x);

  // Exact flat terrace inside halfW x halfL
  if (dx <= halfW && dz <= halfL) {
    return rwy.y;
  }

  // Smooth 240m flared clear approach corridor along runway ends
  const endOver = Math.max(0, dz - halfL);
  const flareHalfW = halfW + endOver * 0.38;
  const sideBlend = 110.0;
  const endBlend = 240.0;

  let wSide = 0;
  if (dx <= flareHalfW) {
    wSide = 1;
  } else if (dx < flareHalfW + sideBlend) {
    wSide = 1 - smoothstep((dx - flareHalfW) / sideBlend);
  }

  let wEnd = 0;
  if (dz <= halfL) {
    wEnd = 1;
  } else if (dz < halfL + endBlend) {
    wEnd = 1 - smoothstep((dz - halfL) / endBlend);
  }

  const w = wSide * wEnd;
  if (w <= 0) return baseElev;

  // In the 240m approach corridor, ensure terrain never rises above glideslope clearance
  const approachMax = rwy.y - 1.5 + endOver * 0.04;
  const target = dz > halfL ? Math.min(baseElev, approachMax) : rwy.y;
  return lerp(baseElev, target, w);
}

export function getTerrainElevation(x, z) {
  // Macro fjord channel meandering N-S around x ~ 420, branching east toward Harbor Island
  const meander = Math.sin(z * 0.0014) * 190 + Math.cos(z * 0.00055) * 140;
  const mainChannelDist = Math.abs(x - (430 + meander * 0.55));
  const eastBranchDist = Math.abs((z + 1150) - (x - 420) * 0.32 + Math.sin(x * 0.0022) * 120);
  const harborChannelDist = Math.hypot(x - 1250, z + 1500) * 0.55;

  const channelMask = Math.min(
    smoothstep(clamp((mainChannelDist - 170) / 360, 0, 1)),
    smoothstep(clamp((eastBranchDist - 130) / 320, 0, 1))
  );

  // Ridged Nordic granite/basalt massif
  const ridge = ridgedFBM(x * 0.00058 + 3.1, z * 0.00058 - 1.7, 5);
  const detail = ridgedFBM(x * 0.0021 - 5.4, z * 0.0021 + 2.8, 3);
  const macro = smoothFBM(x * 0.00022, z * 0.00022, 3);

  // Base mountain height with stratified rock ledges
  let h = (ridge * 540 + detail * 85 + macro * 130) - 95;
  // Stratification / glacial terraces
  const strata = Math.sin(h * 0.085) * 4.5 + Math.sin(h * 0.028) * 9.0;
  h += strata * clamp(h / 120, 0, 1);

  // Carve deep fjord channels underwater (< 0)
  const fjordDepth = -48.0 - 25.0 * (1.0 - channelMask);
  h = lerp(fjordDepth, h, channelMask);

  // Open fjord approach bay south of RWY36 (z > 490, |x| < 260) so RWY36 & fjord channel are unobstructed
  if (z > 470 && Math.abs(x) < 280) {
    const bayW = smoothstep(clamp((z - 470) / 180, 0, 1)) * smoothstep(clamp(1.0 - Math.abs(x) / 280, 0, 1));
    h = lerp(h, Math.min(h, -12.0), bayW * 0.88);
  }

  // Harbor Island basin around (1800, -1600) so RWY09 sits on a dramatic coastal island
  const distHarbor = Math.hypot(x - 1800, z + 1600);
  if (distHarbor < 980) {
    const islandPlateau = smoothstep(clamp(1.0 - (distHarbor - 420) / 480, 0, 1));
    h = lerp(h, Math.max(h * 0.35, 11.5), islandPlateau * 0.85);
  }
  // Water moat around Harbor Island except where landmass connects far NE
  if (harborChannelDist < 220 && distHarbor > 520) {
    const moatW = smoothstep(clamp(1.0 - harborChannelDist / 220, 0, 1));
    h = lerp(h, -26.0, moatW * 0.7);
  }

  // Coastal lighthouse rocky cape at (-360, -620)
  const distCape = Math.hypot(x + 360, z + 620);
  if (distCape < 180) {
    const capeW = smoothstep(clamp(1.0 - distCape / 180, 0, 1));
    h = lerp(h, 19.0, capeW);
  }

  // Alpine distress ridge camp plateau at (-680, -1450)
  const distCamp = Math.hypot(x + 680, z + 1450);
  if (distCamp < 420) {
    const ridgeBoost = smoothstep(clamp(1.0 - distCamp / 420, 0, 1));
    h = Math.max(h, lerp(h, 295.0, ridgeBoost));
    if (distCamp < 55) {
      const padW = smoothstep(clamp(1.0 - (distCamp - 22) / 33, 0, 1));
      h = lerp(h, 296.0, padW);
    }
  }

  // Bridge abutments at (420, -950) — ensure channel is water underneath & rocky shores on East/West
  const distBridgeZ = Math.abs(z + 950);
  if (distBridgeZ < 140) {
    const bx = x - 420;
    if (Math.abs(bx) < 130) {
      const chW = smoothstep(clamp(1.0 - Math.abs(bx) / 130, 0, 1)) * smoothstep(clamp(1.0 - distBridgeZ / 140, 0, 1));
      h = lerp(h, -24.0, chW);
    } else if (Math.abs(bx) >= 155 && Math.abs(bx) < 280) {
      const shoreW = smoothstep(clamp(1.0 - Math.abs(Math.abs(bx) - 210) / 70, 0, 1)) * smoothstep(clamp(1.0 - distBridgeZ / 140, 0, 1));
      h = lerp(h, 24.0, shoreW);
    }
  }

  // Runway A: RWY36 exact 8.0m terrace |x|<=34, |z|<=490 + 240m flared approach
  h = applyRunwayTerrace(x, z, h, RUNWAYS[0], 34, 490);
  // Runway B: RWY09 exact 7.5m terrace |z+1600|<=34, |x-1800|<=430 + 240m flared approach
  h = applyRunwayTerrace(x, z, h, RUNWAYS[1], 34, 430);

  return h;
}

export function getRunwaySurfaceInfo(x, z) {
  for (let i = 0; i < RUNWAYS.length; i++) {
    const rwy = RUNWAYS[i];
    const centerOffset = rwy.axis === 'Z' ? (x - rwy.x) : (z - rwy.z);
    const alongOffset = rwy.axis === 'Z' ? (z - rwy.z) : (x - rwy.x);
    const onRunway =
      Math.abs(centerOffset) <= rwy.width * 0.5 &&
      Math.abs(alongOffset) <= rwy.len * 0.5;
    if (onRunway) {
      return {
        onRunway: true,
        runway: rwy,
        elevation: rwy.y,
        centerOffset,
        alongOffset
      };
    }
  }
  return {
    onRunway: false,
    runway: null,
    elevation: getTerrainElevation(x, z),
    centerOffset: 0,
    alongOffset: 0
  };
}

// --- Procedural Canvas Textures ---
function createRunwayTexture(labelA, labelB) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 2048;
  const ctx = c.getContext('2d');

  // Weathered Nordic asphalt
  ctx.fillStyle = '#252930';
  ctx.fillRect(0, 0, 512, 2048);
  for (let i = 0; i < 6500; i++) {
    const gx = Math.random() * 512;
    const gy = Math.random() * 2048;
    const v = 30 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(gx, gy, 2, 3);
  }

  // Rubber skid marks near touchdown zones
  ctx.fillStyle = 'rgba(12, 14, 18, 0.35)';
  ctx.fillRect(190, 220, 132, 260);
  ctx.fillRect(190, 1568, 132, 260);

  // Edge stripes
  ctx.fillStyle = '#e5e9f0';
  ctx.fillRect(18, 16, 12, 2016);
  ctx.fillRect(482, 16, 12, 2016);

  // Threshold piano-key bars (both ends)
  for (let k = 0; k < 8; k++) {
    const x = 48 + k * 54;
    ctx.fillRect(x, 34, 28, 86);
    ctx.fillRect(x, 1928, 28, 86);
  }

  // Centerline dashes
  for (let y = 320; y < 1720; y += 92) {
    ctx.fillRect(249, y, 14, 48);
  }

  // Touchdown zone bars
  for (const ty of [290, 390, 1580, 1680]) {
    ctx.fillRect(130, ty, 36, 42);
    ctx.fillRect(346, ty, 36, 42);
  }

  // Runway numbers
  ctx.save();
  ctx.fillStyle = '#eef2f7';
  ctx.font = 'bold 84px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelA, 256, 200);
  ctx.translate(256, 1848);
  ctx.rotate(Math.PI);
  ctx.fillText(labelB, 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildTerrainHeightDataTexture(size = 256, worldSpan = 10000) {
  const data = new Uint8Array(size * size * 4);
  const half = worldSpan * 0.5;
  for (let j = 0; j < size; j++) {
    const z = -half + (j / (size - 1)) * worldSpan;
    for (let i = 0; i < size; i++) {
      const x = -half + (i / (size - 1)) * worldSpan;
      const elev = getTerrainElevation(x, z);
      // Encode [-80, 520] into [0, 255]
      const norm = clamp((elev + 80) / 600, 0, 1);
      const byteVal = Math.round(norm * 255);
      const idx = (j * size + i) * 4;
      data[idx] = byteVal;
      data[idx + 1] = byteVal;
      data[idx + 2] = byteVal;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createConiferGeometry() {
  const parts = [];
  const trunk = new THREE.CylinderGeometry(0.28, 0.45, 4.2, 6);
  trunk.translate(0, 2.1, 0);
  parts.push({ geo: trunk, color: new THREE.Color(0x3b2a1e) });

  const tiers = [
    { r: 2.5, h: 5.5, y: 5.2, col: 0x162b1c },
    { r: 2.0, h: 5.0, y: 8.2, col: 0x1c3624 },
    { r: 1.4, h: 4.5, y: 11.0, col: 0x22412c }
  ];
  for (const t of tiers) {
    const cone = new THREE.ConeGeometry(t.r, t.h, 7);
    cone.translate(0, t.y, 0);
    parts.push({ geo: cone, color: new THREE.Color(t.col) });
  }

  // Merge non-indexed attributes
  const positions = [];
  const normals = [];
  const colors = [];
  for (const p of parts) {
    const g = p.geo.toNonIndexed();
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      normals.push(norm.getX(i), norm.getY(i), norm.getZ(i));
      colors.push(p.color.r, p.color.g, p.color.b);
    }
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return merged;
}

function createTerrainMaterial() {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.04,
    flatShading: false
  });

  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 wp = modelMatrix * vec4(transformed, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;

        float hash12(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),
            mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        float triNoise(vec3 wp, vec3 n, float scale) {
          vec3 w = abs(n);
          w = pow(w, vec3(4.0));
          w /= max(w.x + w.y + w.z, 0.0001);
          float nx = vnoise(wp.zy * scale);
          float ny = vnoise(wp.xz * scale);
          float nz = vnoise(wp.xy * scale);
          return nx * w.x + ny * w.y + nz * w.z;
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 wn = normalize(vWorldNormal);
        float slopeY = clamp(wn.y, 0.0, 1.0);
        float h = vWorldPos.y;

        // Triplanar rock fracture & strata detail + dFdx/dFdy micro-ridge shading
        float detail1 = triNoise(vWorldPos, wn, 0.045);
        float detail2 = triNoise(vWorldPos, wn, 0.18);
        float strata = sin(h * 0.45 + detail1 * 3.4) * 0.5 + 0.5;
        vec3 dpdx = dFdx(vWorldPos);
        vec3 dpdy = dFdy(vWorldPos);
        float cliffCrease = clamp(length(cross(dpdx, dpdy)) * 0.025, 0.0, 0.25);

        // Palettes: wet dark basalt, muted Nordic pine-green moss, crisp granite, crisp snow
        vec3 wetBasalt = vec3(0.14, 0.16, 0.19) * (0.82 + 0.32 * detail2);
        vec3 heatherMoss = mix(vec3(0.14, 0.21, 0.15), vec3(0.17, 0.24, 0.17), detail1);
        vec3 alpineTundra = mix(vec3(0.20, 0.22, 0.20), vec3(0.26, 0.27, 0.25), detail1);
        vec3 graniteBase = vec3(0.18, 0.21, 0.24); // #2e353d
        vec3 graniteLit  = vec3(0.28, 0.31, 0.35); // #47505a
        vec3 graniteCliff = mix(graniteBase, graniteLit, strata * 0.55 + detail2 * 0.45) * (1.0 - cliffCrease * 0.65);
        vec3 snowColor = vec3(0.933, 0.957, 0.980); // #eef4fa

        // Coastal wet basalt zone (below 4.5m)
        float wetMask = 1.0 - smoothstep(1.2, 4.5, h);
        // Gentle lowland moss/heather ONLY below 110m
        float mossZone = smoothstep(2.5, 9.0, h) * (1.0 - smoothstep(75.0, 110.0, h));
        float gentleSlope = smoothstep(0.64, 0.80, slopeY);
        // Slope-gated alpine snow: ONLY on gentle high ridges (normal.y > 0.62), NEVER on sheer cliffs!
        float snowSlope = smoothstep(0.62, 0.74, slopeY);
        float snowAlt = smoothstep(225.0, 300.0, h + (detail1 - 0.5) * 32.0);
        float snowMask = snowSlope * snowAlt;

        vec3 col = mix(alpineTundra, heatherMoss, mossZone);
        col = mix(graniteCliff, col, gentleSlope);
        col = mix(col, wetBasalt, wetMask);
        col = mix(col, snowColor, snowMask);

        diffuseColor.rgb *= col;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float hRough = vWorldPos.y;
        float wetR = 1.0 - smoothstep(0.5, 3.8, hRough);
        roughnessFactor = mix(0.90, 0.28, wetR);`
      );
  };

  return mat;
}

function createSpectralOceanMaterial(heightTex, worldSpan = 10000) {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.55, 0.35, -0.75).normalize() },
    uSunColor: { value: new THREE.Color(1.0, 0.92, 0.78) },
    uSkyHorizon: { value: new THREE.Color(0.62, 0.74, 0.86) },
    uSkyZenith: { value: new THREE.Color(0.18, 0.34, 0.56) },
    uFogColor: { value: new THREE.Color(0.62, 0.74, 0.86) },
    uFogDensity: { value: 0.00011 },
    uHeightTex: { value: heightTex },
    uWorldSpan: { value: worldSpan }
  };

  const vertexShader = /* glsl */ `
    uniform float uTime;
    varying vec3 vWorldPos;
    varying float vWaveHeight;
    varying float vJacobian;

    // 6-cascade incommensurate directional gravity-capillary waves
    vec3 evalCascade(vec2 p, vec2 dir, float wl, float amp, float speed, float steep, inout vec2 dH, inout float jac) {
      float k = 6.2831853 / wl;
      float phase = k * dot(dir, p) - speed * uTime;
      float s = sin(phase);
      float c = cos(phase);
      float q = steep / (k * amp * 6.0);
      dH += dir * (k * amp * c);
      jac -= q * k * amp * s;
      return vec3(dir.x * q * amp * c, amp * s, dir.y * q * amp * c);
    }

    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vec2 p = wp.xz;
      float dist = length(p);
      // Distance attenuation to prevent sub-pixel vertex aliasing at horizon
      float lod = 1.0 - smoothstep(1800.0, 7500.0, dist);

      vec2 dH = vec2(0.0);
      float jac = 1.0;
      vec3 disp = vec3(0.0);

      disp += evalCascade(p, normalize(vec2( 0.82,  0.57)), 64.0, 0.72 * lod, 2.2, 0.52, dH, jac);
      disp += evalCascade(p, normalize(vec2(-0.45,  0.89)), 28.0, 0.36 * lod, 2.7, 0.48, dH, jac);
      disp += evalCascade(p, normalize(vec2( 0.31, -0.95)), 13.0, 0.18 * lod, 3.3, 0.42, dH, jac);
      disp += evalCascade(p, normalize(vec2(-0.91, -0.41)),  5.2, 0.08 * lod, 4.1, 0.35, dH, jac);
      disp += evalCascade(p, normalize(vec2( 0.64, -0.77)),  1.8, 0.03 * lod, 5.2, 0.25, dH, jac);
      disp += evalCascade(p, normalize(vec2(-0.18,  0.98)),  0.4, 0.01 * lod, 6.8, 0.15, dH, jac);

      wp.xyz += disp;
      vWorldPos = wp.xyz;
      vWaveHeight = disp.y;
      vJacobian = jac;

      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;

  const fragmentShader = /* glsl */ `
    uniform float uTime;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform vec3 uSkyHorizon;
    uniform vec3 uSkyZenith;
    uniform vec3 uFogColor;
    uniform float uFogDensity;
    uniform sampler2D uHeightTex;
    uniform float uWorldSpan;

    varying vec3 vWorldPos;
    varying float vWaveHeight;
    varying float vJacobian;

    void accumSlope(vec2 p, vec2 dir, float wl, float amp, float speed, inout vec2 slope) {
      float k = 6.2831853 / wl;
      float phase = k * dot(dir, p) - speed * uTime;
      slope += dir * (k * amp * cos(phase));
    }

    void main() {
      vec3 V = normalize(cameraPosition - vWorldPos);
      float camDist = length(cameraPosition - vWorldPos);
      vec2 p = vWorldPos.xz;

      // Exact analytical derivatives across all 6 cascades with Cox-Munk exponential distance fade (zero moire!)
      float swellFade = exp(-camDist * 0.00055);
      float midFade   = exp(-camDist * 0.0018);
      float capFade   = exp(-camDist * 0.0045);
      vec2 slope = vec2(0.0);
      accumSlope(p, normalize(vec2( 0.82,  0.57)), 64.0, 0.72 * swellFade, 2.2, slope);
      accumSlope(p, normalize(vec2(-0.45,  0.89)), 28.0, 0.36 * swellFade, 2.7, slope);
      accumSlope(p, normalize(vec2( 0.31, -0.95)), 13.0, 0.18 * midFade, 3.3, slope);
      accumSlope(p, normalize(vec2(-0.91, -0.41)),  5.2, 0.08 * midFade, 4.1, slope);
      accumSlope(p, normalize(vec2( 0.64, -0.77)),  1.8, 0.03 * capFade, 5.2, slope);
      accumSlope(p, normalize(vec2(-0.18,  0.98)),  0.4, 0.014 * capFade, 6.8, slope);

      vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));
      // Blend normal toward up with distance to prevent horizon aliasing
      N = normalize(mix(vec3(0.0, 1.0, 0.0), N, exp(-camDist * 0.00045)));

      // Schlick Fresnel sky reflection
      float cosTheta = clamp(dot(N, V), 0.0, 1.0);
      float fresnel = 0.02 + 0.98 * pow(1.0 - cosTheta, 5.0);
      vec3 R = reflect(-V, N);
      float rUp = clamp(R.y, 0.0, 1.0);
      vec3 skyRefl = mix(uSkyHorizon, uSkyZenith, pow(rUp, 0.55));

      // Tight Cox-Munk sun glitter path (broadens slightly at distance as sub-pixel slopes convert to roughness)
      vec3 L = normalize(uSunDir);
      vec3 H = normalize(L + V);
      float ndh = max(dot(N, H), 0.0);
      float glitterPow = mix(90.0, 440.0, exp(-camDist * 0.0007));
      float glitter = pow(ndh, glitterPow) * 3.4 + pow(ndh, 42.0) * 0.18;
      vec3 sunSpec = uSunColor * glitter * max(L.y, 0.05);

      // Terrain depth lookup for shallow fjord absorption + dual-band coastal surf foam
      vec2 hUv = (vWorldPos.xz / uWorldSpan) + 0.5;
      float inBounds = step(0.0, hUv.x) * step(hUv.x, 1.0) * step(0.0, hUv.y) * step(hUv.y, 1.0);
      float encodedH = texture2D(uHeightTex, clamp(hUv, 0.0, 1.0)).r;
      float terrainElev = encodedH * 600.0 - 80.0;
      float waterDepth = max(0.0, -terrainElev);

      vec3 deepFjord = vec3(0.016, 0.048, 0.085);
      vec3 shallowFjord = vec3(0.042, 0.13, 0.16);
      float shallowMask = (1.0 - smoothstep(0.0, 14.0, waterDepth)) * inBounds;
      vec3 waterBody = mix(deepFjord, shallowFjord, shallowMask);

      // Subsurface wave crest scatter
      float sss = pow(clamp(dot(V, -L + N * 0.5), 0.0, 1.0), 3.0) * clamp(vWaveHeight + 0.3, 0.0, 1.0);
      waterBody += vec3(0.03, 0.13, 0.16) * sss * midFade;

      vec3 col = mix(waterBody, skyRefl, fresnel) + sunSpec;

      // Jacobian crest whitecaps (attenuated smoothly with distance)
      float crestFoam = smoothstep(0.56, 0.26, vJacobian) * midFade;

      // Soft dual-band white coastal surf foam where terrainElevation approaches 0
      float surfWave = sin(waterDepth * 1.4 - uTime * 2.2 + sin(vWorldPos.x * 0.04 + vWorldPos.z * 0.04) * 1.2);
      float band1 = smoothstep(2.4, 0.0, waterDepth) * smoothstep(-0.3, 0.65, surfWave);
      float band2 = smoothstep(5.5, 2.0, waterDepth) * smoothstep(0.50, 0.94, surfWave) * 0.55;
      float shoreFoam = clamp(band1 + band2, 0.0, 1.0) * inBounds * exp(-camDist * 0.0009);

      float totalFoam = clamp(crestFoam * 0.65 + shoreFoam * 0.85, 0.0, 1.0);
      vec3 foamCol = mix(uSkyHorizon, vec3(0.95, 0.97, 1.0), 0.78);
      col = mix(col, foamCol, totalFoam);

      // Exponential squared aerial fog matched to atmosphere
      float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * camDist * camDist);
      col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader
  });
}

function buildAirbaseStructures(group, rwy, tex) {
  const isZ = rwy.axis === 'Z';
  const rwyGeo = new THREE.PlaneGeometry(rwy.width, rwy.len);
  rwyGeo.rotateX(-Math.PI / 2);
  if (!isZ) rwyGeo.rotateY(Math.PI / 2);
  const rwyMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.85,
    metalness: 0.05
  });
  const rwyMesh = new THREE.Mesh(rwyGeo, rwyMat);
  rwyMesh.position.set(rwy.x, rwy.y + 0.06, rwy.z);
  rwyMesh.receiveShadow = true;
  group.add(rwyMesh);

  // Apron & taxiway pad beside runway
  const apronGeo = new THREE.BoxGeometry(72, 0.2, 130);
  const apronMat = new THREE.MeshStandardMaterial({ color: 0x2d323a, roughness: 0.9 });
  const apron = new THREE.Mesh(apronGeo, apronMat);
  if (isZ) {
    apron.position.set(rwy.x - 68, rwy.y + 0.02, rwy.z - 80);
  } else {
    apron.rotation.y = Math.PI / 2;
    apron.position.set(rwy.x - 80, rwy.y + 0.02, rwy.z - 68);
  }
  apron.receiveShadow = true;
  group.add(apron);

  // Corrugated hangar
  const hangarGroup = new THREE.Group();
  const hBody = new THREE.Mesh(
    new THREE.BoxGeometry(32, 11, 44),
    new THREE.MeshStandardMaterial({ color: 0x5c6773, roughness: 0.65, metalness: 0.35 })
  );
  hBody.position.y = 5.5;
  hBody.castShadow = true;
  hBody.receiveShadow = true;
  hangarGroup.add(hBody);

  const hRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(16, 16, 44, 12, 1, false, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x3b444f, roughness: 0.55, metalness: 0.45 })
  );
  hRoof.rotation.z = Math.PI / 2;
  hRoof.rotation.y = Math.PI / 2;
  hRoof.position.y = 11;
  hRoof.castShadow = true;
  hangarGroup.add(hRoof);

  if (isZ) {
    hangarGroup.position.set(rwy.x - 82, rwy.y, rwy.z - 80);
  } else {
    hangarGroup.rotation.y = Math.PI / 2;
    hangarGroup.position.set(rwy.x - 80, rwy.y, rwy.z - 82);
  }
  group.add(hangarGroup);

  // Control tower with lit glass cab
  const tower = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 4.4, 24, 8),
    new THREE.MeshStandardMaterial({ color: 0xcbd2d9, roughness: 0.75 })
  );
  shaft.position.y = 12;
  shaft.castShadow = true;
  tower.add(shaft);

  const cab = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 4.5, 4.2, 8),
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.7,
      roughness: 0.18,
      metalness: 0.2
    })
  );
  cab.position.y = 25.5;
  tower.add(cab);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(6.2, 2.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
  );
  roof.position.y = 28.6;
  tower.add(roof);

  if (isZ) {
    tower.position.set(rwy.x - 62, rwy.y, rwy.z - 16);
  } else {
    tower.position.set(rwy.x - 16, rwy.y, rwy.z - 62);
  }
  group.add(tower);

  // Green threshold & red end lights
  const greenMat = new THREE.MeshBasicMaterial({ color: 0x22ff66 });
  const redMat = new THREE.MeshBasicMaterial({ color: 0xff2233 });
  const lightGeo = new THREE.SphereGeometry(0.55, 6, 6);

  for (let i = -3; i <= 3; i++) {
    const off = i * (rwy.width * 0.14);
    const l1 = new THREE.Mesh(lightGeo, greenMat);
    const l2 = new THREE.Mesh(lightGeo, redMat);
    if (isZ) {
      l1.position.set(rwy.x + off, rwy.y + 0.35, rwy.z + rwy.len * 0.5);
      l2.position.set(rwy.x + off, rwy.y + 0.35, rwy.z - rwy.len * 0.5);
    } else {
      l1.position.set(rwy.x - rwy.len * 0.5, rwy.y + 0.35, rwy.z + off);
      l2.position.set(rwy.x + rwy.len * 0.5, rwy.y + 0.35, rwy.z + off);
    }
    group.add(l1, l2);
  }

  // 4-light PAPI glideslope box beside approach end
  const papiLights = [];
  const papiGroup = new THREE.Group();
  const papiBoxMat = new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.7 });
  for (let p = 0; p < 4; p++) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.2), papiBoxMat);
    const bulbMat = new THREE.MeshBasicMaterial({ color: p < 2 ? 0xffffff : 0xff2a2a });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), bulbMat);
    const offset = (p - 1.5) * 2.6;
    if (isZ) {
      housing.position.set(offset, 0.5, 0);
      bulb.position.set(offset, 0.65, 0.55);
    } else {
      housing.position.set(0, 0.5, offset);
      bulb.position.set(-0.55, 0.65, offset);
    }
    papiGroup.add(housing, bulb);
    papiLights.push(bulbMat);
  }
  if (isZ) {
    papiGroup.position.set(rwy.x - 31, rwy.y + 0.1, rwy.z + rwy.len * 0.5 - 120);
  } else {
    papiGroup.position.set(rwy.x - rwy.len * 0.5 + 120, rwy.y + 0.1, rwy.z - 30);
  }
  group.add(papiGroup);

  // Sequenced blinking approach strobes
  const strobes = [];
  for (let s = 1; s <= 6; s++) {
    const smat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const smesh = new THREE.Mesh(new THREE.SphereGeometry(0.65, 6, 6), smat);
    const dist = rwy.len * 0.5 + s * 36;
    if (isZ) {
      smesh.position.set(rwy.x, rwy.y + 0.5, rwy.z + dist);
    } else {
      smesh.position.set(rwy.x - dist, rwy.y + 0.5, rwy.z);
    }
    group.add(smesh);
    strobes.push(smat);
  }

  return { papiLights, strobes };
}

export function buildFjordWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // 1. High-Res 280x280 Ridged Fjord Terrain (10,000 x 10,000 m)
  const terrainSize = 10000;
  const segs = 280;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, getTerrainElevation(x, z));
  }
  terrainGeo.computeVertexNormals();

  const terrainMat = createTerrainMaterial();
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = true;
  worldGroup.add(terrainMesh);

  // 2. Continuous 28,000m Horizon Skirt (zero sky leaks at edges!)
  const skirtGeo = new THREE.RingGeometry(4980, 14000, 96, 8);
  skirtGeo.rotateX(-Math.PI / 2);
  const sPos = skirtGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const z = sPos.getZ(i);
    const r = Math.hypot(x, z);
    const edgeT = clamp((r - 4980) / 9020, 0, 1);
    const cx = clamp(x, -5000, 5000);
    const cz = clamp(z, -5000, 5000);
    const borderH = getTerrainElevation(cx, cz);
    const outerMountain = Math.max(-18, ridgedFBM(x * 0.00035, z * 0.00035, 3) * 320 - 40);
    sPos.setY(i, lerp(borderH, outerMountain, smoothstep(edgeT)));
  }
  skirtGeo.computeVertexNormals();
  const skirtMesh = new THREE.Mesh(skirtGeo, terrainMat);
  skirtMesh.receiveShadow = true;
  worldGroup.add(skirtMesh);

  // 3. 1,200+ InstancedMesh Valley Conifers
  const coniferGeo = createConiferGeometry();
  const coniferMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.02
  });
  const maxTrees = 1450;
  const treeTransforms = [];
  let seed = 1337;
  const nextRand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967295;
  };

  let attempts = 0;
  while (treeTransforms.length < maxTrees && attempts < 22000) {
    attempts++;
    const tx = (nextRand() - 0.5) * 8600;
    const tz = (nextRand() - 0.5) * 8600;

    // Exclude runway corridors
    if (Math.abs(tx) < 95 && Math.abs(tz) < 760) continue;
    if (Math.abs(tz + 1600) < 95 && Math.abs(tx - 1800) < 700) continue;

    const elev = getTerrainElevation(tx, tz);
    if (elev <= 4.0 || elev >= 140.0) continue;

    // Compute local slopeY via finite difference
    const eps = 6.0;
    const hx = getTerrainElevation(tx + eps, tz) - getTerrainElevation(tx - eps, tz);
    const hz = getTerrainElevation(tx, tz + eps) - getTerrainElevation(tx, tz - eps);
    const ny = (2 * eps) / Math.hypot(hx, 2 * eps, hz);
    if (ny <= 0.78) continue;

    // Grove clustering
    const grove = smoothFBM(tx * 0.0032, tz * 0.0032, 2);
    if (grove < -0.15) continue;

    treeTransforms.push({
      x: tx,
      y: elev - 0.2,
      z: tz,
      scale: 0.75 + nextRand() * 0.75,
      rotY: nextRand() * Math.PI * 2
    });
  }

  const coniferInst = new THREE.InstancedMesh(coniferGeo, coniferMat, treeTransforms.length);
  coniferInst.castShadow = true;
  coniferInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < treeTransforms.length; i++) {
    const t = treeTransforms[i];
    dummy.position.set(t.x, t.y, t.z);
    dummy.rotation.set(0, t.rotY, 0);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    coniferInst.setMatrixAt(i, dummy.matrix);
  }
  coniferInst.instanceMatrix.needsUpdate = true;
  worldGroup.add(coniferInst);

  // 4. 6-Cascade Analytical-Derivative Spectral Ocean (28,000m span)
  const heightTex = buildTerrainHeightDataTexture(256, terrainSize);
  const oceanGeo = new THREE.PlaneGeometry(28000, 28000, 220, 220);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = createSpectralOceanMaterial(heightTex, terrainSize);
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.y = 0.0;
  worldGroup.add(oceanMesh);

  // 5. Airbases (RWY 36/18 & RWY 09/27)
  const rwy36Tex = createRunwayTexture('36', '18');
  const rwy09Tex = createRunwayTexture('09', '27');
  const baseA = buildAirbaseStructures(worldGroup, RUNWAYS[0], rwy36Tex);
  const baseB = buildAirbaseStructures(worldGroup, RUNWAYS[1], rwy09Tex);

  // 6. Coastal Lighthouse on Rocky Cape (-360, -620)
  const lhX = -360;
  const lhZ = -620;
  const lhY = getTerrainElevation(lhX, lhZ);
  const lighthouse = new THREE.Group();
  const lhBase = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 5.8, 22, 12),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 })
  );
  lhBase.position.y = 11;
  lhBase.castShadow = true;
  const lhStripe = new THREE.Mesh(
    new THREE.CylinderGeometry(4.5, 4.9, 5, 12),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 })
  );
  lhStripe.position.y = 14;
  const lhLantern = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.2, 3.5, 10),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  lhLantern.position.y = 23.5;
  const lhBeaconPivot = new THREE.Group();
  lhBeaconPivot.position.y = 23.5;
  const beamGeo = new THREE.ConeGeometry(16, 140, 12, 1, true);
  beamGeo.translate(0, -70, 0);
  beamGeo.rotateX(Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  lhBeaconPivot.add(new THREE.Mesh(beamGeo, beamMat));
  lighthouse.add(lhBase, lhStripe, lhLantern, lhBeaconPivot);
  lighthouse.position.set(lhX, lhY - 0.5, lhZ);
  worldGroup.add(lighthouse);

  // 7. Fjord Suspension Bridge at (420, -950)
  const bridge = new THREE.Group();
  const bridgeSteel = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.55 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(360, 2.8, 14), bridgeSteel);
  deck.position.y = 32;
  deck.castShadow = true;
  deck.receiveShadow = true;
  bridge.add(deck);

  for (const px of [-95, 95]) {
    const pylonL = new THREE.Mesh(new THREE.BoxGeometry(4.5, 76, 4.5), bridgeSteel);
    pylonL.position.set(px, 38, -6.5);
    pylonL.castShadow = true;
    const pylonR = new THREE.Mesh(new THREE.BoxGeometry(4.5, 76, 4.5), bridgeSteel);
    pylonR.position.set(px, 38, 6.5);
    pylonR.castShadow = true;
    const cross = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.5, 16), bridgeSteel);
    cross.position.set(px, 72, 0);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.9, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff2222 }));
    beacon.position.set(px, 77, 0);
    bridge.add(pylonL, pylonR, cross, beacon);
  }
  bridge.position.set(420, 0, -950);
  worldGroup.add(bridge);

  // 8. Fjord Patrol Cutter Ships
  const cutters = [];
  const cutterCoords = [
    { x: 410, z: -480, yaw: 0.25 },
    { x: 560, z: -1320, yaw: -0.4 },
    { x: 1180, z: -1520, yaw: 1.15 }
  ];
  for (const c of cutterCoords) {
    const ship = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(8, 3.6, 36),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })
    );
    hull.position.y = 1.2;
    hull.castShadow = true;
    const bridgeHouse = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 4.5, 10),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 })
    );
    bridgeHouse.position.set(0, 4.8, -2);
    bridgeHouse.castShadow = true;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 1.0, 6),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 })
    );
    stripe.position.set(0, 2.0, 10);
    ship.add(hull, bridgeHouse, stripe);
    ship.position.set(c.x, 0, c.z);
    ship.rotation.y = c.yaw;
    worldGroup.add(ship);
    cutters.push({ mesh: ship, baseYaw: c.yaw, phase: c.x * 0.01 });
  }

  // 9. Alpine Distress Ridge Camp at (-680, -1450)
  const campX = -680;
  const campZ = -1450;
  const campY = getTerrainElevation(campX, campZ);
  const camp = new THREE.Group();
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.7 });
  const tentMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.75 });

  // Orange tarp & drop cross
  const tarp = new THREE.Mesh(new THREE.BoxGeometry(12, 0.25, 12), orangeMat);
  tarp.position.set(0, 0.15, 0);
  tarp.receiveShadow = true;
  const cross1 = new THREE.Mesh(new THREE.BoxGeometry(18, 0.2, 3.2), new THREE.MeshBasicMaterial({ color: 0xff5500 }));
  cross1.position.set(16, 0.2, 0);
  const cross2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 18), new THREE.MeshBasicMaterial({ color: 0xff5500 }));
  cross2.position.set(16, 0.2, 0);
  camp.add(tarp, cross1, cross2);

  for (const [tx, tz] of [[-9, -6], [-9, 6], [0, -10]]) {
    const tent = new THREE.Mesh(new THREE.ConeGeometry(3.2, 3.2, 4), tentMat);
    tent.rotation.y = Math.PI / 4;
    tent.position.set(tx, 1.5, tz);
    tent.castShadow = true;
    camp.add(tent);
  }
  camp.position.set(campX, campY, campZ);
  worldGroup.add(camp);

  const landmarks = {
    lighthousePos: new THREE.Vector3(lhX, lhY + 23.5, lhZ),
    bridgePos: new THREE.Vector3(420, 34, -950),
    distressCampPos: new THREE.Vector3(campX, campY, campZ),
    treeCount: treeTransforms.length
  };

  function updateWorld(elapsedSec, cameraPos, sunDir, weatherState) {
    oceanMat.uniforms.uTime.value = elapsedSec;
    if (sunDir) oceanMat.uniforms.uSunDir.value.copy(sunDir);
    if (weatherState) {
      if (weatherState.sunColor) oceanMat.uniforms.uSunColor.value.copy(weatherState.sunColor);
      if (weatherState.horizonColor) {
        oceanMat.uniforms.uSkyHorizon.value.copy(weatherState.horizonColor);
        oceanMat.uniforms.uFogColor.value.copy(weatherState.horizonColor);
      }
      if (weatherState.zenithColor) oceanMat.uniforms.uSkyZenith.value.copy(weatherState.zenithColor);
      if (weatherState.fogDensity !== undefined) oceanMat.uniforms.uFogDensity.value = weatherState.fogDensity;
    }

    // Rotate coastal lighthouse beacon
    lhBeaconPivot.rotation.y = elapsedSec * 1.1;

    // Bob fjord patrol cutters
    for (const c of cutters) {
      c.mesh.position.y = Math.sin(elapsedSec * 1.4 + c.phase) * 0.35;
      c.mesh.rotation.z = Math.sin(elapsedSec * 1.1 + c.phase) * 0.035;
      c.mesh.rotation.x = Math.cos(elapsedSec * 0.9 + c.phase) * 0.025;
    }

    // Sequenced approach strobes
    const activeIdx = Math.floor(elapsedSec * 8) % 6;
    for (const base of [baseA, baseB]) {
      for (let i = 0; i < base.strobes.length; i++) {
        const bright = (5 - i) === activeIdx ? 0xffffff : 0x222a33;
        base.strobes[i].color.setHex(bright);
      }
    }

    // Dynamic PAPI glideslope indication relative to cameraPos for RWY36
    if (cameraPos) {
      const dz = cameraPos.z - RUNWAYS[0].z;
      const dist = Math.max(40, Math.abs(dz - RUNWAYS[0].len * 0.5));
      const angleDeg = THREE.MathUtils.radToDeg(Math.atan2(Math.max(0, cameraPos.y - RUNWAYS[0].y), dist));
      // 3.0 deg nominal glideslope: >3.5 all white, 3.0 two white/two red, <2.5 all red
      const whiteCount = angleDeg > 3.5 ? 4 : angleDeg > 3.15 ? 3 : angleDeg > 2.75 ? 2 : angleDeg > 2.35 ? 1 : 0;
      for (let i = 0; i < 4; i++) {
        baseA.papiLights[i].color.setHex(i < whiteCount ? 0xffffff : 0xff2a2a);
      }
    }
  }

  return {
    terrainMesh,
    oceanMesh,
    landmarks,
    updateWorld
  };
}
