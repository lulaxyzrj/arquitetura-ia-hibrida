import * as THREE from 'three';
import { STATIONS } from '../sim/scenarios.js';

/**
 * Caixa de expedição que representa a demanda na esteira e na planta.
 * Uma fita no meio da tampa e a cor da jornada só na etiqueta.
 */
export function createToken(scene) {
  const group = new THREE.Group();
  scene.add(group);

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xb08968,
    roughness: 0.88,
    metalness: 0.02,
  });
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.4, 0.46), coreMat);
  group.add(core);

  const flapMat = new THREE.MeshStandardMaterial({ color: 0x9a7048, roughness: 0.9, metalness: 0.02 });
  const flapGeo = new THREE.BoxGeometry(0.64, 0.02, 0.2);
  const flapA = new THREE.Mesh(flapGeo, flapMat);
  flapA.position.set(0, 0.205, -0.11);
  const flapB = new THREE.Mesh(flapGeo, flapMat);
  flapB.position.set(0, 0.205, 0.11);
  group.add(flapA, flapB);

  const tapeMat = new THREE.MeshStandardMaterial({
    color: 0xc4a36a,
    roughness: 0.62,
    metalness: 0.04,
  });
  const tape = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.028, 0.07), tapeMat);
  tape.position.y = 0.214;
  group.add(tape);

  const labelMat = new THREE.MeshStandardMaterial({
    map: demandLabelTexture(),
    color: 0xffffff,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.42,
    roughness: 0.48,
    metalness: 0.04,
  });
  const labelGeo = new THREE.PlaneGeometry(0.34, 0.2);
  const labelSide = new THREE.Mesh(labelGeo, labelMat);
  labelSide.position.set(-0.321, 0.01, 0);
  labelSide.rotation.y = -Math.PI / 2;
  const labelFront = new THREE.Mesh(labelGeo, labelMat);
  labelFront.position.set(0, 0.01, 0.231);
  group.add(labelSide, labelFront);

  const glowLight = new THREE.PointLight(0x22d3ee, 0.45, 4.5);
  group.add(glowLight);

  const trailCount = 5;
  const trail = [];
  const trailGeo = new THREE.BoxGeometry(0.22, 0.14, 0.16);
  for (let i = 0; i < trailCount; i++) {
    const m = new THREE.Mesh(
      trailGeo,
      new THREE.MeshBasicMaterial({
        color: 0xb08968,
        transparent: true,
        opacity: ((trailCount - i) / trailCount) * 0.28,
      })
    );
    scene.add(m);
    trail.push({ mesh: m, pos: new THREE.Vector3(0, 1, 0) });
  }

  let currentMode = 'user';
  const currentPos = new THREE.Vector3(-11, 1.4, -2);
  const p0 = new THREE.Vector3();
  const p1 = new THREE.Vector3();
  const p2 = new THREE.Vector3();

  function setAppearance(mode, target) {
    currentMode = mode;
    const hex = mode === 'agent' ? 0xa78bfa : target === 'onprem' ? 0x34d399 : 0x22d3ee;
    labelMat.emissive.setHex(hex);
    glowLight.color.setHex(hex);
  }

  function update(state, timeSec) {
    const steps = state.journey.steps;
    if (!steps || steps.length === 0) return currentPos;

    setAppearance(state.config.mode, state.journey.target);

    const idx = Math.min(state.stepIndex, steps.length - 1);
    const nextIdx = Math.min(idx + 1, steps.length - 1);
    const a = STATIONS[steps[idx].stationId].pos;
    const b = STATIONS[steps[nextIdx].stationId].pos;

    p0.set(a[0], 1.55, a[2]);
    p2.set(b[0], 1.55, b[2]);

    if (idx === nextIdx) {
      currentPos.copy(p0);
      currentPos.y += Math.sin(timeSec * 5) * 0.14;
    } else {
      const t = easeInOut(state.segmentProgress);
      p1.copy(p0).lerp(p2, 0.5);
      p1.y += 1.35;
      // Bézier quadrática manual
      const u = 1 - t;
      currentPos
        .set(0, 0, 0)
        .addScaledVector(p0, u * u)
        .addScaledVector(p1, 2 * u * t)
        .addScaledVector(p2, t * t);
    }

    group.position.copy(currentPos);
    group.rotation.y = Math.atan2(p2.x - p0.x, p2.z - p0.z);

    // Atualiza rastro suave
    for (let i = trail.length - 1; i > 0; i--) {
      trail[i].pos.lerp(trail[i - 1].pos, 0.35);
      trail[i].mesh.position.copy(trail[i].pos);
      const s = 1 - i / (trail.length + 2);
      trail[i].mesh.scale.setScalar(s);
    }
    trail[0].pos.lerp(currentPos, 0.5);
    trail[0].mesh.position.copy(trail[0].pos);

    return currentPos;
  }

  const trailBase = trail.map((t) => t.mesh.material.opacity);

  function setDimmed(dim) {
    group.visible = true;
    coreMat.transparent = dim;
    coreMat.opacity = dim ? 0.2 : 1;
    coreMat.depthWrite = !dim;
    flapMat.transparent = dim;
    flapMat.opacity = dim ? 0.2 : 1;
    tapeMat.transparent = dim;
    tapeMat.opacity = dim ? 0.2 : 1;
    labelMat.transparent = dim;
    labelMat.opacity = dim ? 0.2 : 1;
    glowLight.intensity = dim ? 0.08 : 0.45;
    trail.forEach((t, i) => {
      t.mesh.material.opacity = dim ? trailBase[i] * 0.2 : trailBase[i];
    });
  }

  function place(pos, yaw, appearance) {
    setAppearance(appearance.mode, appearance.target);
    currentPos.set(pos[0], pos[1], pos[2]);
    group.position.copy(currentPos);
    group.rotation.y = yaw;
    for (let i = trail.length - 1; i > 0; i--) {
      trail[i].pos.lerp(trail[i - 1].pos, 0.35);
      trail[i].mesh.position.copy(trail[i].pos);
      const s = 1 - i / (trail.length + 2);
      trail[i].mesh.scale.setScalar(s);
    }
    trail[0].pos.lerp(currentPos, 0.5);
    trail[0].mesh.position.copy(trail[0].pos);
    return currentPos;
  }

  function ride(from, to, frac, timeSec, appearance) {
    setAppearance(appearance.mode, appearance.target);
    p0.set(from[0], from[1], from[2]);
    p2.set(to[0], to[1], to[2]);
    const t = easeInOut(frac);
    p1.copy(p0).lerp(p2, 0.5);
    const hop = p0.distanceTo(p2);
    p1.y += hop > 4 ? 0.7 : 0.04;
    const u = 1 - t;
    currentPos
      .set(0, 0, 0)
      .addScaledVector(p0, u * u)
      .addScaledVector(p1, 2 * u * t)
      .addScaledVector(p2, t * t);
    group.position.copy(currentPos);
    group.rotation.y = Math.atan2(to[0] - from[0], to[2] - from[2]);
    for (let i = trail.length - 1; i > 0; i--) {
      trail[i].pos.lerp(trail[i - 1].pos, 0.35);
      trail[i].mesh.position.copy(trail[i].pos);
      const s = 1 - i / (trail.length + 2);
      trail[i].mesh.scale.setScalar(s);
    }
    trail[0].pos.lerp(currentPos, 0.5);
    trail[0].mesh.position.copy(trail[0].pos);
    return currentPos;
  }

  return {
    group,
    update,
    ride,
    place,
    setDimmed,
    getPosition: () => currentPos,
  };
}

function demandLabelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f7f4ee';
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 240, 144);
  ctx.fillStyle = '#1c1917';
  ctx.font = '700 34px system-ui, Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DEMANDA', 128, 48);
  let x = 24;
  for (let i = 0; i < 26; i++) {
    const w = i % 4 === 0 ? 7 : 3;
    ctx.fillRect(x, 74, w, 58);
    x += w + 4;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}
