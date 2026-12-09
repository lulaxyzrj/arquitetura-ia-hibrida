import { STATIONS } from '../sim/scenarios.js';

/**
 * Fallback quando WebGL não está disponível ou perde o contexto.
 * Mantém o fluxo arquitetural clicável para que os painéis e controles continuem 100% utilizáveis.
 */
export function mountFallback(fallbackEl, diagramEl, reloadBtn, engine) {
  reloadBtn?.addEventListener('click', () => location.reload());

  function show() {
    fallbackEl.hidden = false;
    render(engine.state);
  }

  function render(state) {
    if (fallbackEl.hidden) return;
    const steps = state.journey.steps;
    const curStation = steps[state.stepIndex]?.stationId;
    diagramEl.innerHTML = steps
      .map((s, idx) => {
        const st = STATIONS[s.stationId];
        const active = s.stationId === curStation && idx === state.stepIndex;
        return `<button type="button" class="fb-node ${active ? 'active' : ''}" data-step="${idx}"><img class="az-icon" alt="" src="${import.meta.env.BASE_URL}icons/${st.icon || ''}" />${
          idx + 1
        }. ${st.short}</button>`;
      })
      .join('');

    diagramEl.querySelectorAll('.fb-node').forEach((btn) => {
      btn.addEventListener('click', () => engine.jumpToStep(Number(btn.dataset.step)));
    });
  }

  return { show, render };
}
