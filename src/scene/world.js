import * as THREE from 'three';
import { STATIONS, ZONES } from '../sim/scenarios.js';
import { BELT_SPEED, BELT_Z, DEMAND_ORIGIN, LANES, RISK_GATES, getDemoFlow, lanePoints, scoreColor, scoreHex } from '../sim/democratizacao.js';

/**
 * Rótulo em Sprite no tamanho do texto. worldHeight é a altura em unidades da cena.
 * depthTest ligado faz o bloco 3D cobrir o texto que estiver atrás dele.
 */
function paintLabel(text, accentHex) {
  const fontPx = 84;
  const measure = document.createElement('canvas').getContext('2d');
  measure.font = `600 ${fontPx}px system-ui, -apple-system, Segoe UI, sans-serif`;
  const textW = Math.ceil(measure.measureText(text).width);
  const padX = 28;
  const padY = 16;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(120, textW + padX * 2);
  canvas.height = fontPx + padY * 2;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(13, 17, 23, 0.9)';
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 5;
  roundRect(ctx, 3, 3, canvas.width - 6, canvas.height - 6, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e6eaf0';
  ctx.font = `600 ${fontPx}px system-ui, -apple-system, Segoe UI, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return { tex, aspect: canvas.width / canvas.height };
}

function makeLabelSprite(text, accentHex = '#22d3ee', worldHeight = 0.38, depthTest = true) {
  const painted = paintLabel(text, accentHex);
  const mat = new THREE.SpriteMaterial({ map: painted.tex, transparent: true, depthTest, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.userData.worldHeight = worldHeight;
  sprite.scale.set(worldHeight * painted.aspect, worldHeight, 1);
  sprite.renderOrder = depthTest ? 4 : 12;
  return sprite;
}

function relabel(sprite, text, accentHex) {
  const painted = paintLabel(text, accentHex);
  const previous = sprite.material.map;
  sprite.material.map = painted.tex;
  sprite.material.needsUpdate = true;
  previous?.dispose();
  const h = sprite.userData.worldHeight || 0.38;
  sprite.scale.set(h * painted.aspect, h, 1);
}

function wrapFlagLines(text) {
  if (text.includes(' · ')) return text.split(' · ');
  if (text.length > 22) {
    const mid = text.lastIndexOf(' ', Math.ceil(text.length / 2));
    if (mid > 0) return [text.slice(0, mid), text.slice(mid + 1)];
  }
  return [text];
}

/** Bandeira 3D: mastro + pano vertical com o nome da ilha. */
function makeIslandFlag(text, colorNum) {
  const group = new THREE.Group();
  const colorCss = hexCss(colorNum);
  const r = (colorNum >> 16) & 255;
  const g = (colorNum >> 8) & 255;
  const b = colorNum & 255;
  const ink = 0.299 * r + 0.587 * g + 0.114 * b > 170 ? '#1c1408' : '#ffffff';
  const poleH = 2.85;

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.055, poleH, 10),
    new THREE.MeshStandardMaterial({ color: 0xe7edf4, roughness: 0.32, metalness: 0.62 })
  );
  pole.position.y = poleH / 2;
  group.add(pole);

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 12, 10),
    new THREE.MeshStandardMaterial({ color: colorNum, roughness: 0.4, metalness: 0.15 })
  );
  cap.position.y = poleH;
  group.add(cap);

  const fontPx = 52;
  const lines = wrapFlagLines(text);
  const measure = document.createElement('canvas').getContext('2d');
  measure.font = `700 ${fontPx}px system-ui, Segoe UI, sans-serif`;
  const textW = Math.max(...lines.map((line) => measure.measureText(line).width));
  const padX = 40;
  const padY = 20;
  const lineH = fontPx + 10;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(textW + padX * 2);
  canvas.height = Math.ceil(lines.length * lineH + padY * 2);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = colorCss;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = ink === '#ffffff' ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.12)';
  ctx.fillRect(0, 0, 16, canvas.height);
  ctx.fillStyle = ink;
  ctx.font = `700 ${fontPx}px system-ui, Segoe UI, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => {
    ctx.fillText(line, canvas.width / 2 + 6, padY + lineH * i + lineH / 2);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;

  const flagH = lines.length > 1 ? 0.92 : 0.62;
  const flagW = Math.min(3.4, Math.max(1.55, flagH * (canvas.width / canvas.height)));
  const clothGeo = new THREE.PlaneGeometry(flagW, flagH, 10, 2);
  const pos = clothGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const u = x / flagW + 0.5;
    pos.setZ(i, Math.sin(u * Math.PI) * 0.1);
  }
  clothGeo.computeVertexNormals();

  const cloth = new THREE.Mesh(
    clothGeo,
    new THREE.MeshStandardMaterial({
      map: tex,
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0,
      side: THREE.DoubleSide,
    })
  );
  cloth.position.set(flagW / 2 + 0.05, poleH - flagH / 2 - 0.02, 0);
  group.add(cloth);
  return group;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hexCss(num) {
  return `#${num.toString(16).padStart(6, '0')}`;
}

function iconUrl(file) {
  const base = import.meta.env.BASE_URL || '/';
  return `${base}icons/${file}`;
}

/** Rasteriza o SVG oficial da Azure num cartão claro para textura Three.js. */
function loadIconTexture(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = '#f4f7fb';
      roundRect(ctx, 6, 6, size - 12, size - 12, 40);
      ctx.fill();
      const pad = 40;
      ctx.drawImage(img, pad, pad, size - pad * 2, size - pad * 2);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      resolve(tex);
    };
    img.onerror = () => reject(new Error(`ícone Azure não carregou: ${file}`));
    img.src = iconUrl(file);
  });
}

/**
 * Monta o mundo 3D: chão, zonas Nuvem/On-Prem/Borda, ponte ExpressRoute, estações clicáveis e caminho ativo.
 */
export function createWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);

  // Iluminação estilo estúdio dark industrial
  const hemi = new THREE.HemisphereLight(0xcbe8ff, 0x101820, 0.9);
  scene.add(hemi);

  const dir = new THREE.DirectionalLight(0xffffff, 1.15);
  dir.position.set(12, 22, 14);
  scene.add(dir);

  const rim = new THREE.DirectionalLight(0x22d3ee, 0.45);
  rim.position.set(-16, 10, -12);
  scene.add(rim);

  // Chão e grid de referência
  const grid = new THREE.GridHelper(44, 44, 0x263445, 0x16202b);
  grid.position.y = -0.32;
  root.add(grid);

  const floorGeo = new THREE.PlaneGeometry(60, 44);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0b1016,
    roughness: 0.95,
    metalness: 0.05,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.34;
  root.add(floor);

  const islandFill = 0x3f4654;
  Object.values(ZONES).forEach((z) => {
    if (!z.bounds) return;
    const geo = new THREE.BoxGeometry(z.bounds.w, 0.42, z.bounds.d);
    const mat = new THREE.MeshStandardMaterial({
      color: islandFill,
      roughness: 0.78,
      metalness: 0.04,
    });
    const slab = new THREE.Mesh(geo, mat);
    slab.position.set(z.bounds.x, -0.12, z.bounds.z);
    root.add(slab);

    const b = z.bounds;
    const flag = makeIslandFlag(z.label, z.color);
    if (z.id === 'legacy') {
      flag.position.set(b.x + b.w / 2 + 0.15, 0.1, b.z - b.d / 2 + 0.22);
    } else {
      flag.position.set(b.x - b.w / 2 + 0.28, 0.1, b.z - b.d / 2 + 0.32);
    }
    root.add(flag);
  });

  // Ponte física ExpressRoute / VPN entre Borda (Router) e Ilha On-Prem (Arc/Azure Local)
  const bridgeGroup = new THREE.Group();
  const routerPos = new THREE.Vector3(...STATIONS.router.pos);
  const arcPos = new THREE.Vector3(...STATIONS.arc_local.pos);
  const midBridge = routerPos.clone().lerp(arcPos, 0.5);
  const bridgeLen = routerPos.distanceTo(arcPos);
  const bridgeDeck = new THREE.Mesh(
    new THREE.BoxGeometry(bridgeLen * 0.72, 0.16, 1.35),
    new THREE.MeshStandardMaterial({
      color: 0x113330,
      emissive: 0x0d9488,
      emissiveIntensity: 0.22,
      roughness: 0.5,
      metalness: 0.4,
    })
  );
  bridgeDeck.position.set(midBridge.x, -0.05, midBridge.z);
  const angle = Math.atan2(arcPos.z - routerPos.z, arcPos.x - routerPos.x);
  bridgeDeck.rotation.y = -angle;
  bridgeGroup.add(bridgeDeck);

  // Guarda-corpos luminosos da ponte
  [-0.62, 0.62].forEach((offsetZ) => {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(bridgeLen * 0.72, 0.06, 0.06),
      new THREE.MeshBasicMaterial({ color: 0x2dd4bf })
    );
    rail.position.set(0, 0.14, offsetZ);
    bridgeDeck.add(rail);
  });
  root.add(bridgeGroup);

  const travelGeo = new THREE.BufferGeometry();
  travelGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  const travelMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });
  travelMat.userData.skipDim = true;
  const travelLine = new THREE.Line(travelGeo, travelMat);
  travelLine.visible = false;
  travelLine.frustumCulled = false;
  root.add(travelLine);

  function showTravel(from, to) {
    const dx = (to?.[0] ?? 0) - (from?.[0] ?? 0);
    const dy = (to?.[1] ?? 0) - (from?.[1] ?? 0);
    const dz = (to?.[2] ?? 0) - (from?.[2] ?? 0);
    const moving = from && to && dx * dx + dy * dy + dz * dz > 0.05;
    travelLine.visible = !!moving;
    if (!moving) return;
    const attr = travelGeo.attributes.position;
    attr.setXYZ(0, from[0], from[1], from[2]);
    attr.setXYZ(1, to[0], to[1], to[2]);
    attr.needsUpdate = true;
    travelGeo.computeBoundingSphere();
  }

  // Estações 3D clicáveis
  const stationMeshes = new Map();
  const stationMats = [];
  const clickable = [];

  function trackStationMat(mat, stationId) {
    mat.userData.stationId = stationId;
    stationMats.push(mat);
  }

  Object.values(STATIONS).forEach((st) => {
    const group = new THREE.Group();
    group.position.set(st.pos[0], 0, st.pos[2]);
    const zoneColor = ZONES[st.zone]?.color ?? st.color;

    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x8d97a6,
      roughness: 0.72,
      metalness: 0.04,
    });
    trackStationMat(baseMat, st.id);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.22, 0.36, 48), baseMat);
    base.position.y = 0.18;
    group.add(base);

    // Bloco em pé. O ícone fica na face +Z, e só o giro no chão aponta essa face à câmera.
    const depth = 0.42;
    const bodyMat = new THREE.MeshStandardMaterial({
      color: zoneColor,
      emissive: 0x0b1220,
      emissiveIntensity: 0.35,
      roughness: 0.55,
      metalness: 0.15,
    });
    trackStationMat(bodyMat, st.id);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, depth), bodyMat);
    body.userData.stationId = st.id;
    clickable.push(body);

    const facing = new THREE.Group();
    facing.position.y = 1.12;
    facing.add(body);

    const iconMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.FrontSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    trackStationMat(iconMat, st.id);
    const icon = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), iconMat);
    icon.position.z = depth / 2 + 0.02;
    icon.userData.stationId = st.id;
    facing.add(icon);
    clickable.push(icon);

    if (st.icon) {
      loadIconTexture(st.icon)
        .then((tex) => {
          iconMat.map = tex;
          iconMat.needsUpdate = true;
        })
        .catch((err) => console.warn(err.message));
    }

    group.add(facing);

    // Nome acima do bloco (número da camada só no painel Estação em Foco).
    const label = makeLabelSprite(st.short, hexCss(zoneColor), 0.5, true);
    trackStationMat(label.material, st.id);
    label.position.set(0, 2.32, 0.35);
    group.add(label);

    root.add(group);
    stationMeshes.set(st.id, { group, facing, bodyMat, label, data: st });
  });

  const _yawPos = new THREE.Vector3();
  const LABEL_H = 2.32;
  const LABEL_R = 0.4;

  function updateHighlights(activeStationId, selectedStationId, timeSec, camera) {
    stationMeshes.forEach(({ facing, bodyMat, label }, id) => {
      const isActive = id === activeStationId;
      const isSelected = id === selectedStationId;

      if (isActive) {
        bodyMat.emissiveIntensity = 0.7;
      } else if (isSelected) {
        bodyMat.emissiveIntensity = 0.5;
      } else {
        bodyMat.emissiveIntensity = 0.25;
      }

      if (camera) {
        _yawPos.copy(facing.position);
        facing.parent.localToWorld(_yawPos);
        const dx = camera.position.x - _yawPos.x;
        const dz = camera.position.z - _yawPos.z;
        facing.rotation.y = Math.atan2(dx, dz);
        const len = Math.hypot(dx, dz) || 1;
        label.position.set((dx / len) * LABEL_R, LABEL_H, (dz / len) * LABEL_R);
      }
    });
  }

  const beltGroup = new THREE.Group();
  beltGroup.visible = false;
  root.add(beltGroup);

  const beltCanvas = document.createElement('canvas');
  beltCanvas.width = 64;
  beltCanvas.height = 64;
  const beltCtx = beltCanvas.getContext('2d');
  beltCtx.fillStyle = '#1a1e25';
  beltCtx.fillRect(0, 0, 64, 64);
  beltCtx.fillStyle = '#2b323c';
  for (let y = 0; y < 4; y++) beltCtx.fillRect(0, y * 16 + 2, 64, 5);
  beltCtx.fillStyle = '#10131a';
  for (let y = 0; y < 4; y++) beltCtx.fillRect(0, y * 16 + 8, 64, 2);
  const beltTex = new THREE.CanvasTexture(beltCanvas);
  beltTex.wrapS = THREE.RepeatWrapping;
  beltTex.wrapT = THREE.RepeatWrapping;
  beltTex.colorSpace = THREE.SRGBColorSpace;
  beltTex.anisotropy = 4;
  const beltMat = new THREE.MeshStandardMaterial({
    map: beltTex,
    roughness: 0.85,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2a2f3b, roughness: 0.6, metalness: 0.55 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x8b95a6, roughness: 0.32, metalness: 0.85 });
  const BELT_Y = 0.7;

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x14181f,
    roughness: 0.92,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const rollerMat = new THREE.MeshStandardMaterial({ color: 0x5c6778, roughness: 0.34, metalness: 0.86 });
  const rollerGeo = new THREE.CylinderGeometry(0.028, 0.028, 1, 10);
  const rollers = [];
  const lanePivots = [];
  const up = new THREE.Vector3(0, 1, 0);

  function addSurface(points, width, material, y) {
    const positions = [];
    const uvs = [];
    const indices = [];
    let dist = 0;
    points.forEach((p, i) => {
      const prev = points[Math.max(0, i - 1)];
      const next = points[Math.min(points.length - 1, i + 1)];
      let dx = next.x - prev.x;
      let dz = next.z - prev.z;
      const len = Math.hypot(dx, dz) || 1;
      dx /= len;
      dz /= len;
      const nx = -dz;
      const nz = dx;
      if (i > 0) dist += Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z);
      positions.push(p.x + nx * width * 0.5, y, p.z + nz * width * 0.5);
      positions.push(p.x - nx * width * 0.5, y, p.z - nz * width * 0.5);
      uvs.push(0, dist * 1.6, 1, dist * 1.6);
      if (i > 0) {
        const b = (i - 1) * 2;
        indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    beltGroup.add(new THREE.Mesh(geo, material));
  }

  function addFrame(points, width, openSpans) {
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      if (len < 0.05) continue;
      const angle = Math.atan2(dz, dx);
      const cx = (a.x + b.x) / 2;
      const cz = (a.z + b.z) / 2;
      const px = -Math.sin(angle);
      const pz = Math.cos(angle);
      [-1, 1].forEach((side) => {
        if (openSpans && side > 0 && Math.abs(dz) < Math.abs(dx) * 0.2) {
          return;
        }
        const rail = new THREE.Mesh(new THREE.BoxGeometry(len + 0.03, 0.14, 0.045), steelMat);
        rail.position.set(cx + px * side * (width / 2 + 0.02), BELT_Y + 0.05, cz + pz * side * (width / 2 + 0.02));
        rail.rotation.y = -angle;
        beltGroup.add(rail);
      });
      if (i % 3 === 0) {
        [-1, 1].forEach((side) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, BELT_Y - 0.06, 0.07), frameMat);
          leg.position.set(cx + px * side * (width / 2), (BELT_Y - 0.06) / 2, cz + pz * side * (width / 2));
          beltGroup.add(leg);
        });
        const brace = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.045, 0.05), frameMat);
        brace.position.set(cx, 0.14, cz);
        brace.rotation.y = -angle;
        beltGroup.add(brace);
      }
    }
  }

  function spansExcept(x0, x1, gaps) {
    const spans = [];
    let cursor = x0;
    gaps
      .map(([a, b]) => [Math.max(a, x0), Math.min(b, x1)])
      .filter(([a, b]) => b > a)
      .sort((p, q) => p[0] - q[0])
      .forEach(([a, b]) => {
        if (a > cursor + 0.08) spans.push([cursor, a]);
        cursor = Math.max(cursor, b);
      });
    if (x1 > cursor + 0.08) spans.push([cursor, x1]);
    return spans;
  }

  function makeFloorPlate(text) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, 512, 256);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 512, 256);
    ctx.clip();
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 14;
    for (let x = -280; x < 760; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 90, 256);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(34, 46, 444, 164);
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 8;
    ctx.strokeRect(26, 26, 460, 204);
    ctx.fillStyle = '#111111';
    ctx.font = '700 46px system-ui, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.toUpperCase(), 256, 128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(2.7, 1.45),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.04 })
    );
    plate.rotation.x = -Math.PI / 2;
    return plate;
  }

  function addRoller(x, z, nx, nz, width) {
    const roller = new THREE.Mesh(rollerGeo, rollerMat);
    roller.scale.y = width - 0.12;
    roller.position.set(x, BELT_Y - 0.012, z);
    const axis = new THREE.Vector3(nx, 0, nz).normalize();
    const baseQuat = new THREE.Quaternion().setFromUnitVectors(up, axis);
    roller.quaternion.copy(baseQuat);
    roller.userData.axis = axis;
    roller.userData.baseQuat = baseQuat;
    beltGroup.add(roller);
    rollers.push(roller);
  }

  function sampleRollers(points, width) {
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      if (len < 0.04) continue;
      const nx = -dz / len;
      const nz = dx / len;
      const step = 0.11;
      for (let d = 0.04; d < len - 0.02; d += step) {
        addRoller(a.x + (dx / len) * d, a.z + (dz / len) * d, nx, nz, width);
      }
    }
  }

  const mainStart = RISK_GATES[0].x - 1.35;
  const mainEnd = LANES.T.armX + LANES.T.r + 1.35;
  const mainWidth = 1.6;
  const mainPts = [
    { x: mainStart, z: BELT_Z },
    { x: mainEnd, z: BELT_Z },
  ];
  addSurface(mainPts, mainWidth, beltMat, BELT_Y);
  const exitGaps = Object.values(LANES).map((lane) => [lane.armX + 0.2, lane.armX + lane.r + 0.45]);
  addFrame(mainPts, mainWidth, true);
  spansExcept(mainStart, mainEnd, exitGaps).forEach(([x0, x1]) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.14, 0.045), steelMat);
    rail.position.set((x0 + x1) / 2, BELT_Y + 0.05, BELT_Z + mainWidth / 2 + 0.02);
    beltGroup.add(rail);
  });
  for (let x = mainStart + 1.1; x < mainEnd - 0.4; x += 2.3) {
    const inGap = exitGaps.some(([a, b]) => x > a - 0.15 && x < b + 0.15);
    [-1, 1].forEach((side) => {
      if (inGap && side > 0) return;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, BELT_Y - 0.06, 0.07), frameMat);
      leg.position.set(x, (BELT_Y - 0.06) / 2, BELT_Z + side * (mainWidth / 2));
      beltGroup.add(leg);
    });
  }

  const laneWidth = 0.92;
  ['N', 'A', 'T'].forEach((id) => {
    const visible = lanePoints(id).filter((p) => p.z >= BELT_Z + mainWidth / 2 + 0.02);
    if (visible.length < 2) return;
    addSurface(visible, laneWidth, deckMat, BELT_Y - 0.05);
    addFrame(visible, laneWidth);
    sampleRollers(visible, laneWidth);

    const lane = LANES[id];
    const pivot = new THREE.Group();
    pivot.position.set(lane.armX + 0.12, BELT_Y + 0.02, BELT_Z - mainWidth / 2 + 0.02);
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.14, 10),
      steelMat
    );
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.07), steelMat);
    arm.position.x = 0.46;
    const tip = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.08, 0.13),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.2 })
    );
    tip.position.x = 0.9;
    pivot.add(hub, arm, tip);
    beltGroup.add(pivot);
    lanePivots.push({ id, pivot });

    const end = visible[visible.length - 1];
    const plate = makeFloorPlate(LANES[id].short);
    plate.scale.set(0.78, 0.78, 0.78);
    plate.position.set(end.x, 0.02, end.z + 0.72);
    beltGroup.add(plate);
  });

  function makeBeltTitle() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 1024, 160);
    ctx.fillStyle = 'rgba(11, 16, 22, 0.72)';
    roundRect(ctx, 8, 18, 1008, 124, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 3;
    roundRect(ctx, 8, 18, 1008, 124, 18);
    ctx.stroke();
    ctx.fillStyle = '#e8eef6';
    ctx.font = '700 48px system-ui, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Esteira de Classificação de demandas', 512, 80);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const titleX = (mainStart + mainEnd) / 2 + 0.4;
    const titleZ = BELT_Z + mainWidth / 2 + 1.55;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
    mat.userData.skipDim = true;
    const label = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.12), mat);
    label.rotation.x = -Math.PI / 2;
    label.position.set(titleX, 0.03, titleZ);
    return { label, titleX, titleZ };
  }

  function makeMiniDemandPackage(x, z) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.3, 0.34),
      new THREE.MeshStandardMaterial({ color: 0xb08968, roughness: 0.88, metalness: 0.02 })
    );
    body.position.y = 0.15;
    const flapMat = new THREE.MeshStandardMaterial({ color: 0x9a7048, roughness: 0.9, metalness: 0.02 });
    const flapGeo = new THREE.BoxGeometry(0.48, 0.016, 0.15);
    const flapA = new THREE.Mesh(flapGeo, flapMat);
    flapA.position.set(0, 0.305, -0.08);
    const flapB = new THREE.Mesh(flapGeo, flapMat);
    flapB.position.set(0, 0.305, 0.08);
    const tape = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.022, 0.055),
      new THREE.MeshStandardMaterial({ color: 0xc4a36a, roughness: 0.62, metalness: 0.04 })
    );
    tape.position.y = 0.312;
    const tag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.26, 0.15),
      new THREE.MeshStandardMaterial({
        color: 0xf7f4ee,
        emissive: 0x22d3ee,
        emissiveIntensity: 0.35,
        roughness: 0.5,
      })
    );
    tag.position.set(0, 0.16, 0.172);
    group.add(body, flapA, flapB, tape, tag);
    group.position.set(x, 0.02, z);
    group.rotation.y = Math.PI * 0.18;
    return group;
  }

  const beltTitle = makeBeltTitle();
  beltGroup.add(beltTitle.label);
  beltGroup.add(makeMiniDemandPackage(beltTitle.titleX - 4.15, beltTitle.titleZ));

  // Prédio TRANSPETRO 3D (maquete: bloco único, base 3 andares, grade de janelas + logo).
  (function addBeltOriginBuilding() {
    const floors = 24;
    const darkFloors = 3;
    const colsW = 10;
    const colsD = 8;
    const cell = 40;

    function paintFace(cols, floorsTotal, darkCount, opts = {}) {
      const { crown = true, portico = false } = opts;
      const canvas = document.createElement('canvas');
      canvas.width = cols * cell;
      canvas.height = floorsTotal * cell;
      const ctx = canvas.getContext('2d');
      for (let row = 0; row < floorsTotal; row++) {
        const fromBottom = floorsTotal - 1 - row;
        const dark = fromBottom < darkCount;
        const isCrown = crown && row < 1;
        ctx.fillStyle = dark ? '#8a8176' : '#e8e0d4';
        ctx.fillRect(0, row * cell, canvas.width, cell);
        // pilares / mullions
        for (let c = 0; c <= cols; c++) {
          ctx.fillStyle = dark ? '#6f675e' : '#d4c9ba';
          ctx.fillRect(c * cell - 4, row * cell, 8, cell);
        }
        ctx.fillStyle = dark ? 'rgba(0,0,0,0.14)' : 'rgba(90,80,70,0.18)';
        ctx.fillRect(0, (row + 1) * cell - 3, canvas.width, 3);

        for (let c = 0; c < cols; c++) {
          if (portico && fromBottom === 0) {
            // vãos do térreo (colunata)
            ctx.fillStyle = '#1a1816';
            ctx.fillRect(c * cell + 8, row * cell + 6, cell - 16, cell - 10);
            continue;
          }
          const pad = isCrown ? 6 : 9;
          const x0 = c * cell + pad;
          const y0 = row * cell + (isCrown ? 4 : pad);
          const ww = cell - pad * 2;
          const hh = isCrown ? cell - 10 : cell - pad * 2;
          ctx.fillStyle = dark ? '#3d4a52' : '#2f3a42';
          ctx.fillRect(x0, y0, ww, hh);
          ctx.fillStyle = dark ? 'rgba(180,200,210,0.18)' : 'rgba(160,210,230,0.22)';
          ctx.fillRect(x0 + 1, y0 + 1, ww * 0.4, hh * 0.3);
        }
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      tex.needsUpdate = true;
      return tex;
    }

    const texFront = paintFace(colsW, floors, darkFloors, { crown: true, portico: true });
    const texSide = paintFace(colsD, floors, darkFloors, { crown: true, portico: true });
    const texPlain = paintFace(colsW, floors, darkFloors, { crown: false, portico: false });

    function faceMat(map) {
      const m = new THREE.MeshStandardMaterial({ map, roughness: 0.7, metalness: 0.04 });
      m.userData.skipDim = true;
      return m;
    }
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xcfc6ba, roughness: 0.85, metalness: 0.05 });
    roofMat.userData.skipDim = true;
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x6a635c, roughness: 0.8, metalness: 0.06 });
    groundMat.userData.skipDim = true;

    const W = 1.7;
    const D = 1.4;
    const H = 3.15;
    const baseH = (darkFloors / floors) * H;

    const group = new THREE.Group();
    // corpo principal
    const tower = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), [
      faceMat(texSide),
      faceMat(texSide),
      roofMat,
      groundMat,
      faceMat(texFront),
      faceMat(texPlain),
    ]);
    tower.position.y = H / 2;
    group.add(tower);

    // base um pouco saliente (3 andares)
    const base = new THREE.Mesh(new THREE.BoxGeometry(W * 1.06, baseH, D * 1.06), [
      faceMat(paintFace(colsD, darkFloors, darkFloors, { crown: false, portico: true })),
      faceMat(paintFace(colsD, darkFloors, darkFloors, { crown: false, portico: true })),
      groundMat,
      groundMat,
      faceMat(paintFace(colsW, darkFloors, darkFloors, { crown: false, portico: true })),
      faceMat(paintFace(colsW, darkFloors, darkFloors, { crown: false, portico: true })),
    ]);
    base.position.y = baseH / 2;
    group.add(base);

    // costelas verticais na fachada frontal
    const ribMat = new THREE.MeshStandardMaterial({ color: 0xddd4c6, roughness: 0.65, metalness: 0.05 });
    ribMat.userData.skipDim = true;
    const ribDark = new THREE.MeshStandardMaterial({ color: 0x7a7268, roughness: 0.7, metalness: 0.05 });
    ribDark.userData.skipDim = true;
    for (let i = 0; i <= colsW; i++) {
      const x = -W / 2 + (i / colsW) * W;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.045, H - baseH, 0.06), ribMat);
      rib.position.set(x, baseH + (H - baseH) / 2, D / 2 + 0.02);
      group.add(rib);
      const ribB = new THREE.Mesh(new THREE.BoxGeometry(0.05, baseH, 0.07), ribDark);
      ribB.position.set(x * 1.03, baseH / 2, D * 0.53 + 0.02);
      group.add(ribB);
    }

    // soleira
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(W * 1.2, 0.1, D * 1.25),
      new THREE.MeshStandardMaterial({ color: 0xb0aaa0, roughness: 0.85, metalness: 0.04 })
    );
    pad.position.y = 0.05;
    group.add(pad);

    group.position.set(DEMAND_ORIGIN.x, 0, DEMAND_ORIGIN.z);
    group.rotation.y = Math.PI * 0.22;
    beltGroup.add(group);

    // Logo TRANSPETRO no topo
    new THREE.TextureLoader().load(`${import.meta.env.BASE_URL || '/'}brand/transpetro.jpg`, (src) => {
      const c = document.createElement('canvas');
      c.width = src.image.width;
      c.height = src.image.height;
      const ctx = c.getContext('2d');
      ctx.drawImage(src.image, 0, 0);
      const data = ctx.getImageData(0, 0, c.width, c.height);
      for (let i = 0; i < data.data.length; i += 4) {
        if (data.data[i] < 40 && data.data[i + 1] < 40 && data.data[i + 2] < 40) data.data[i + 3] = 0;
      }
      ctx.putImageData(data, 0, 0);
      const logoTex = new THREE.CanvasTexture(c);
      logoTex.colorSpace = THREE.SRGBColorSpace;
      logoTex.anisotropy = 8;
      logoTex.needsUpdate = true;
      const logoH = 0.78;
      const logoW = logoH * (c.width / c.height);
      const logoMat = new THREE.MeshBasicMaterial({
        map: logoTex,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      logoMat.userData.skipDim = true;
      const logo = new THREE.Mesh(new THREE.PlaneGeometry(logoW, logoH), logoMat);
      logo.position.set(0, H + logoH / 2 + 0.1, 0);
      logo.rotation.y = -group.rotation.y;
      group.add(logo);
    });
  })();

  function makeArch(width, height) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      emissive: 0x000000,
      emissiveIntensity: 0.2,
      roughness: 0.35,
      metalness: 0.45,
    });
    const group = new THREE.Group();
    const postGeo = new THREE.BoxGeometry(0.14, height, 0.14);
    const left = new THREE.Mesh(postGeo, mat);
    left.position.set(0, height / 2, -width / 2);
    const right = new THREE.Mesh(postGeo, mat);
    right.position.set(0, height / 2, width / 2);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(width / 2, 0.075, 8, 22, Math.PI), mat);
    arc.rotation.y = Math.PI / 2;
    arc.position.y = height;
    group.add(left, right, arc);
    return { group, mat };
  }

  const gateVisuals = RISK_GATES.map((gate) => {
    const arch = makeArch(1.85, 1.55);
    arch.group.position.set(gate.x, 0.62, BELT_Z);
    const score = getDemoFlow().scores[gate.id];
    const name = makeLabelSprite(gate.short, '#94a3b8', 0.4, false);
    name.position.set(0, 2.35, 0);
    const scoreLabel = makeLabelSprite(String(score), scoreHex(score), 0.38, false);
    scoreLabel.position.set(0, 1.8, 0);
    scoreLabel.visible = false;
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.16, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x2a2f3b, roughness: 0.45, metalness: 0.62 })
    );
    housing.position.set(0, 1.42, 0);
    const diffMat = new THREE.MeshStandardMaterial({
      color: 0xdfe7ea,
      emissive: 0xffffff,
      emissiveIntensity: 0,
      roughness: 0.4,
    });
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.34), diffMat);
    diffuser.position.set(0, 1.32, 0);
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.055, 0.08, 12),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.22, metalness: 0.5 })
    );
    lens.rotation.z = Math.PI / 2;
    lens.position.set(0.16, 1.42, 0);
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), ledMat);
    led.position.set(0, 1.52, 0.14);
    const flash = new THREE.PointLight(0xffffff, 0, 6, 2);
    flash.position.set(0, 1.25, 0);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.5, 1.05, 8, 1, true), beamMat);
    beam.position.set(0, 0.78, 0);
    arch.group.add(name, scoreLabel, housing, diffuser, lens, led, flash, beam);
    beltGroup.add(arch.group);
    return { id: gate.id, mat: arch.mat, scoreLabel, diffMat, flash, beamMat, ledMat, flashStart: null, shown: null };
  });

  const gatewayRings = {};
  ['apim', 'aigw'].forEach((id) => {
    const st = STATIONS[id];
    const mat = new THREE.MeshBasicMaterial({
      color: 0x7c3aed,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.055, 8, 40), mat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(st.pos[0], 1.2, st.pos[2]);
    ring.scale.setScalar(1.55);
    beltGroup.add(ring);
    gatewayRings[id] = { ring, mat };
  });

  let presentation = 'arquitetura';

  function inBelt(obj) {
    let p = obj;
    while (p) {
      if (p === beltGroup) return true;
      p = p.parent;
    }
    return false;
  }

  function applyDim() {
    const dim = presentation === 'democratizacao';
    root.traverse((obj) => {
      if (!obj.material || inBelt(obj)) return;
      const list = Array.isArray(obj.material) ? obj.material : [obj.material];
      list.forEach((mat) => {
        if (mat.userData.skipDim) return;
        if (mat.userData.baseOpacity == null) {
          mat.userData.baseOpacity = mat.opacity ?? 1;
          mat.userData.baseTransparent = !!mat.transparent;
          mat.userData.baseDepthWrite = mat.depthWrite !== false;
        }
        mat.transparent = dim || mat.userData.baseTransparent;
        mat.opacity = dim ? mat.userData.baseOpacity * 0.2 : mat.userData.baseOpacity;
        mat.depthWrite = dim ? false : mat.userData.baseDepthWrite;
        mat.needsUpdate = true;
      });
    });
  }

  function focusStation(activeStationId) {
    if (presentation !== 'democratizacao') return;
    stationMats.forEach((mat) => {
      if (mat.userData.baseOpacity == null) return;
      const on = activeStationId && mat.userData.stationId === activeStationId;
      mat.transparent = !on || mat.userData.baseTransparent;
      mat.opacity = on ? mat.userData.baseOpacity : mat.userData.baseOpacity * 0.2;
      mat.depthWrite = on ? mat.userData.baseDepthWrite : false;
      mat.needsUpdate = true;
    });
  }

  function setPresentation(mode) {
    presentation = mode;
    beltGroup.visible = mode !== 'arquitetura';
    applyDim();
  }

  function updateFlow(play, timeSec) {
    if (!beltGroup.visible || !play) return;
    beltTex.offset.y = -timeSec * BELT_SPEED * 1.6;
    const spin = timeSec * BELT_SPEED * 1.7;
    rollers.forEach((roller) => {
      roller.quaternion.copy(roller.userData.baseQuat);
      roller.rotateOnAxis(up, spin);
    });
    lanePivots.forEach((lane) => {
      const armed = play.flow.band === lane.id;
      const target = armed ? -Math.PI / 2 : 0;
      lane.pivot.rotation.y += (target - lane.pivot.rotation.y) * 0.14;
    });
    const steps = play.flow.steps;
    gateVisuals.forEach((gate) => {
      const revealed = !!play.seen?.[gate.id];
      const blocking = play.holding === gate.id;
      if (blocking && gate.flashStart == null) gate.flashStart = timeSec;
      if (!blocking) gate.flashStart = null;
      const age = gate.flashStart == null ? 1 : timeSec - gate.flashStart;
      const burst = Math.max(0, 1 - age / 0.22);
      gate.diffMat.emissiveIntensity = burst * 4;
      gate.flash.intensity = burst * burst * 40;
      gate.beamMat.opacity = burst * 0.55;
      gate.ledMat.color.setHex(burst > 0.05 ? 0xffffff : 0x22d3ee);
      const score = play.flow.scores[gate.id];
      if (gate.shown !== score) {
        gate.shown = score;
        relabel(gate.scoreLabel, String(score), scoreHex(score));
      }
      const color = revealed ? scoreColor(score) : 0x64748b;
      gate.mat.color.setHex(color);
      gate.mat.emissive.setHex(revealed ? color : 0x000000);
      gate.mat.emissiveIntensity = revealed ? 0.55 : 0.05;
      gate.scoreLabel.visible = revealed;
    });
    Object.entries(gatewayRings).forEach(([id, ring]) => {
      const stepIndex = steps.findIndex((s) => s.kind === 'station' && s.id === id);
      const reached = stepIndex >= 0 && play.index >= stepIndex;
      const closing = play.step.kind === 'station' && play.step.id === id;
      const t = closing ? play.frac : reached ? 1 : 0;
      ring.ring.visible = t > 0;
      ring.mat.opacity = 0.15 + 0.8 * t;
      ring.ring.scale.setScalar(1.55 - 0.45 * t);
    });
  }

  function resetDemoVisuals() {
    gateVisuals.forEach((gate) => {
      gate.flashStart = null;
      gate.shown = null;
    });
  }

  return {
    root,
    clickable,
    stationMeshes,
    showTravel,
    setPresentation,
    resetDemoVisuals,
    updateHighlights(activeStationId, selectedStationId, timeSec, camera, flow) {
      updateHighlights(activeStationId, selectedStationId, timeSec, camera);
      focusStation(activeStationId);
      updateFlow(flow, timeSec);
    },
  };
}
