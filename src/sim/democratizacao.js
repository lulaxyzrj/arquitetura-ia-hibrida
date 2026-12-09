/**
 * Triagem da democratização (DR-ARQIA-0005-A, seis critérios) fundida na planta.
 * A pessoa entra por uma ferramenta, passa pelos portões e segue nos componentes reais.
 */
import { STATIONS } from './scenarios.js';

export const DEMO_STEP_SEC = 2.15;
export const BELT_SPEED = 2.35;
export const BELT_Z = 12.4;
export const BELT_TOP = 0.9;

export const RISK_GATES = [
  {
    id: 'sensibilidade',
    order: 1,
    short: 'Dados',
    question: 'O que lê ou grava?',
    blurb: 'Classificação e natureza do dado que a demanda toca.',
    x: -9.2,
    levels: {
      1: 'Público ou interno, sem dado pessoal.',
      2: 'Interno com dado pessoal ou financeiro limitado.',
      3: 'Confidencial ou regulado em volume relevante.',
      4: 'Secreto ou sensível — não sai do perímetro.',
    },
  },
  {
    id: 'impacto',
    order: 2,
    short: 'Impacto',
    question: 'Se falhar, o que acontece?',
    blurb: 'Consequência de erro, falha ou resposta errada.',
    x: -6.4,
    levels: {
      1: 'Retrabalho local, sem efeito fora da equipe.',
      2: 'Atraso ou correção dentro da própria área.',
      3: 'Afeta processo, atendimento ou receita da área.',
      4: 'Segurança, meio ambiente, obrigação legal ou operação ampla.',
    },
  },
  {
    id: 'criticidade',
    order: 3,
    short: 'Criticidade',
    question: 'O processo é essencial?',
    blurb: 'Quanto o processo depende da solução no dia a dia.',
    x: -3.6,
    levels: {
      1: 'Apoio; a área convive bem sem ela.',
      2: 'Útil à área; a parada é tolerável.',
      3: 'Essencial para a área ou para o atendimento.',
      4: 'Essencial para a companhia ou exigência regulatória.',
    },
  },
  {
    id: 'autonomia',
    order: 4,
    short: 'Autonomia',
    question: 'Consulta ou escreve / executa?',
    blurb: 'Até onde a solução age sozinha.',
    x: -0.8,
    levels: {
      1: 'Só consulta ou lê.',
      2: 'Sugere; a pessoa decide.',
      3: 'Escreve ou aprova com supervisão.',
      4: 'Escreve ou executa com autonomia — força TI.',
    },
  },
  {
    id: 'integracoes',
    order: 5,
    short: 'Integrações',
    question: 'ERP, legado, nuvem ou API?',
    blurb: 'Com quais sistemas conversa e o que faz neles.',
    x: 2.0,
    levels: {
      1: 'Sem integração; fica isolada.',
      2: 'Consulta por conector já autorizado.',
      3: 'Integração relevante a sistemas corporativos.',
      4: 'Grava em sistema de registro, API nova ou exposição externa.',
    },
  },
  {
    id: 'acesso',
    order: 6,
    short: 'Acesso',
    question: 'Quem usa e com qual permissão?',
    blurb: 'Alcance das pessoas e das permissões.',
    x: 4.8,
    levels: {
      1: 'Poucas pessoas da própria equipe.',
      2: 'Área com papéis limitados.',
      3: 'Várias áreas ou permissões amplas.',
      4: 'Acesso privilegiado ou administrativo — força TI.',
    },
  },
];

/** Origem da demanda (prédio TRANSPETRO), à esquerda do início da esteira. */
export const DEMAND_ORIGIN = {
  x: RISK_GATES[0].x - 4.05,
  y: BELT_TOP,
  z: BELT_Z,
};

export function gateLevelText(gateId, score) {
  const gate = RISK_GATES.find((g) => g.id === gateId);
  return gate?.levels?.[score] || '';
}

const LANE_R = 0.82;
export const LANES = {
  N: { armX: 6.8, r: LANE_R, len: 2.15, short: 'Negócio' },
  A: { armX: 10.1, r: LANE_R, len: 2.15, short: 'Apoio' },
  T: { armX: 13.4, r: LANE_R, len: 2.15, short: 'TI' },
};

export function lanePoints(id) {
  const lane = LANES[id];
  const pts = [];
  const n = 6;
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI / 2 + (i / n) * (Math.PI / 2);
    pts.push({
      x: lane.armX + lane.r * Math.cos(a),
      z: BELT_Z + lane.r + lane.r * Math.sin(a),
    });
  }
  const x = lane.armX + lane.r;
  const z0 = BELT_Z + lane.r;
  for (let i = 1; i <= 3; i++) pts.push({ x, z: z0 + lane.len * (i / 3) });
  return pts;
}

export const BANDS = Object.fromEntries(
  Object.keys(LANES).map((id) => {
    const pts = lanePoints(id);
    const end = pts[pts.length - 1];
    return [id, { id, short: LANES[id].short, pos: [end.x, BELT_TOP, end.z] }];
  })
);

export const DEMO_CASES = [
  {
    id: 'N',
    name: 'Conduzida pelo Negócio',
    hint: 'Risco baixo. A pessoa permanece na ferramenta.',
    tool: 'copilot_studio',
    scores: { sensibilidade: 1, impacto: 2, criticidade: 1, autonomia: 1, integracoes: 2, acesso: 1 },
  },
  {
    id: 'A',
    name: 'Apoio da TI',
    hint: 'Risco médio. O apoio recebe o vibe coding.',
    tool: 'vibe',
    scores: { sensibilidade: 2, impacto: 3, criticidade: 3, autonomia: 2, integracoes: 3, acesso: 2 },
  },
  {
    id: 'T',
    name: 'Conduzida por TI',
    hint: 'Autonomia de execução. A engenharia assume e o dado fica no perímetro.',
    tool: 'agent_harness',
    scores: { sensibilidade: 4, impacto: 3, criticidade: 3, autonomia: 4, integracoes: 3, acesso: 2 },
  },
];

export function scoreColor(score) {
  if (score <= 2) return 0x3aaa55;
  if (score === 3) return 0xf59e0b;
  return 0xdc2626;
}

export function scoreHex(score) {
  if (score <= 2) return '#3aaa55';
  if (score === 3) return '#f59e0b';
  return '#dc2626';
}

export function scoreWord(score) {
  if (score <= 2) return 'baixo';
  if (score === 3) return 'médio';
  return 'alto';
}

function stationPos(id) {
  const p = STATIONS[id].pos;
  return [p[0], 1.55, p[2]];
}

function buildDemocratization(demoCase) {
  const { scores } = demoCase;
  const values = Object.values(scores);
  const avg = values.reduce((acc, n) => acc + n, 0) / values.length;
  const eliminators = [];
  if (scores.autonomia >= 4) eliminators.push('Autonomia de escrita ou execução');
  if (scores.acesso >= 4) eliminators.push('Acesso privilegiado');

  let band = 'N';
  if (eliminators.length > 0 || avg > 3) band = 'T';
  else if (avg > 2) band = 'A';

  const target = scores.sensibilidade >= 4 ? 'onprem' : 'cloud';
  const hasAction = scores.autonomia >= 3;
  const useHarness = band !== 'N' || hasAction;

  const bandReason = eliminators.length
    ? `Faixa ${band}: ${eliminators.join(' e ')} força engenharia.`
    : band === 'N'
      ? 'Faixa N: risco baixo, o negócio permanece na ferramenta.'
      : band === 'A'
        ? 'Faixa A: risco médio, segue com apoio do CoE.'
        : 'Faixa T: risco alto, a engenharia assume.';

  const targetReason =
    target === 'onprem'
      ? 'Sensibilidade 4: o dado não sai do perímetro. O modelo é o SLM local.'
      : `Sensibilidade ${scores.sensibilidade}: o dado pode seguir para a nuvem, pelo AI Gateway.`;

  const steps = [];
  const push = (step) => steps.push(step);

  push({
    kind: 'origin',
    id: 'transpetro_hq',
    title: 'Sede TRANSPETRO',
    detail: 'A demanda nasce na companhia e segue para a esteira de classificação.',
    pos: [DEMAND_ORIGIN.x, DEMAND_ORIGIN.y, DEMAND_ORIGIN.z],
    mode: 'user',
  });

  RISK_GATES.forEach((gate) => {
    const score = scores[gate.id];
    const level = gate.levels[score];
    push({
      kind: 'gate',
      id: gate.id,
      order: gate.order,
      title: gate.short,
      question: gate.question,
      score,
      level,
      detail: `${gate.question} Nota ${score} de 4 (${scoreWord(score)}): ${level}`,
      pos: [gate.x, BELT_TOP, BELT_Z],
      mode: 'user',
    });
  });

  push({
    kind: 'band',
    id: band,
    title: `Faixa ${band} · ${BANDS[band].short}`,
    detail: bandReason,
    pos: BANDS[band].pos,
    mode: 'user',
  });

  if (band === 'N') {
    push({
      kind: 'station',
      id: 'copilot_studio',
      title: STATIONS.copilot_studio.short,
      detail: 'Classificação Negócio: a demanda entra na ilha de ferramentas, no Copilot Studio.',
      pos: stationPos('copilot_studio'),
      mode: 'user',
    });
  } else if (band === 'A') {
    push({
      kind: 'station',
      id: 'vibe',
      title: STATIONS.vibe.short,
      detail: 'Classificação Apoio: a demanda segue para o vibe coding. O app é da pessoa; a infraestrutura não.',
      pos: stationPos('vibe'),
      mode: 'user',
    });
  }

  if (useHarness) {
    push({
      kind: 'station',
      id: 'agent_harness',
      title: 'Agente Harness',
      detail: 'O harness acende: a autonomia passou de consulta.',
      pos: stationPos('agent_harness'),
      mode: 'agent',
    });
  }

  push({
    kind: 'station',
    id: 'apim',
    title: 'API Gateway',
    detail: 'O dado entra pelo API Gateway. O arco fecha na borda.',
    pos: stationPos('apim'),
    mode: useHarness ? 'agent' : 'user',
  });
  push({
    kind: 'station',
    id: 'aigw',
    title: 'AI Gateway',
    detail: 'Guardrail, custo e roteamento fecham em volta da chamada ao modelo.',
    pos: stationPos('aigw'),
    mode: useHarness ? 'agent' : 'user',
  });
  push({
    kind: 'station',
    id: 'router',
    title: 'Router',
    detail: targetReason,
    pos: stationPos('router'),
    mode: useHarness ? 'agent' : 'user',
  });

  const mode = useHarness ? 'agent' : 'user';
  if (target === 'cloud') {
    push({
      kind: 'station',
      id: 'foundry',
      title: 'Foundry',
      detail: 'O inventário de modelos homologados define o que pode ser chamado.',
      pos: stationPos('foundry'),
      mode,
    });
    push({
      kind: 'station',
      id: 'aoai',
      title: 'OpenAI',
      detail: 'O modelo de nuvem responde dentro do guardrail.',
      pos: stationPos('aoai'),
      mode,
    });
  } else {
    push({
      kind: 'station',
      id: 'bridge',
      title: 'ExpressRoute',
      detail: 'A ponte leva o pedido ao perímetro sem sair para a internet.',
      pos: stationPos('bridge'),
      mode,
    });
    push({
      kind: 'station',
      id: 'slm_local',
      title: 'SLM Local',
      detail: 'O modelo aberto local responde no perímetro.',
      pos: stationPos('slm_local'),
      mode,
    });
  }

  if (hasAction) {
    const mcpId = target === 'onprem' ? 'mcp_local' : 'mcp_cloud';
    push({
      kind: 'station',
      id: mcpId,
      title: STATIONS[mcpId].short,
      detail: 'Há ação: o MCP entra como fonte para ler ou executar no legado.',
      pos: stationPos(mcpId),
      mode: 'agent',
    });
    // MCP não é o destino: a tool abre o caminho até o sistema legado (PPU 1.1).
    if (target === 'onprem') {
      push({
        kind: 'station',
        id: 'historian',
        title: STATIONS.historian.short,
        detail: 'MCP Local → Historian: séries operacionais no perímetro, só pela API homologada.',
        pos: stationPos('historian'),
        mode: 'agent',
      });
      push({
        kind: 'station',
        id: 'sime',
        title: STATIONS.sime.short,
        detail: 'MCP Local → SIME: movimentações e estadias sem acesso direto ao Oracle.',
        pos: stationPos('sime'),
        mode: 'agent',
      });
      push({
        kind: 'station',
        id: 'spt',
        title: STATIONS.spt.short,
        detail: 'MCP Local → SPT: permissão de trabalho (SMS) consultada no legado.',
        pos: stationPos('spt'),
        mode: 'agent',
      });
    } else {
      push({
        kind: 'station',
        id: 'sap',
        title: STATIONS.sap.short,
        detail: 'MCP Remoto → SAP: custos e KPIs por API/RFC governada, sem ponto a ponto.',
        pos: stationPos('sap'),
        mode: 'agent',
      });
      push({
        kind: 'station',
        id: 'sime',
        title: STATIONS.sime.short,
        detail: 'MCP Remoto → SIME: programação de embarcação pela API catalogada no ibus.',
        pos: stationPos('sime'),
        mode: 'agent',
      });
    }
  }

  return {
    tool: demoCase.tool,
    scores,
    avg,
    band,
    eliminators,
    bandReason,
    target,
    targetReason,
    hasAction,
    useHarness,
    steps,
  };
}

let activeCaseId = 'T';
let demoFlow = buildDemocratization(DEMO_CASES[2]);
const caseListeners = new Set();

export function getDemoCaseId() {
  return activeCaseId;
}

export function getDemoFlow() {
  return demoFlow;
}

export function setDemoCase(id) {
  const found = DEMO_CASES.find((item) => item.id === id);
  if (!found || found.id === activeCaseId) return demoFlow;
  activeCaseId = found.id;
  demoFlow = buildDemocratization(found);
  resetDemoPlayback();
  caseListeners.forEach((fn) => fn(demoFlow));
  return demoFlow;
}

export function onDemoCase(fn) {
  caseListeners.add(fn);
  return () => caseListeners.delete(fn);
}

const GATE_HOLD = 0.9;
let motionCache = null;
let motionCase = null;
let demoEpochMs = performance.now();

/** Zera o relógio da esteira de democratização (Reiniciar ciclo / troca de demanda). */
export function resetDemoPlayback() {
  demoEpochMs = performance.now();
  motionCache = null;
  motionCase = null;
}

export function demoElapsedSec(nowMs = performance.now()) {
  return Math.max(0, (nowMs - demoEpochMs) / 1000);
}

function buildMotion(flow) {
  const steps = flow.steps;
  const firstGate = steps.findIndex((s) => s.kind === 'gate');
  const bandIdx = steps.findIndex((s) => s.kind === 'band');
  const segs = [];
  const origin = [DEMAND_ORIGIN.x, DEMAND_ORIGIN.y, DEMAND_ORIGIN.z];
  const entry = [RISK_GATES[0].x - 1.15, BELT_TOP, BELT_Z];

  // Pacote sai do prédio e só então entra na esteira.
  for (let i = 0; i < firstGate; i++) {
    const from = steps[i].pos;
    const to = i + 1 < firstGate ? steps[i + 1].pos : entry;
    segs.push({
      type: 'hop',
      from,
      to,
      dur: DEMO_STEP_SEC,
      step: steps[i],
      index: i,
    });
  }
  // Hold curto no prédio se o primeiro passo já é a origem
  if (steps[0]?.kind === 'origin') {
    segs.unshift({
      type: 'hold',
      x: origin[0],
      z: origin[2],
      dur: 0.55,
      step: steps[0],
      index: 0,
    });
  }

  const pts = [{ x: entry[0], z: entry[2], kind: 'enter' }];
  RISK_GATES.forEach((gate) => pts.push({ x: gate.x, z: BELT_Z, kind: 'gate', id: gate.id }));
  lanePoints(flow.band).forEach((p, i, all) => {
    pts.push({ x: p.x, z: p.z, kind: i === all.length - 1 ? 'band' : 'lane', id: flow.band });
  });

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dist = Math.hypot(b.x - a.x, b.z - a.z);
    const gateStep = b.kind === 'gate' ? steps.find((s) => s.kind === 'gate' && s.id === b.id) : null;
    segs.push({
      type: 'belt',
      ax: a.x,
      az: a.z,
      bx: b.x,
      bz: b.z,
      dur: Math.max(0.18, dist / BELT_SPEED),
      step: gateStep || steps[bandIdx],
      index: gateStep ? steps.indexOf(gateStep) : bandIdx,
      gateId: b.id && b.kind === 'gate' ? b.id : null,
      opens: b.kind === 'band' ? flow.band : null,
    });
    if (b.kind === 'gate') {
      segs.push({
        type: 'hold',
        x: b.x,
        z: b.z,
        dur: GATE_HOLD,
        step: gateStep,
        index: steps.indexOf(gateStep),
        gateId: b.id,
      });
    }
  }

  const after = steps.slice(bandIdx);
  for (let i = 0; i < after.length - 1; i++) {
    segs.push({
      type: 'hop',
      from: after[i].pos,
      to: after[i + 1].pos,
      dur: DEMO_STEP_SEC,
      step: after[i + 1],
      index: bandIdx + i + 1,
    });
  }
  const last = after[after.length - 1];
  if (last) {
    segs.push({
      type: 'hop',
      from: last.pos,
      to: last.pos,
      dur: 1.1,
      step: last,
      index: steps.length - 1,
    });
  }

  return { segs, duration: segs.reduce((sum, seg) => sum + seg.dur, 0) };
}

function motion() {
  if (motionCase !== activeCaseId || !motionCache) {
    motionCache = buildMotion(demoFlow);
    motionCase = activeCaseId;
  }
  return motionCache;
}

export function playbackDemocratization(timeSec) {
  const run = motion();
  const steps = demoFlow.steps;
  let t = timeSec % run.duration;
  const seen = {};
  let bandOn = false;

  for (const seg of run.segs) {
    const inside = t <= seg.dur;
    if (seg.type === 'hold' && seg.gateId && !inside) seen[seg.gateId] = true;
    if (seg.opens && !inside) bandOn = true;
    if (!inside) {
      t -= seg.dur;
      continue;
    }
    const frac = seg.dur > 0 ? t / seg.dur : 1;
    if (seg.type === 'hold' && seg.gateId) seen[seg.gateId] = true;
    if (seg.opens && frac > 0.45) bandOn = true;
    const step = seg.step;
    const next = steps[Math.min(steps.length - 1, (seg.index ?? 0) + 1)] || step;
    const onBelt = seg.type === 'belt' || seg.type === 'hold';
    let beltPos = null;
    let yaw = 0;
    let from = step.pos;
    let to = next.pos;
    if (seg.type === 'hold') {
      beltPos = [seg.x, BELT_TOP, seg.z];
      yaw = Math.PI / 2;
    } else if (seg.type === 'belt') {
      beltPos = [seg.ax + (seg.bx - seg.ax) * frac, BELT_TOP, seg.az + (seg.bz - seg.az) * frac];
      yaw = Math.atan2(seg.bx - seg.ax, seg.bz - seg.az);
      from = [seg.ax, BELT_TOP, seg.az];
      to = [seg.bx, BELT_TOP, seg.bz];
    } else {
      from = seg.from;
      to = seg.to;
    }
    return {
      flow: demoFlow,
      index: seg.index,
      frac,
      step,
      next,
      from,
      to,
      onBelt,
      beltPos,
      yaw,
      seen,
      holding: seg.type === 'hold' ? seg.gateId : null,
      bandOn,
      appearance: { mode: step.mode, target: demoFlow.target },
    };
  }

  const fallback = steps[0];
  return {
    flow: demoFlow,
    index: 0,
    frac: 0,
    step: fallback,
    next: steps[1] || fallback,
    from: fallback.pos,
    to: (steps[1] || fallback).pos,
    onBelt: false,
    beltPos: null,
    yaw: 0,
    seen: {},
    holding: null,
    bandOn: false,
    appearance: { mode: fallback.mode, target: demoFlow.target },
  };
}
