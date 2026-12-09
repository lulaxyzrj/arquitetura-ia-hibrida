import * as THREE from 'three';
import './style.css';

import { createSimEngine } from './sim/engine.js';
import { STATIONS } from './sim/scenarios.js';
import {
  demoElapsedSec,
  getDemoCaseId,
  onDemoCase,
  playbackDemocratization,
  resetDemoPlayback,
  scoreWord,
  setDemoCase,
} from './sim/democratizacao.js';
import { createWorld } from './scene/world.js';
import { createToken } from './scene/token.js';
import { CAMERA_VIEWS, createCameraRig } from './scene/cameras.js';
import { mountTopbar } from './ui/topbar.js';
import { mountControls } from './ui/controls.js';
import { mountSidepanel } from './ui/sidepanel.js';
import { mountBottombar } from './ui/bottombar.js';
import { mountFallback } from './ui/fallback.js';

const engine = createSimEngine();

const sceneHost = document.getElementById('scene');
const stageTop = document.getElementById('stage-top');
const stageCams = document.getElementById('stage-cams');
const stageNote = document.getElementById('stage-note');
const viewSwitch = document.getElementById('view-switch');
const journeySwitch = document.getElementById('journey-switch');
const viewDemo = document.getElementById('view-demo');

let appView = 'arquitetura';

const fallback = mountFallback(
  document.getElementById('fallback'),
  document.getElementById('fallback-diagram'),
  document.getElementById('fallback-reload'),
  engine
);

let cameraRig = null;
let world = null;
let token = null;
let renderer = null;
let scene = null;
let camera = null;
let webglOk = false;

function focusStation3D(stationId) {
  if (!cameraRig || !STATIONS[stationId]) return;
  const p = STATIONS[stationId].pos;
  cameraRig.focusPoint(new THREE.Vector3(p[0], 0.8, p[2]));
}

const controlsUI = mountControls(document.getElementById('controls'), engine);
const sidepanel = mountSidepanel(document.getElementById('side'), engine, focusStation3D);
const bottombar = mountBottombar(document.getElementById('bottom'), engine);
const topbar = mountTopbar(
  document.getElementById('topbar'),
  engine,
  () => {
    cameraRig?.setView('overview');
    updateCamButtons();
  },
  () => {
    resetDemoPlayback();
    world?.resetDemoVisuals?.();
    if (appView === 'democratizacao' || appView === 'combinada') sidepanel.showFlow();
  }
);

function setAppView(id) {
  appView = id;
  viewDemo.hidden = true;
  sceneHost.style.visibility = 'visible';
  stageCams.hidden = false;
  stageTop.hidden = false;
  stageNote.hidden = false;
  world?.setPresentation(id);
  token?.setDimmed(false);
  viewSwitch.querySelectorAll('button').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.appView === id);
  });
  journeySwitch.hidden = id !== 'democratizacao' && id !== 'combinada';
  if (id === 'arquitetura') {
    sidepanel.showTechnical();
    controlsUI.highlightGate(null);
  } else {
    engine.selectStation(null);
    sidepanel.showFlow();
  }
  controlsUI.setViewMode(id);
  const cam = id === 'democratizacao' ? 'democratizacao' : id === 'combinada' ? 'combinada' : 'overview';
  cameraRig?.setView(cam);
  updateCamButtons();
  renderHud(engine.state);
}

function renderHud(state) {
  const cur = state.journey.steps[state.stepIndex] || state.journey.steps[0];
  const isCloud = state.journey.target === 'cloud';
  if (appView === 'democratizacao' || appView === 'combinada') {
    renderDemoHud(playbackDemocratization(demoElapsedSec()));
    return;
  }
  stageTop.innerHTML = `
    <div class="hud-pill ${isCloud ? 'route-cloud' : 'route-onprem'}">
      <span>Rota ativa:</span>
      <b>${isCloud ? 'Nuvem Azure (Brazil South)' : 'On-Premises (Arc / Azure Local)'}</b>
    </div>
    <div class="hud-pill">
      <span>Passo atual:</span>
      <b>${cur.title}</b>
    </div>
  `;
  stageNote.textContent = 'Arraste para girar · scroll para zoom · clique numa estação para inspecionar';
}

function renderDemoHud(play) {
  const step = play.step;
  const flow = play.flow;
  const where = flow.target === 'cloud' ? 'Nuvem' : 'Perímetro';
  const viewName = appView === 'combinada' ? 'Combinada' : 'Democratização do Desenvolvimento de Aplicações';
  if (step.kind === 'gate') {
    const tone = step.score <= 2 ? 'low' : step.score === 3 ? 'mid' : 'high';
    controlsUI.highlightGate(step.id);
    stageTop.innerHTML = `
      <div class="hud-pill">
        <span>${viewName} · portão ${step.order}/6</span>
        <b>${step.question}</b>
      </div>
      <div class="hud-pill score-${tone}">
        <span>${step.title}:</span>
        <b>${step.score} de 4 · ${scoreWord(step.score)}</b>
      </div>
    `;
    stageNote.textContent = step.level
      ? `${step.level} Autonomia 4 ou Acesso 4 força a faixa TI.`
      : 'A nota entra na faixa. Autonomia 4 ou Acesso 4 força a faixa TI.';
    return;
  }
  controlsUI.highlightGate(null);
  if (step.kind === 'band') {
    stageTop.innerHTML = `
      <div class="hud-pill">
        <span>${viewName}:</span>
        <b>${step.title}</b>
      </div>
    `;
    stageNote.textContent = step.detail;
    return;
  }
  stageTop.innerHTML = `
    <div class="hud-pill">
      <span>${viewName}:</span>
      <b>${step.title}</b>
    </div>
    <div class="hud-pill ${flow.target === 'cloud' ? 'route-cloud' : 'route-onprem'}">
      <span>Faixa ${flow.band}:</span>
      <b>${where}</b>
    </div>
  `;
  stageNote.textContent = step.detail;
}

function mountCamButtons() {
  stageCams.innerHTML = CAMERA_VIEWS.filter((v) => !v.hidden)
    .map((v) => `<button type="button" data-view="${v.id}">${v.label}</button>`)
    .join('');
  stageCams.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      cameraRig?.setView(btn.dataset.view);
      updateCamButtons();
    });
  });
  updateCamButtons();
}

function updateCamButtons() {
  const active = cameraRig ? cameraRig.getActiveView() : 'overview';
  stageCams.querySelectorAll('button').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === active);
  });
}

function initWebGL() {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(sceneHost.clientWidth || 800, sceneHost.clientHeight || 500);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    sceneHost.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0b1016, 0.014);

    camera = new THREE.PerspectiveCamera(
      44,
      (sceneHost.clientWidth || 800) / Math.max(1, sceneHost.clientHeight || 500),
      0.1,
      140
    );

    cameraRig = createCameraRig(camera, renderer.domElement);
    world = createWorld(scene);
    token = createToken(scene);

    mountCamButtons();
    setAppView(appView);

    // Raycaster para selecionar estações no clique
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    renderer.domElement.addEventListener('pointerdown', (e) => {
      downX = e.clientX;
      downY = e.clientY;
    });

    renderer.domElement.addEventListener('pointerup', (e) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(world.clickable, false);
      if (hits.length > 0) {
        const stationId = hits[0].object.userData.stationId;
        engine.selectStation(stationId);
        focusStation3D(stationId);
      }
    });

    renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      webglOk = false;
      fallback.show();
    });

    const resize = () => {
      if (!renderer || !camera) return;
      const w = sceneHost.clientWidth || 1;
      const h = sceneHost.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', resize);
    new ResizeObserver(resize).observe(sceneHost);

    webglOk = true;
  } catch (err) {
    console.warn('WebGL indisponível, ativando fallback:', err);
    webglOk = false;
    fallback.show();
  }
}

viewSwitch.querySelectorAll('button').forEach((btn) => {
  btn.addEventListener('click', () => setAppView(btn.dataset.appView));
});

function paintJourney() {
  const id = getDemoCaseId();
  journeySwitch.querySelectorAll('button').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.case === id);
  });
}
journeySwitch.querySelectorAll('button').forEach((btn) => {
  btn.addEventListener('click', () => setDemoCase(btn.dataset.case));
});
onDemoCase(() => {
  paintJourney();
  world?.resetDemoVisuals?.();
});
paintJourney();

initWebGL();
setAppView(appView);
renderHud(engine.state);

// Reage às mudanças da engine (UI completa só em eventos discretos; barra em tick)
engine.subscribe((state, reason) => {
  if (reason === 'tick') {
    bottombar.render(state);
    return;
  }
  topbar.render(state);
  controlsUI.render(state);
  sidepanel.render(state);
  bottombar.render(state);
  renderHud(state);
  fallback.render(state);

});

// Loop principal (roda a simulação mesmo no modo fallback sem WebGL)
let lastTime = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  engine.tick(dt);

  if (webglOk && renderer && scene && camera && world && token && cameraRig) {
    const wallSec = now / 1000;
    const demoSec = demoElapsedSec(now);
    const activeStep = engine.state.journey.steps[engine.state.stepIndex];
    let tokenPos;
    let flow = null;
    let activeId = activeStep?.stationId;
    if (appView === 'arquitetura') {
      tokenPos = token.update(engine.state, wallSec);
      const steps = engine.state.journey.steps;
      const idx = Math.min(engine.state.stepIndex, Math.max(0, steps.length - 1));
      const nextIdx = Math.min(idx + 1, Math.max(0, steps.length - 1));
      if (!steps.length || idx === nextIdx) world.showTravel(null, null);
      else {
        const a = STATIONS[steps[idx].stationId].pos;
        const b = STATIONS[steps[nextIdx].stationId].pos;
        world.showTravel([a[0], 0.55, a[2]], [b[0], 0.55, b[2]]);
      }
      world.updateHighlights(activeId, engine.state.selectedStationId, wallSec, camera, null);
    } else {
      flow = playbackDemocratization(demoSec);
      tokenPos = flow.onBelt
        ? token.place(flow.beltPos, flow.yaw, flow.appearance)
        : token.ride(flow.from, flow.to, flow.frac, demoSec, flow.appearance);
      world.showTravel(flow.onBelt ? null : flow.from, flow.onBelt ? null : flow.to);
      activeId = flow.step.kind === 'station' ? flow.step.id : null;
      renderDemoHud(flow);
      bottombar.renderFlow(flow);
      sidepanel.renderFlow(flow);
      world.updateHighlights(activeId, engine.state.selectedStationId, demoSec, camera, flow);
    }
    cameraRig.update(tokenPos);
    renderer.render(scene, camera);
  }
}

requestAnimationFrame(loop);
