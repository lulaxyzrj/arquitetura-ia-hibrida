import { STATIONS } from '../sim/scenarios.js';

export function mountBottombar(el, engine) {
  el.innerHTML = `
    <div class="timeline">
      <span id="bot-step-lbl" style="min-width:190px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></span>
      <div class="bar-track"><div class="bar-fill" id="bot-fill"></div></div>
    </div>
    <div class="kpis">
      <span>Ciclos: <b id="kpi-runs">0</b></span>
      <span>Latência: <b id="kpi-lat">0 ms</b></span>
      <span>Tokens: <b id="kpi-tok">0</b></span>
      <span>Ref: <b>DR-0001/0002/0003</b></span>
    </div>
  `;

  const stepLbl = el.querySelector('#bot-step-lbl');
  const fill = el.querySelector('#bot-fill');
  const kpiRuns = el.querySelector('#kpi-runs');
  const kpiLat = el.querySelector('#kpi-lat');
  const kpiTok = el.querySelector('#kpi-tok');

  function render(state) {
    const cur = state.journey.steps[state.stepIndex] || state.journey.steps[0];
    stepLbl.textContent = `${state.stepIndex + 1}/${state.journey.steps.length} · ${STATIONS[cur.stationId].short} — ${cur.title}`;
    fill.style.width = `${Math.round(engine.getOverallProgress() * 100)}%`;
    kpiRuns.textContent = String(state.completedRuns);
    kpiLat.textContent = `${state.journey.totalLatencyMs} ms`;
    kpiTok.textContent = state.journey.simulatedTokens.toLocaleString('pt-BR');
  }

  function renderFlow(play) {
    const n = play.flow.steps.length;
    const step = play.step;
    stepLbl.textContent =
      step.kind === 'gate'
        ? `Portão ${step.order}/6 · ${step.title} — nota ${step.score}`
        : `${play.index + 1}/${n} · ${step.title}`;
    fill.style.width = `${Math.round(((play.index + play.frac) / n) * 100)}%`;
  }

  render(engine.state);
  return { render, renderFlow };
}
