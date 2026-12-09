import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export const CAMERA_VIEWS = [
  { id: 'overview', label: 'Visão geral', pos: [2, 28, 34], target: [3, 0.2, 1] },
  { id: 'democratizacao', label: 'Democratização', pos: [0, 22, 30], target: [1, 0.4, 5], hidden: true },
  { id: 'combinada', label: 'Visão combinada', pos: [-1, 26, 32], target: [1, 0, 3], hidden: true },
  { id: 'edge', label: 'Borda & Router', pos: [-4.5, 10.5, 11.5], target: [-2.4, 0.4, 0] },
  { id: 'cloud', label: 'Zona Nuvem', pos: [8.5, 11.5, 5.5], target: [8.8, 0.4, -5.0] },
  { id: 'onprem', label: 'Zona On-Prem', pos: [8.5, 11.5, 17.5], target: [8.8, 0.4, 5.6] },
  { id: 'follow', label: 'Seguir token', pos: null, target: null },
];

export function createCameraRig(camera, domElement) {
  const controls = new OrbitControls(camera, domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 6;
  controls.maxDistance = 42;
  controls.maxPolarAngle = Math.PI * 0.47;

  let activeView = 'overview';
  let desiredPos = new THREE.Vector3(...CAMERA_VIEWS[0].pos);
  let desiredTarget = new THREE.Vector3(...CAMERA_VIEWS[0].target);
  let transitioning = false;

  camera.position.copy(desiredPos);
  controls.target.copy(desiredTarget);
  controls.update();

  controls.addEventListener('start', () => {
    // Usuário assumiu o controle manual — cancela transição automática
    transitioning = false;
    if (activeView === 'follow') activeView = 'overview';
  });

  function setView(viewId) {
    const v = CAMERA_VIEWS.find((x) => x.id === viewId);
    if (!v) return;
    activeView = v.id;
    if (v.pos && v.target) {
      desiredPos.set(...v.pos);
      desiredTarget.set(...v.target);
      transitioning = true;
    } else {
      transitioning = false;
    }
  }

  function focusPoint(vec3) {
    desiredTarget.copy(vec3);
    desiredPos.set(vec3.x - 4.5, 9.5, vec3.z + 9.5);
    transitioning = true;
  }

  function update(tokenPos) {
    if (activeView === 'follow' && tokenPos) {
      const followTarget = tokenPos.clone();
      const followPos = new THREE.Vector3(tokenPos.x - 5.5, 9.0, tokenPos.z + 10.5);
      camera.position.lerp(followPos, 0.05);
      controls.target.lerp(followTarget, 0.08);
    } else if (transitioning) {
      camera.position.lerp(desiredPos, 0.08);
      controls.target.lerp(desiredTarget, 0.08);
      if (camera.position.distanceTo(desiredPos) < 0.08 && controls.target.distanceTo(desiredTarget) < 0.08) {
        transitioning = false;
      }
    }
    controls.update();
  }

  return {
    controls,
    setView,
    focusPoint,
    update,
    getActiveView: () => activeView,
  };
}
