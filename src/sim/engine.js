import { evaluateJourney, PRESETS, STATIONS } from './scenarios.js';

/**
 * Engine de simulação determinística (independente de WebGL).
 * Controla estado, avanço por passo, interpolação do token e emissão de telemetria.
 */
export function createSimEngine() {
  const listeners = new Set();

  const state = {
    presetId: PRESETS[0].id,
    config: { ...PRESETS[0].config },
    journey: null,
    playing: true,
    speed: 1.0,
    stepIndex: 0,
    segmentProgress: 0, // 0..1 entre stepIndex e stepIndex+1
    completedRuns: 0,
    selectedStationId: null,
    logs: [],
    status: 'running', // running | paused | done
  };

  function recompute(reset = true) {
    state.journey = evaluateJourney(state.config);
    if (reset) {
      state.stepIndex = 0;
      state.segmentProgress = 0;
      state.status = state.playing ? 'running' : 'paused';
      pushLog(
        `Jornada recalculada: ${state.config.mode === 'agent' ? 'Agente' : 'Usuário'} → ${
          state.journey.target === 'cloud' ? 'NUVEM' : 'ON-PREM'
        } (${state.journey.steps.length} passos)`
      );
    }
    emit('config');
  }

  function pushLog(msg) {
    const now = new Date();
    const ts = now.toTimeString().slice(0, 8);
    state.logs.unshift({ ts, msg });
    if (state.logs.length > 28) state.logs.length = 28;
  }

  function emit(reason = 'tick') {
    for (const fn of listeners) fn(state, reason);
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function setConfig(patch) {
    state.config = { ...state.config, ...patch };
    state.presetId = null;
    recompute(true);
  }

  function applyPreset(presetId) {
    const p = PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    state.presetId = p.id;
    state.config = { ...p.config };
    state.playing = true;
    recompute(true);
  }

  function togglePlay() {
    if (state.status === 'done') {
      state.stepIndex = 0;
      state.segmentProgress = 0;
      state.playing = true;
      state.status = 'running';
    } else {
      state.playing = !state.playing;
      state.status = state.playing ? 'running' : 'paused';
    }
    emit('playback');
  }

  function stepForward() {
    const lastIdx = state.journey.steps.length - 1;
    state.playing = false;
    state.status = 'paused';
    state.segmentProgress = 0;
    if (state.stepIndex < lastIdx) {
      state.stepIndex += 1;
      const cur = state.journey.steps[state.stepIndex];
      pushLog(`Passo ${state.stepIndex + 1}: ${cur.title}`);
    } else {
      state.stepIndex = 0;
      pushLog('Ciclo reiniciado no passo 1');
    }
    emit('step');
  }

  function jumpToStep(idx) {
    const max = state.journey.steps.length - 1;
    state.stepIndex = Math.max(0, Math.min(max, idx));
    state.segmentProgress = 0;
    const cur = state.journey.steps[state.stepIndex];
    state.selectedStationId = cur.stationId;
    pushLog(`Foco no passo ${state.stepIndex + 1}: ${cur.title}`);
    emit('step');
  }

  function resetRun() {
    state.stepIndex = 0;
    state.segmentProgress = 0;
    state.playing = true;
    state.status = 'running';
    pushLog('Simulação reiniciada');
    emit('playback');
  }

  function setSpeed(v) {
    state.speed = Math.max(0.25, Math.min(3.0, Number(v) || 1));
    emit('playback');
  }

  function selectStation(stationId) {
    state.selectedStationId = stationId && STATIONS[stationId] ? stationId : null;
    emit('select');
  }

  function tick(dtSeconds) {
    if (!state.playing || !state.journey) return;
    const steps = state.journey.steps;
    const lastIdx = steps.length - 1;
    if (lastIdx <= 0) return;

    // 1.35s base per hop adjusted by speed
    const stepDuration = 1.35 / state.speed;
    state.segmentProgress += dtSeconds / stepDuration;

    if (state.segmentProgress >= 1) {
      state.segmentProgress -= 1;
      if (state.stepIndex < lastIdx) {
        state.stepIndex += 1;
        const cur = steps[state.stepIndex];
        pushLog(`[${STATIONS[cur.stationId].short}] ${cur.title}`);
        if (state.stepIndex === lastIdx) {
          state.completedRuns += 1;
          // breve pausa visual no destino antes de reiniciar
          state.segmentProgress = 0;
        }
        emit('step');
      } else {
        // Loop suave para manter a cena viva como o carrossel Makeen
        state.stepIndex = 0;
        state.segmentProgress = 0;
        pushLog('Novo ciclo iniciado');
        emit('step');
      }
    } else {
      emit('tick');
    }
  }

  function getOverallProgress() {
    const total = Math.max(1, state.journey.steps.length - 1);
    return Math.min(1, (state.stepIndex + state.segmentProgress) / total);
  }

  recompute(true);

  return {
    state,
    subscribe,
    setConfig,
    applyPreset,
    togglePlay,
    stepForward,
    jumpToStep,
    resetRun,
    setSpeed,
    selectStation,
    tick,
    getOverallProgress,
  };
}
