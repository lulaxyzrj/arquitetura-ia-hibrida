# Arquitetura de IA Híbrida

Simulador 3D conceitual (**dados simulados**) da jornada de **Usuário (Chat/RAG)** e **Agente (Harness + MCP)** na arquitetura híbrida nuvem / on-premises da Fundação de Arquitetura de IA da TRANSPETRO.

Referências conceituais: `DR-ARQIA-0001` (abordagem dual), `DR-ARQIA-0002` (nuvem Azure), `DR-ARQIA-0003` (on-prem), e demonstração visual alinhada a democratização (`DR-ARQIA-0005` / PPU 1.5).

| | |
|---|---|
| **Stack** | Vite 6 · JavaScript (ES modules) · Three.js · OrbitControls · CSS variables |
| **Runtime** | Estático (`dist/`) servido por nginx (Docker / Cloud Run) |
| **Idioma da UI** | pt-BR |

> Não é backend de IA nem ambiente de produção. Não processa dado real da companhia.

## Começar em 30 segundos

```bash
npm install
npm run dev
```

Abra o endereço do Vite (em geral `http://127.0.0.1:5173`).

Não abra `index.html` via `file://` — o navegador bloqueia módulos ES por CORS.

```bash
npm run build    # gera dist/
npm run preview  # sobe preview em :4173
```

## O que o app mostra

### Modos de visualização

- **Arquitetura** — fluxo Usuário / Agente nas zonas Consumo, Ferramentas, Borda, Nuvem, On-Prem e Legados.
- **Democratização** — esteira de demanda (Negócio ↔ TI), portões de risco e pacote animado.
- **Combinada** — arquitetura + esteira na mesma cena.

### Controles principais

- Toggle **Usuário / Agente**
- Classificação do dado: Público, Interno, Confidencial (anonimização na borda), Secreto
- Gatilhos on-prem: latência rígida (`< 50 ms`) e modo desconectado (air-gap)
- Presets: *Consulta interna na nuvem*, *Dado secreto on-prem*, *Agente + MCP legado*
- Câmeras (inclui *Seguir token*), clique nas estações, painel lateral com camada DR e guardrails
- Fallback 2D se WebGL não estiver disponível

## Documentação

| Documento | Conteúdo |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Estrutura de pastas, módulos e fluxo de dados |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) | Desenvolvimento local, convenções, troubleshooting |
| [docs/DEPLOY.md](docs/DEPLOY.md) | Docker e Cloud Run |
| [docs/BASIC-AUTH.md](docs/BASIC-AUTH.md) | Basic Auth (1 ou N usuários) via Secret Manager |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Como contribuir neste repositório |
| [SECURITY.md](SECURITY.md) | Segredos, escopo e reporte |
| [LICENSE](LICENSE) | Uso interno / restrições |

## Deploy rápido (Cloud Run)

```bash
# Serviço público (sem login)
gcloud run deploy arquitetura-ia-hibrida \
  --source . \
  --project=SEU_PROJECT \
  --region=us-central1 \
  --allow-unauthenticated
```

Para o serviço restrito com Basic Auth (vários usuários), veja [docs/BASIC-AUTH.md](docs/BASIC-AUTH.md) e [docs/DEPLOY.md](docs/DEPLOY.md).

## Requisitos

- Node.js 20+ (imagem Docker usa Node 22)
- Conta Google Cloud + `gcloud` (só para deploy)
- Navegador com WebGL (ou use o fallback 2D)

## Aviso

Material de **comunicação e alinhamento** da Fundação de Arquitetura de IA. Nomes de produtos Microsoft / Azure são ilustrativos e **não** homologam, contratam nem liberam dado.
