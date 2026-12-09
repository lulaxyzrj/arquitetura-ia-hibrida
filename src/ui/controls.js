import { CLASSIFICATIONS, PRESETS } from '../sim/scenarios.js';
import { RISK_GATES } from '../sim/democratizacao.js';

export function mountControls(el, engine) {
  el.innerHTML = `
    <div id="controls-technical">
      <section class="sec">
        <div class="sec-title"><span>Modo da Jornada</span><span id="lbl-mode"></span></div>
        <div class="seg" id="seg-mode">
          <button type="button" data-mode="user">Usuário (Chat/RAG)</button>
          <button type="button" data-mode="agent">Agente (MCP)</button>
        </div>
      </section>

      <section class="sec">
        <div class="sec-title"><span>Classificação do Dado</span><span id="lbl-cls"></span></div>
        <div class="seg four" id="seg-cls">
          ${CLASSIFICATIONS.map(
            (c) => `<button type="button" data-cls="${c.id}">${c.label}</button>`
          ).join('')}
        </div>
        <label class="toggle-row" id="row-anon">
          <span>Anonimizado na borda<small>Permite Confidencial ir à nuvem (DR-0001)</small></span>
          <input type="checkbox" id="chk-anon" />
        </label>
      </section>

      <section class="sec">
        <div class="sec-title"><span>Gatilhos On-Prem &amp; MCP</span></div>
        <label class="toggle-row">
          <span>Latência rígida (&lt; 50 ms)<small>Desloca inferência para SLM local</small></span>
          <input type="checkbox" id="chk-latency" />
        </label>
        <label class="toggle-row">
          <span>Modo desconectado (air-gap)<small>Opera 100% no perímetro Arc / Azure Local</small></span>
          <input type="checkbox" id="chk-disconnect" />
        </label>
        <div id="mcp-wrap">
          <div class="sec-title" style="margin-top:4px"><span>Ferramenta MCP (Agente)</span></div>
          <div class="seg" id="seg-mcp">
            <button type="button" data-mcp="remote">MCP Remoto (API Gateway)</button>
            <button type="button" data-mcp="local">MCP Local (stdio)</button>
          </div>
        </div>
      </section>

      <section class="sec">
        <div class="sec-title"><span>Execução</span></div>
        <div class="btn-row">
          <button class="btn primary" id="btn-play" type="button">Pausar</button>
          <button class="btn" id="btn-step" type="button">Passo +1</button>
        </div>
        <div class="range-wrap">
          <span style="color:var(--muted);font-size:11px">Velocidade</span>
          <input type="range" id="rng-speed" min="0.5" max="2.5" step="0.25" value="1" />
          <code id="lbl-speed">1.0x</code>
        </div>
      </section>

      <section class="sec">
        <div class="sec-title"><span>Cenários Preset</span></div>
        <div class="preset-list" id="preset-list">
          ${PRESETS.map(
            (p) => `
            <button type="button" class="preset-btn" data-preset="${p.id}">
              <strong>${p.name}</strong>
              <span>${p.desc}</span>
            </button>`
          ).join('')}
        </div>
      </section>
    </div>

    <div id="controls-criteria" hidden>
      <section class="sec criteria-legend">
        <div class="sec-title">
          <span>Esteira de classificação</span>
          <span class="criteria-scale">1–4</span>
        </div>
        <p class="criteria-lead">
          A demanda passa por seis portões. Nota 1–2 é verde, 3 é âmbar, 4 é vermelho.
          Autonomia 4 ou Acesso 4 força a faixa TI.
        </p>
        <div class="criteria-table" role="table" aria-label="Critérios da esteira">
          ${RISK_GATES.map(
            (gate) => `
            <article class="criteria-card" data-gate="${gate.id}">
              <header>
                <strong>${gate.order}. ${gate.short}</strong>
                <span>${gate.question}</span>
              </header>
              <p>${gate.blurb}</p>
              <ol>
                <li><b>1</b> ${gate.levels[1]}</li>
                <li><b>2</b> ${gate.levels[2]}</li>
                <li><b>3</b> ${gate.levels[3]}</li>
                <li><b>4</b> ${gate.levels[4]}</li>
              </ol>
            </article>`
          ).join('')}
        </div>
      </section>
    </div>
  `;

  const technical = el.querySelector('#controls-technical');
  const criteria = el.querySelector('#controls-criteria');
  const modeBtns = [...el.querySelectorAll('#seg-mode button')];
  const clsBtns = [...el.querySelectorAll('#seg-cls button')];
  const mcpBtns = [...el.querySelectorAll('#seg-mcp button')];
  const presetBtns = [...el.querySelectorAll('.preset-btn')];

  const chkAnon = el.querySelector('#chk-anon');
  const rowAnon = el.querySelector('#row-anon');
  const chkLatency = el.querySelector('#chk-latency');
  const chkDisconnect = el.querySelector('#chk-disconnect');
  const mcpWrap = el.querySelector('#mcp-wrap');
  const btnPlay = el.querySelector('#btn-play');
  const btnStep = el.querySelector('#btn-step');
  const rngSpeed = el.querySelector('#rng-speed');
  const lblSpeed = el.querySelector('#lbl-speed');
  const lblMode = el.querySelector('#lbl-mode');
  const lblCls = el.querySelector('#lbl-cls');

  modeBtns.forEach((b) =>
    b.addEventListener('click', () => engine.setConfig({ mode: b.dataset.mode }))
  );
  clsBtns.forEach((b) =>
    b.addEventListener('click', () => engine.setConfig({ classification: b.dataset.cls }))
  );
  mcpBtns.forEach((b) =>
    b.addEventListener('click', () => engine.setConfig({ mcpMode: b.dataset.mcp }))
  );
  presetBtns.forEach((b) =>
    b.addEventListener('click', () => engine.applyPreset(b.dataset.preset))
  );

  chkAnon.addEventListener('change', () => engine.setConfig({ anonymized: chkAnon.checked }));
  chkLatency.addEventListener('change', () => engine.setConfig({ strictLatency: chkLatency.checked }));
  chkDisconnect.addEventListener('change', () => engine.setConfig({ disconnected: chkDisconnect.checked }));

  btnPlay.addEventListener('click', () => engine.togglePlay());
  btnStep.addEventListener('click', () => engine.stepForward());
  rngSpeed.addEventListener('input', () => engine.setSpeed(rngSpeed.value));

  function setViewMode(view) {
    const demo = view === 'democratizacao' || view === 'combinada';
    technical.hidden = demo;
    criteria.hidden = !demo;
  }

  function highlightGate(gateId) {
    el.querySelectorAll('.criteria-card').forEach((card) => {
      card.classList.toggle('active', !!gateId && card.dataset.gate === gateId);
    });
  }

  function render(state) {
    const c = state.config;
    lblMode.textContent = c.mode === 'agent' ? 'Agente' : 'Usuário';
    lblCls.textContent = c.classification.toUpperCase();

    modeBtns.forEach((b) => {
      const on = b.dataset.mode === c.mode;
      b.classList.toggle('active', on);
      b.classList.toggle('agent-mode', on && c.mode === 'agent');
    });

    clsBtns.forEach((b) => {
      const on = b.dataset.cls === c.classification;
      b.classList.toggle('active', on);
      b.classList.toggle('cls-secreto', on && c.classification === 'secreto');
      b.classList.toggle('cls-confidencial', on && c.classification === 'confidencial');
    });

    chkAnon.checked = !!c.anonymized;
    rowAnon.style.opacity = c.classification === 'confidencial' ? '1' : '0.45';

    chkLatency.checked = !!c.strictLatency;
    chkDisconnect.checked = !!c.disconnected;

    mcpWrap.style.display = c.mode === 'agent' ? 'block' : 'none';
    mcpBtns.forEach((b) => {
      const activeVal = c.disconnected ? 'local' : c.mcpMode;
      b.classList.toggle('active', b.dataset.mcp === activeVal);
    });

    btnPlay.textContent = state.playing ? 'Pausar' : 'Reproduzir';
    rngSpeed.value = String(state.speed);
    lblSpeed.textContent = `${state.speed.toFixed(2).replace(/0$/, '')}x`;

    presetBtns.forEach((b) => b.classList.toggle('active', b.dataset.preset === state.presetId));
  }

  render(engine.state);
  return { render, setViewMode, highlightGate };
}
