import { LAYERS, STATIONS, ZONES } from '../sim/scenarios.js';
import { scoreWord } from '../sim/democratizacao.js';

export function mountSidepanel(el, engine, onFocusStation) {
  el.innerHTML = `
    <section class="sec" id="sec-decision">
      <div class="sec-title"><span>Decisão</span><span id="dec-badge"></span></div>
      <p id="dec-reason"></p>
      <dl class="kv" id="dec-kv"></dl>
    </section>

    <section class="sec" id="sec-station">
      <div class="sec-title"><span>Estação em Foco</span><span id="st-zone"></span></div>
      <strong id="st-name" style="font-size:13px"></strong>
      <p id="st-role" style="margin:0;font-size:11.5px;line-height:1.45;color:var(--muted)"></p>
      <small id="st-dr" style="font-family:var(--mono);font-size:10.5px;color:var(--cyan)"></small>
      <div class="guardrails" id="st-guards"></div>
    </section>

    <section class="sec" id="sec-steps">
      <div class="sec-title"><span>Passos da Jornada</span><span id="steps-count"></span></div>
      <div class="step-list" id="step-list"></div>
    </section>

    <section class="sec" id="sec-logs">
      <div class="sec-title"><span>Telemetria Simulada</span></div>
      <div class="log-box" id="log-box"></div>
    </section>
  `;

  const decBadge = el.querySelector('#dec-badge');
  const decReason = el.querySelector('#dec-reason');
  const decKv = el.querySelector('#dec-kv');
  const stZone = el.querySelector('#st-zone');
  const stName = el.querySelector('#st-name');
  const stRole = el.querySelector('#st-role');
  const stDr = el.querySelector('#st-dr');
  const stGuards = el.querySelector('#st-guards');
  const stepsCount = el.querySelector('#steps-count');
  const stepList = el.querySelector('#step-list');
  const logBox = el.querySelector('#log-box');

  let showingFlow = false;
  let lastFlowFocus = '';
  let lastFlowIndex = -1;
  let lastFlowCase = '';

  function paintStation(st) {
    const z = ZONES[st.zone];
    const layerName = st.layer != null ? LAYERS[st.layer] : null;
    const layerBadge =
      st.layer != null
        ? `<span class="badge ${z.badge}">Camada ${st.layer}${layerName ? ` · ${layerName}` : ''}</span>`
        : `<span class="badge ${z.badge}">${z.id.toUpperCase()}</span>`;
    stZone.innerHTML = layerBadge;
    stName.innerHTML = st.icon
      ? `<img class="az-icon" alt="" src="${import.meta.env.BASE_URL}icons/${st.icon}" /> ${st.name}`
      : st.name;
    stRole.textContent = st.role;
    stDr.textContent = st.dr;
    stGuards.innerHTML = st.guardrails.map((g) => `<span class="chip">${g}</span>`).join('');
  }

  function paintGateFocus(step) {
    const tone = step.score <= 2 ? 'cloud' : step.score === 3 ? 'edge' : 'onprem';
    stZone.innerHTML = `<span class="badge ${tone}">PORTÃO ${step.order}/6</span>`;
    stName.textContent = step.title;
    stRole.textContent = step.level || step.question;
    stDr.textContent = `${step.question} · nota ${step.score} de 4 (${scoreWord(step.score)})`;
    stGuards.innerHTML = `<span class="chip">Classificação da demanda</span>`;
  }

  function paintBandFocus(step) {
    stZone.innerHTML = `<span class="badge agent">FAIXA</span>`;
    stName.textContent = step.title;
    stRole.textContent = step.detail;
    stDr.textContent = 'Saída da esteira de classificação';
    stGuards.innerHTML = `<span class="chip">Encaminhamento</span>`;
  }

  function paintIdleFocus() {
    stZone.innerHTML = `<span class="badge">ESTEIRA</span>`;
    stName.textContent = 'Classificação em curso';
    stRole.textContent = 'A demanda passa pelos portões. A estação aparece quando o pacote chega a um componente.';
    stDr.textContent = 'Democratização · esteira de classificação';
    stGuards.innerHTML = '';
  }

  function renderDecision(state) {
    const j = state.journey;
    const isCloud = j.target === 'cloud';
    decBadge.innerHTML = `<span class="badge ${isCloud ? 'cloud' : 'onprem'}">${
      isCloud ? 'Nuvem Azure' : 'On-Premises'
    }</span>`;
    decReason.textContent = j.reasons.join(' · ');

    const mcpLabel =
      state.config.mode === 'agent'
        ? j.useLocalMcp
          ? 'MCP Local (stdio)'
          : 'MCP Remoto (API Gateway)'
        : 'N/A (Chat/RAG)';

    decKv.innerHTML = `
      <dt>Modo</dt><dd>${state.config.mode === 'agent' ? 'Agente + Tools' : 'Usuário / RAG'}</dd>
      <dt>Classificação</dt><dd>${state.config.classification.toUpperCase()}</dd>
      <dt>Protocolo MCP</dt><dd>${mcpLabel}</dd>
      <dt>Latência estimada</dt><dd>${j.totalLatencyMs} ms</dd>
      <dt>Tokens simulados</dt><dd>${j.simulatedTokens.toLocaleString('pt-BR')}</dd>
    `;
  }

  function renderTechnicalSteps(state) {
    const j = state.journey;
    stepsCount.textContent = `${state.stepIndex + 1} / ${j.steps.length}`;
    stepList.innerHTML = j.steps
      .map((s, idx) => {
        const cls = idx === state.stepIndex ? 'current' : idx < state.stepIndex ? 'done' : '';
        return `
          <div class="step-item ${cls}" data-step="${idx}">
            <span class="step-idx">${String(idx + 1).padStart(2, '0')}</span>
            <div class="step-body">
              <strong>${s.title}</strong>
              <span>${STATIONS[s.stationId].short}</span>
            </div>
          </div>
        `;
      })
      .join('');

    stepList.querySelectorAll('.step-item').forEach((node) => {
      node.addEventListener('click', () => {
        const idx = Number(node.dataset.step);
        engine.jumpToStep(idx);
        onFocusStation?.(j.steps[idx].stationId);
      });
    });
  }

  function renderLogs(state, limit = 12) {
    logBox.innerHTML = state.logs
      .slice(0, limit)
      .map((l, i) => `<div><span class="ts">[${l.ts}]</span> <span class="${i === 0 ? 'hi' : ''}">${l.msg}</span></div>`)
      .join('');
  }

  function render(state) {
    renderDecision(state);

    if (showingFlow) {
      if (state.selectedStationId && STATIONS[state.selectedStationId]) {
        paintStation(STATIONS[state.selectedStationId]);
        lastFlowFocus = `select:${state.selectedStationId}`;
      }
      renderLogs(state, 8);
      return;
    }

    const activeStep = jSafeStep(state);
    const stationId = state.selectedStationId || activeStep?.stationId;
    if (stationId && STATIONS[stationId]) paintStation(STATIONS[stationId]);

    renderTechnicalSteps(state);
    renderLogs(state);
  }

  function jSafeStep(state) {
    return state.journey.steps[state.stepIndex] || state.journey.steps[0];
  }

  function renderFlow(play) {
    showingFlow = true;
    const steps = play.flow.steps;
    const caseId = play.flow.band || play.flow.tool || '';
    const indexChanged = play.index !== lastFlowIndex || caseId !== lastFlowCase;

    if (indexChanged) {
      if (engine.state.selectedStationId) engine.selectStation(null);
      lastFlowIndex = play.index;
      lastFlowCase = caseId;
      lastFlowFocus = '';
      stepsCount.textContent = `${play.index + 1} / ${steps.length}`;
      stepList.innerHTML = steps
        .map((s, idx) => {
          const cls = idx === play.index ? 'current' : idx < play.index ? 'done' : '';
          const sub =
            s.kind === 'gate'
              ? `nota ${s.score} · ${s.level || ''}`
              : s.kind === 'band'
                ? 'faixa'
                : '';
          return `
            <div class="step-item ${cls}">
              <span class="step-idx">${String(idx + 1).padStart(2, '0')}</span>
              <div class="step-body">
                <strong>${s.title}</strong>
                ${sub ? `<span>${sub}</span>` : ''}
              </div>
            </div>
          `;
        })
        .join('');
    }

    const selected = engine.state.selectedStationId;
    const focusKey = selected
      ? `select:${selected}`
      : `${play.step.kind}:${play.step.id || play.step.title}:${play.step.score || ''}`;

    if (focusKey === lastFlowFocus) return;
    lastFlowFocus = focusKey;

    if (selected && STATIONS[selected]) {
      paintStation(STATIONS[selected]);
      return;
    }
    if (play.step.kind === 'station' && STATIONS[play.step.id]) {
      paintStation(STATIONS[play.step.id]);
      return;
    }
    if (play.step.kind === 'gate') {
      paintGateFocus(play.step);
      return;
    }
    if (play.step.kind === 'band') {
      paintBandFocus(play.step);
      return;
    }
    paintIdleFocus();
  }

  function showTechnical() {
    showingFlow = false;
    lastFlowFocus = '';
    lastFlowIndex = -1;
    lastFlowCase = '';
    render(engine.state);
  }

  function showFlow() {
    showingFlow = true;
    lastFlowFocus = '';
    lastFlowIndex = -1;
    lastFlowCase = '';
    paintIdleFocus();
  }

  render(engine.state);
  return { render, renderFlow, showTechnical, showFlow };
}
