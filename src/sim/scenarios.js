/**
 * Estações arquiteturais, presets e regras de roteamento híbrido
 * Base conceitual: DR-ARQIA-0001 (dual), DR-ARQIA-0002 (nuvem Azure), DR-ARQIA-0003 (on-prem Arc/Azure Local)
 */

/** Camadas lógicas DR-ARQIA-0002 §7 (1–9 + 5b). */
export const LAYERS = {
  '1': 'Canais',
  '2': 'Borda',
  '2/5': 'Borda + AI Gateway (tráfego)',
  '3': 'Runtime de agentes',
  '4': 'Protocolos',
  '5': 'AI Gateway (tráfego)',
  '5b': 'AI Gateway',
  '6': 'Modelos',
  '7': 'Conhecimento',
  '8': 'ML customizado',
  '9': 'Backends',
};

export const ZONES = {
  canal: {
    id: 'canal',
    label: 'Consumo',
    color: 0x006635,
    badge: 'agent',
    bounds: { x: -11.15, z: -2.35, w: 6.1, d: 3.5 },
  },
  ferramentas: {
    id: 'ferramentas',
    label: 'Ferramentas',
    color: 0xc2410c,
    badge: 'ferramentas',
    bounds: { x: -12.1, z: 5.15, w: 9.0, d: 3.1 },
  },
  edge: {
    id: 'edge',
    label: 'Borda & Roteamento',
    color: 0x6d28d9,
    badge: 'edge',
    bounds: { x: -1.05, z: 1.4, w: 12.4, d: 5.5 },
  },
  cloud: {
    id: 'cloud',
    label: 'Zona Nuvem · Azure',
    color: 0x0078d4,
    badge: 'cloud',
    bounds: { x: 9.3, z: -5.0, w: 9.0, d: 8.8 },
  },
  onprem: {
    id: 'onprem',
    label: 'Zona On-Premises',
    color: 0x0f766e,
    badge: 'onprem',
    bounds: { x: 8.8, z: 6.15, w: 6.2, d: 7.2 },
  },
  legacy: {
    id: 'legacy',
    label: 'Sistemas legados',
    color: 0x7a2438,
    badge: 'legacy',
    bounds: { x: 17.4, z: 0.9, w: 6.7, d: 9.3 },
  },
};

export const STATIONS = {
  user_chat: {
    id: 'user_chat',
    layer: '1',
    name: 'Usuário / Chat',
    short: 'Usuário',
    icon: 'users.svg',
    zone: 'canal',
    pos: [-12.8, 0, -2.6],
    color: 0x22d3ee,
    role: 'Ponto de entrada conversacional (portal interno / Copilot / app).',
    dr: 'DR-ARQIA-0002 §7 · Camada 1',
    guardrails: ['Entra ID + MFA', 'Identidade do solicitante', 'Classificação na origem'],
  },
  agent_harness: {
    id: 'agent_harness',
    layer: '3',
    name: 'Agente Harness',
    short: 'Agente',
    icon: 'bot-services.svg',
    zone: 'canal',
    pos: [-9.6, 0, -2.6],
    color: 0xa78bfa,
    role: 'Runtime do agente: plano, estado, chamada de ferramentas (MCP) e observação.',
    dr: 'DR-ARQIA-0002 §7 · Camada 3',
    guardrails: ['Identidade própria do agente', 'Orçamento de passos/tokens', 'HITL em ação sensível'],
  },
  copilot_studio: {
    id: 'copilot_studio',
    layer: '1',
    name: 'Copilot Studio',
    short: 'Copilot Studio',
    icon: 'bot-services.svg',
    zone: 'ferramentas',
    pos: [-15.2, 0, 5.0],
    color: 0x5b4bdb,
    role: 'Porta de criação do negócio: agente e fluxo low-friction com licença corporativa.',
    dr: 'DR-ARQIA-0005-A · caminho N',
    guardrails: ['Licença de entrada', 'Identidade Entra ID', 'Sem acesso direto a dado sensível'],
  },
  lowcode: {
    id: 'lowcode',
    layer: '1',
    name: 'Low-code / AILCAP',
    short: 'Low-code',
    icon: 'logic-apps.svg',
    zone: 'ferramentas',
    pos: [-12.0, 0, 5.0],
    color: 0x0078d4,
    role: 'Porta preferida para processo de negócio maduro: aplicação low-code no catálogo.',
    dr: 'DR-ARQIA-0005-A · AILCAP',
    guardrails: ['Conector homologado', 'Dado só via API Gateway', 'Ambiente autorizado'],
  },
  vibe: {
    id: 'vibe',
    layer: '1',
    name: 'Vibe coding',
    short: 'Vibe coding',
    icon: 'function-apps.svg',
    zone: 'ferramentas',
    pos: [-8.8, 0, 5.0],
    color: 0x10b981,
    role: 'Caminho de apoio com GitHub Copilot. O app é da pessoa; se o ambiente cair, é chamado. Se a aplicação quebrar, o problema é dela.',
    dr: 'DR-ARQIA-0005-A · vibe coding',
    guardrails: ['Sandbox autorizado', 'Revisão humana', 'Pipeline que já existe'],
  },
  apim: {
    id: 'apim',
    layer: '2/5',
    name: 'API Gateway',
    short: 'API Gateway',
    icon: 'api-management.svg',
    zone: 'edge',
    pos: [-6.0, 0, 0],
    color: 0x7c3aed,
    role: 'Borda do dado (2) e Traffic Router de IA (5): catálogo, autenticação, policies e acesso. A ferramenta não lê o dado direto.',
    dr: 'DR-ARQIA-0002 §7 · Camadas 2 e 5 (Regra de Ouro)',
    guardrails: ['Sem chamada direta ao PaaS', 'OAuth2 / Entra ID', 'Auditoria de entrada'],
  },
  aigw: {
    id: 'aigw',
    layer: '5b',
    name: 'AI Gateway (5b)',
    short: 'AI Gateway',
    icon: 'ai-studio.svg',
    zone: 'edge',
    pos: [-2.4, 0, 0],
    color: 0x7c3aed,
    role: 'Governança do modelo: guardrail, roteamento e o custo do LLM por quem consome.',
    dr: 'DR-ARQIA-0002 §7 · Camada 5b (POC)',
    guardrails: ['Chave virtual por consumidor', 'DLP de entrada/saída', 'Fallback & FinOps'],
  },
  router: {
    id: 'router',
    layer: '2',
    name: 'Intelligent Router',
    short: 'Router',
    icon: 'virtual-router.svg',
    zone: 'edge',
    pos: [1.2, 0, 0],
    color: 0xf97316,
    role: 'Decide destino (Nuvem vs On-Prem) conforme classificação, soberania, latência e disponibilidade.',
    dr: 'DR-ARQIA-0001 / 0002 / 0003',
    guardrails: ['Restrições duras (HC) prevalecem', 'Sem preferência ad-hoc', 'Log de decisão'],
  },
  aoai: {
    id: 'aoai',
    layer: '6',
    name: 'Azure OpenAI',
    short: 'OpenAI',
    icon: 'azure-openai.svg',
    zone: 'cloud',
    pos: [7.4, 0, -6.8],
    color: 0x38bdf8,
    role: 'Inferência gerenciada LLM na região Brazil South (Público, Interno ou Confidencial anonimizado).',
    dr: 'DR-ARQIA-0002 §7 · Camada 6',
    guardrails: ['Private Endpoint', 'Sem retenção de treino', 'Filtro de conteúdo'],
  },
  foundry: {
    id: 'foundry',
    layer: '6',
    name: 'Azure AI Foundry',
    short: 'Foundry',
    icon: 'ai-studio.svg',
    zone: 'cloud',
    pos: [11.2, 0, -3.2],
    color: 0x38bdf8,
    role: 'Inventário corporativo de modelos: catálogo, versões e elegibilidade. O Gateway escolhe o modelo daí; a inferência produtiva segue no Azure OpenAI (ou fallback autorizado).',
    dr: 'DR-ARQIA-0002 §7.3.2 · Camada 6 (inventário)',
    guardrails: ['Só modelos homologados', 'Produção não usa Foundry como runtime', 'Sem chamada direta da aplicação ao provedor'],
  },
  ai_search: {
    id: 'ai_search',
    layer: '7',
    name: 'AI Search RAG',
    short: 'AI Search',
    icon: 'cognitive-search.svg',
    zone: 'cloud',
    pos: [11.2, 0, -6.8],
    color: 0x0ea5e9,
    role: 'Busca híbrida (vetorial + BM25) sobre corpus interno autorizado para nuvem.',
    dr: 'DR-ARQIA-0002 §7 · RAG Nuvem',
    guardrails: ['Trimming por ACL', 'Linhagem de fonte', 'Sem dados secretos'],
  },
  mcp_cloud: {
    id: 'mcp_cloud',
    layer: '4',
    name: 'MCP Remoto',
    short: 'MCP Remoto',
    icon: 'logic-apps.svg',
    zone: 'cloud',
    pos: [7.4, 0, -3.2],
    color: 0x60a5fa,
    role: 'Servidor MCP via HTTPS através do API Gateway / MCP Enterprise para sistemas corporativos.',
    dr: 'DR-ARQIA-0002 §7 · Camada 4',
    guardrails: ['HTTPS + catálogo aprovado', 'Escopo mínimo por tool', 'Backends só via API'],
  },
  bridge: {
    id: 'bridge',
    layer: null,
    name: 'ExpressRoute / VPN',
    short: 'ExpressRoute',
    icon: 'virtual-wan.svg',
    zone: 'edge',
    pos: [3.8, 0, 2.7],
    color: 0x2dd4bf,
    role: 'Ponte híbrida privada entre o plano de controle nuvem e o perímetro on-premises.',
    dr: 'DR-ARQIA-0002 §2.1 / 0003 §8.4',
    guardrails: ['Link dedicado / Private Link', 'Sync apenas metadados não sensíveis', 'Dado secreto nunca sobe'],
  },
  arc_local: {
    id: 'arc_local',
    layer: null,
    name: 'Arc / Azure Local',
    short: 'Arc + Local',
    icon: 'azure-arc.svg',
    zone: 'onprem',
    pos: [7.0, 0, 4.2],
    color: 0x34d399,
    role: 'Base on-premises (Azure Local / Stack HCI) gerenciada por Azure Arc (políticas, GitOps, inventário).',
    dr: 'DR-ARQIA-0003 §6.1 · Base Local',
    guardrails: ['Plano de dados local', 'Políticas via Arc', 'Opera em disconnect'],
  },
  slm_local: {
    id: 'slm_local',
    layer: '6',
    name: 'SLM Local',
    short: 'SLM Local',
    icon: 'machine-learning.svg',
    zone: 'onprem',
    pos: [10.2, 0, 3.8],
    color: 0x10b981,
    role: 'Small Language Model local em GPU no perímetro: soberania, baixa latência e operação desconectada.',
    dr: 'DR-ARQIA-0003 · Pattern 24 SLM',
    guardrails: ['Zero egress externo', 'Latência determinística', 'Modelo versionado local'],
  },
  rag_local: {
    id: 'rag_local',
    layer: '7',
    name: 'RAG Local',
    short: 'RAG Local',
    icon: 'serverless-search.svg',
    zone: 'onprem',
    pos: [7.4, 0, 8.4],
    color: 0x059669,
    role: 'Índice vetorial local para corpus restrito/secreto que não pode sair do perímetro físico.',
    dr: 'DR-ARQIA-0003 · RAG Local',
    guardrails: ['Perímetro fechado', 'ACL corporativa', 'Auditoria local'],
  },
  mcp_local: {
    id: 'mcp_local',
    layer: '4',
    name: 'MCP Local (stdio)',
    short: 'MCP Local',
    icon: 'function-apps.svg',
    zone: 'onprem',
    pos: [10.5, 0, 7.3],
    color: 0x4ade80,
    role: 'Subprocesso stdio no runtime/estação local — não passa pelo gateway de nuvem; exige pacote homologado.',
    dr: 'DR-ARQIA-0002 §5 · MCP Local',
    guardrails: ['Hash + Artifactory', 'Permissão mínima OS', 'Sem tráfego externo'],
  },
  sap: {
    id: 'sap',
    layer: '9',
    name: 'SAP ECC / BW',
    short: 'SAP',
    icon: 'sap.svg',
    zone: 'legacy',
    pos: [18.8, 0, -2.4],
    color: 0xfb7185,
    role: 'ERP núcleo (R3SA / SAP BW SCBW). Origem de custos e KPIs. O MCP só fala com o SAP por API ou RFC já governada — nunca ponto a ponto.',
    dr: 'PPU 1.1 · CMDB crítico · PE-2TIC-00191',
    guardrails: ['Somente via API/RFC', 'MCP Enterprise / chave virtual', 'Dado de ERP não sai em claro'],
  },
  sime: {
    id: 'sime',
    layer: '9',
    name: 'SIME',
    short: 'SIME',
    icon: 'sime.svg',
    zone: 'legacy',
    pos: [15.4, 0, 1.2],
    color: 0xf43f5e,
    role: 'Movimentações e estadias — maior base da Companhia (SIME/SCME, Oracle, Data Lake e Power BI). Domínio D3, criticidade crítica. Caso mais rico do AS-IS no PPU 1.1.',
    dr: 'PPU 1.1 · SIME (SCME) · API ibus',
    guardrails: ['Perímetro / híbrido', 'Consulta via API catalogada', 'Sem cópia concorrente do mestre'],
  },
  historian: {
    id: 'historian',
    layer: '9',
    name: 'Historian',
    short: 'Historian',
    icon: 'historian.svg',
    zone: 'legacy',
    pos: [15.4, 0, 4.2],
    color: 0xe11d48,
    role: 'Séries temporais de sensores (vazão e pressão, PI/SCADA). Já consumido em produção por GEEL e TRS via API REST OAuth2.',
    dr: 'PPU 1.1 · D1/D3 · on-premises SCADA',
    guardrails: ['API REST OAuth2', 'Dado operacional no perímetro', 'Sem acesso direto ao PI'],
  },
  macrom: {
    id: 'macrom',
    layer: '9',
    name: 'M@crom',
    short: 'M@crom',
    icon: 'macrom.svg',
    zone: 'legacy',
    pos: [19.4, 0, 0.4],
    color: 0xbe123c,
    role: 'Salas de controle: ocorrências e turnos. Fonte operacional crítica (D3) usada pelo TRS e por integrações Macrom no gateway ibus.',
    dr: 'PPU 1.1 · MaCRoM · criticidade crítica',
    guardrails: ['Interface Macrom catalogada', 'Dado operacional', 'ACL da sala de controle'],
  },
  spt: {
    id: 'spt',
    layer: '9',
    name: 'SPT',
    short: 'SPT',
    icon: 'spt.svg',
    zone: 'legacy',
    pos: [19.4, 0, 3.4],
    color: 0x9f1239,
    role: 'Sistema de Permissão de Trabalho (D4 SMS). Fonte candidata do projeto de recomendações de segurança — permanece no perímetro.',
    dr: 'PPU 1.1 · SPT · domínio SMS',
    guardrails: ['Somente via API', 'Dado de SMS no perímetro', 'Sem escrita autônoma'],
  },
};

export const CLASSIFICATIONS = [
  { id: 'publico', label: 'Público' },
  { id: 'interno', label: 'Interno' },
  { id: 'confidencial', label: 'Confidencial' },
  { id: 'secreto', label: 'Secreto' },
];

export const PRESETS = [
  {
    id: 'cloud_user',
    name: 'Consulta interna na nuvem',
    desc: 'Usuário + dado Interno → API Gateway → AI Gateway → Azure OpenAI + AI Search RAG.',
    config: {
      mode: 'user',
      classification: 'interno',
      anonymized: false,
      strictLatency: false,
      disconnected: false,
      mcpMode: 'remote',
    },
  },
  {
    id: 'onprem_secret',
    name: 'Dado secreto on-prem',
    desc: 'Usuário + dado Secreto → Router bloqueia nuvem e envia via ExpressRoute para SLM + RAG local.',
    config: {
      mode: 'user',
      classification: 'secreto',
      anonymized: false,
      strictLatency: false,
      disconnected: false,
      mcpMode: 'local',
    },
  },
  {
    id: 'agent_mcp',
    name: 'Agente + MCP legado',
    desc: 'Agente aciona o MCP (remoto ou local) e consulta os legados do PPU 1.1: SAP, SIME e, no perímetro, Historian, M@crom e SPT.',
    config: {
      mode: 'agent',
      classification: 'confidencial',
      anonymized: true,
      strictLatency: false,
      disconnected: false,
      mcpMode: 'remote',
    },
  },
];

/**
 * Avalia as regras simplificadas do modelo dual (DR-0001 / 0002 / 0003)
 * e retorna o destino, motivo, métricas simuladas e sequência de passos.
 */
export function evaluateJourney(cfg) {
  const reasons = [];
  let target = 'cloud';

  if (cfg.disconnected) {
    target = 'onprem';
    reasons.push('Modo desconectado (air-gap/disconnect): opera integralmente no perímetro local');
  }
  if (cfg.classification === 'secreto') {
    target = 'onprem';
    reasons.push('Dado Secreto: restrição dura impede envio à nuvem');
  } else if (cfg.classification === 'confidencial' && !cfg.anonymized) {
    target = 'onprem';
    reasons.push('Dado Confidencial não anonimizado: mantido on-prem por soberania');
  }
  if (cfg.strictLatency) {
    target = 'onprem';
    reasons.push('Latência rígida (< 50 ms): inferência deslocada para SLM local');
  }

  if (target === 'cloud') {
    if (cfg.classification === 'confidencial' && cfg.anonymized) {
      reasons.push('Confidencial anonimizado na borda: liberado para Azure Brazil South');
    } else {
      reasons.push(`Classificação ${cfg.classification.toUpperCase()} compatível com Azure PaaS homologado`);
    }
  }

  const useLocalMcp = cfg.mode === 'agent' && (cfg.mcpMode === 'local' || cfg.disconnected);
  const steps = [];

  if (cfg.mode === 'user') {
    if (cfg.disconnected) {
      steps.push(
        step('user_chat', 'Entrada local do usuário', 'Sessão autenticada em rede interna (modo desconectado).', 12),
        step('arc_local', 'Plano local Arc / Azure Local', 'Requisição recebida direto no cluster local sem saída WAN.', 8),
        step('rag_local', 'Recuperação RAG Local', 'Consulta ao índice vetorial local respeitando ACL do usuário.', 18),
        step('slm_local', 'Inferência SLM Local', 'Geração de resposta em GPU local sem egress externo.', 24),
        step('user_chat', 'Resposta entregue ao usuário', 'Conteúdo revisável com citações locais e log de auditoria.', 6)
      );
    } else if (target === 'cloud') {
      steps.push(
        step('user_chat', 'Prompt enviado no canal', `Usuário autenticado (Entra ID + MFA) · dado ${cfg.classification}.`, 14),
        step('apim', 'Borda API Gateway', 'Validação de token, rate-limit e roteamento API First.', 16),
        step('aigw', 'AI Gateway (camada 5b)', cfg.anonymized ? 'DLP/anonimização aplicada + controle FinOps.' : 'Inspeção de prompt, políticas e orçamento FinOps.', 22),
        step('router', 'Intelligent Router → Nuvem', reasons[0], 10),
        step('foundry', 'Inventário de modelos (Foundry)', 'Catálogo homologado: elegibilidade, versão e teto de custo do modelo.', 12),
        step('ai_search', 'RAG em Azure AI Search', 'Busca híbrida vetorial + BM25 com trimming por permissão.', 45),
        step('aoai', 'Inferência Azure OpenAI', 'Geração em Brazil South via Private Endpoint (sem treino).', 190),
        step('aigw', 'Guardrail de saída (5b)', 'Checagem de conformidade, telemetria e registro de tokens.', 18),
        step('user_chat', 'Resposta ao usuário', 'Resposta exibida com fontes internas e aviso de revisão humana.', 12)
      );
    } else {
      steps.push(
        step('user_chat', 'Prompt enviado no canal', `Usuário autenticado · dado ${cfg.classification}.`, 14),
        step('apim', 'Borda API Gateway', 'Validação Entra ID e entrada única corporativa.', 15),
        step('aigw', 'AI Gateway (camada 5b)', 'Detecção de sensibilidade / restrição dura e auditoria.', 18),
        step('router', 'Intelligent Router → On-Prem', reasons[0], 9),
        step('bridge', 'Ponte ExpressRoute / VPN', 'Encaminhamento privado ao perímetro local sem expor à internet.', 14),
        step('arc_local', 'Cluster Arc / Azure Local', 'Políticas de execução e isolamento no compute local.', 10),
        step('rag_local', 'Recuperação RAG Local', 'Consulta ao corpus restrito que nunca sai da planta.', 20),
        step('slm_local', 'Inferência SLM Local', 'SLM local em GPU com latência controlada e zero egress.', 28),
        step('user_chat', 'Resposta ao usuário', 'Entrega segura mantendo soberania do dado no perímetro.', 10)
      );
    }
  } else {
    // Modo Agente (Harness + MCP + Modelo)
    if (cfg.disconnected) {
      steps.push(
        step('agent_harness', 'Agente: plano inicial', 'Harness decompõe objetivo com orçamento de passos em modo desconectado.', 14),
        step('mcp_local', 'Tool Call → MCP Local (stdio)', 'Subprocesso stdio homologado (hash/Artifactory) consulta recurso local.', 18),
        step('historian', 'MCP → Historian', 'Séries de vazão e pressão no PI/SCADA, via API REST já homologada.', 22),
        step('sime', 'MCP → SIME', 'Movimentações e estadias no maior banco da Companhia, sem acesso direto ao Oracle.', 24),
        step('arc_local', 'Contexto no Azure Local', 'Orquestração local mantém dados no perímetro.', 9),
        step('rag_local', 'RAG Local (evidências)', 'Busca vetorial complementar no índice interno.', 18),
        step('slm_local', 'Raciocínio SLM Local', 'Síntese da observação da tool + evidências em modelo local.', 26),
        step('agent_harness', 'Ação / Resposta do Agente', 'Resultado auditado entregue (HITL se ação sensível).', 8)
      );
    } else if (target === 'cloud') {
      steps.push(
        step('agent_harness', 'Agente: plano e contexto', 'Agent Harness cria plano de execução com identidade própria.', 18),
        step('apim', 'Borda API Gateway', 'Autenticação da identidade do agente e políticas corporativas.', 15),
        step('aigw', 'AI Gateway (camada 5b)', 'Valida MCPs permitidos, chave virtual e teto de custo.', 20),
        step('router', 'Intelligent Router → Nuvem', reasons[0], 10),
        step('foundry', 'Inventário de modelos (Foundry)', 'Seleção no catálogo corporativo antes da chamada ao provedor.', 12),
        step('aoai', 'LLM Planejamento (OpenAI)', 'Modelo seleciona tool e parâmetros estruturados.', 145),
        useLocalMcp
          ? step('mcp_local', 'Tool Call → MCP Local (stdio)', 'Execução via subprocesso local homologado (fora do gateway nuvem).', 24)
          : step('mcp_cloud', 'Tool Call → MCP Remoto', 'Invocação HTTPS via API Gateway / MCP Enterprise contra API legada.', 52),
        step('sap', 'MCP → SAP ECC/BW', 'ERP núcleo: custos e KPIs por API/RFC governada, sem ponto a ponto.', 28),
        step('sime', 'MCP → SIME', 'Programação de embarcação e recursos pela API catalogada no ibus.', 24),
        step('ai_search', 'RAG em Azure AI Search', 'Enriquecimento com documentos corporativos autorizados.', 42),
        step('aoai', 'Síntese final (OpenAI)', 'Consolida observação da tool + RAG em resposta verificável.', 170),
        step('agent_harness', 'Entrega & Telemetria', 'Agente conclui ciclo, registra trilha e aguarda HITL se aplicável.', 14)
      );
    } else {
      steps.push(
        step('agent_harness', 'Agente: plano e contexto', 'Agent Harness recebe tarefa com restrição dura de dado/latência.', 18),
        step('apim', 'Borda API Gateway', 'Entrada governada e identificação do agente.', 14),
        step('aigw', 'AI Gateway (camada 5b)', 'Aplica política de soberania e bloqueio de saída externa.', 18),
        step('router', 'Intelligent Router → On-Prem', reasons[0], 10),
        step('bridge', 'Ponte ExpressRoute / VPN', 'Canal privado até o cluster Azure Local.', 13),
        step('arc_local', 'Runtime Arc / Azure Local', 'Garante execução sob políticas Arc no perímetro.', 10),
        useLocalMcp
          ? step('mcp_local', 'Tool Call → MCP Local (stdio)', 'Subprocesso stdio local acessa fonte/legado sem sair do perímetro.', 20)
          : step('mcp_cloud', 'Tool Call → MCP Remoto (API Gateway)', 'Chamada controlada de metadados não sensíveis via MCP Enterprise.', 48),
        step('historian', 'MCP → Historian', 'Contexto operacional de sensores permanece no perímetro.', 20),
        step('spt', 'MCP → SPT', 'Permissão de trabalho (SMS) consultada só pela API do legado.', 18),
        step('macrom', 'MCP → M@crom', 'Ocorrências das salas de controle, criticidade crítica no PPU 1.1.', 16),
        step('rag_local', 'RAG Local', 'Recupera contexto restrito no banco vetorial on-prem.', 20),
        step('slm_local', 'Síntese SLM Local', 'Geração final local com baixa latência e zero vazamento.', 28),
        step('agent_harness', 'Entrega & Auditoria', 'Trilha completa gravada; aprovação humana em ações críticas.', 12)
      );
    }
  }

  const totalLatencyMs = steps.reduce((acc, s) => acc + s.latencyMs, 0);
  const simulatedTokens =
    cfg.mode === 'agent'
      ? target === 'cloud'
        ? 2480
        : 1640
      : target === 'cloud'
        ? 1120
        : 780;

  return {
    target,
    useLocalMcp,
    reasons,
    steps,
    totalLatencyMs,
    simulatedTokens,
  };
}

function step(stationId, title, detail, latencyMs) {
  return { stationId, title, detail, latencyMs };
}
