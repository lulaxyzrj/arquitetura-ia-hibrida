export function mountTopbar(el, engine, onResetCamera, onResetRun) {
  el.innerHTML = `
    <div class="brand">
      <img class="tp-logo" src="${import.meta.env.BASE_URL}brand/transpetro.jpg" alt="Transpetro" />
      <div class="brand-text">
        <strong>Arquitetura de IA Híbrida</strong>
        <small>Simulador conceitual: jornada Usuário &amp; Agente na arquitetura híbrida (DR-ARQIA-0001 / 0002 / 0003 / 0004 / 0005) · dados simulados</small>
      </div>
    </div>
    <div class="legend" aria-label="Legenda das zonas">
      <span><i class="dot agent"></i>Consumo</span>
      <span><i class="dot edge"></i>Borda / Router</span>
      <span><i class="dot cloud"></i>Nuvem Azure</span>
      <span><i class="dot onprem"></i>On-Prem</span>
      <span><i class="dot legacy"></i>Legados</span>
    </div>
    <div class="run-status" id="run-status" aria-live="off"></div>
    <div class="topbar-actions">
      <button class="btn sm" id="btn-reset-cam" type="button">Centralizar 3D</button>
      <button class="btn sm primary" id="btn-reset-run" type="button">Reiniciar ciclo</button>
    </div>
  `;

  const statusEl = el.querySelector('#run-status');
  el.querySelector('#btn-reset-cam').addEventListener('click', () => onResetCamera?.());
  el.querySelector('#btn-reset-run').addEventListener('click', () => {
    engine.resetRun();
    onResetRun?.();
  });

  function render(state) {
    const modeLabel = state.config.mode === 'agent' ? 'AGENTE' : 'USUÁRIO';
    const destLabel = state.journey.target === 'cloud' ? 'NUVEM' : 'ON-PREM';
    statusEl.className = `run-status ${state.playing ? '' : 'paused'}`;
    statusEl.textContent = `${state.playing ? '● EM EXECUÇÃO' : '❚❚ PAUSADO'} · ${modeLabel} → ${destLabel}`;
  }

  render(engine.state);
  return { render };
}
