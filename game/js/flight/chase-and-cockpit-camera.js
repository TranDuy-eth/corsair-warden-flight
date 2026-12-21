// Smooth chase & 3D cockpit camera rig strictly enforcing y >= terrain + 4.5 and >= 4.5.
import * as THREE from '../../vendor/three.module.min.js';
export function updateFlightCamera(camera, state, terrainFn, dt = 1 / 60) {
  const s = state;
  if (!camera || !s) return null;
  _e.set(s.pitch || 0, -(s.yaw || 0), -(s.roll || 0), 'YXZ');
  _f.set(0, 0, -1).applyEuler(_e).normalize();
  _u.set(0, 1, 0).applyEuler(_e).normalize();
  _r.set(1, 0, 0).applyEuler(_e).normalize();

  const amp = (s.stallBuffet || 0) * 0.14 + (s.windVecMs?.turbulenceG || 0) * 0.18;
  const shakeY = amp > 0.005 ? Math.sin((s.simTime || 0) * 29) * amp : 0;
  const mode = s.viewMode === 'cockpit' ? 'cockpit' : 'chase';

  if (mode === 'cockpit') {
    camera.position.set(s.x, s.y, s.z).addScaledVector(_f, 1.35).addScaledVector(_u, 0.85 + shakeY * 0.35);
    const floorY = enforceSafeFloor(camera, terrainFn);
    camera.quaternion.setFromEuler(_e);
    return { mode, cameraY: camera.position.y, floorY };
  }

  const back = 22.5 + Math.min(1.2, (s.speedKt || 140) / 185) * 2.5 + (s.wep ? 1.4 : 0);
  _pos.set(s.x, s.y, s.z).addScaledVector(_f, -back).addScaledVector(_r, Math.sin(s.roll || 0) * 2.6);
  _pos.y += (s.onGround ? 5.2 : 6.4) + shakeY;

  if (s.snapCamera || dt <= 0) { camera.position.copy(_pos); s.snapCamera = false; }
  else camera.position.lerp(_pos, Math.min(1, dt * 7.8));

  const floorY = enforceSafeFloor(camera, terrainFn);
  _look.set(s.x, Math.max(s.y, 2.5), s.z).addScaledVector(_f, 18.5);
  camera.lookAt(_look);
  return { mode, cameraY: camera.position.y, floorY };
}

function enforceSafeFloor(camera, terrainFn) {
  const groundY = typeof terrainFn === 'function' ? terrainFn(camera.position.x, camera.position.z) : 0;
  const floorY = Math.max(4.5, groundY + 4.5);
  if (camera.position.y < floorY) camera.position.y = floorY;
  return floorY;
}

const _e = new THREE.Euler(0, 0, 0, 'YXZ');
const _f = new THREE.Vector3(), _u = new THREE.Vector3(), _r = new THREE.Vector3();
const _pos = new THREE.Vector3(), _look = new THREE.Vector3();
