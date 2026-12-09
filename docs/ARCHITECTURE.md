# Arquitetura do aplicativo

Visão do código e da cena 3D. Tudo é **front-end estático**; não há API própria nem persistência.

## Diagrama lógico

```text
┌─────────────────────────────────────────────────────────────┐
│ index.html + src/style.css                                  │
│  topbar · controls · scene · sidepanel · bottombar          │
└───────────────┬─────────────────────────────────────────────┘
                │
                ▼
┌───────────────────────┐     ┌──────────────────────────────┐
│ src/main.js           │────▶│ src/sim/engine.js            │
│ orquestra UI + loop   │     │ estado + roteamento híbrido  │
└───────────┬───────────┘     └──────────────┬───────────────┘
            │                                │
            │                     ┌──────────┴──────────┐
            │                     ▼                     ▼
            │            scenarios.js            democratizacao.js
            │            estações/zonas          esteira / gates
            │            presets/camadas         LANES / DEMAND
            ▼
┌───────────────────────┐
│ src/scene/            │  world.js · token.js · cameras.js
│ Three.js              │
└───────────────────────┘
```

## Estrutura de pastas

```text
.
├── index.html              # shell da UI
├── public/
│   ├── brand/              # logo / prédio (texturas)
│   └── icons/              # ícones Azure / sistemas
├── src/
│   ├── main.js             # bootstrap, views, loop de render
│   ├── style.css
│   ├── sim/
│   │   ├── engine.js       # estado da simulação (usuário/agente)
│   │   ├── scenarios.js    # STATIONS, ZONES, LAYERS, PRESETS
│   │   └── democratizacao.js  # esteira, portões, playback
│   ├── scene/
│   │   ├── world.js        # ilhas, estações, esteira, prédio
│   │   ├── token.js        # “pacote” animado
│   │   └── cameras.js      # presets de câmera + OrbitControls
│   └── ui/
│       ├── topbar.js
│       ├── controls.js
│       ├── sidepanel.js
│       ├── bottombar.js
│       └── fallback.js     # diagrama 2D sem WebGL
├── docker/40-basic-auth.sh
├── nginx.conf
├── Dockerfile
└── vite.config.js
```

## Views (`appView`)

Definidas em `src/main.js`:

| id | Comportamento |
|---|---|
| `arquitetura` | Foco no fluxo Usuário/Agente e estações DR |
| `democratizacao` | Esteira de demanda + portões de risco |
| `combinada` | Ambos na mesma cena |

## Zonas da cena (`ZONES`)

| Zona | Papel |
|---|---|
| Consumo | Canais / entrada do usuário ou agente |
| Ferramentas | Studio, Foundry (inventário de modelos), etc. |
| Borda & Roteamento | Edge, Intelligent Router, APIM / AI Gateway |
| Zona Nuvem · Azure | OpenAI, Search, ML, runtime |
| Zona On-Premises | Arc / Local / SLM / RAG local |
| Sistemas legados | SAP, SIME, Historian, M@crom, SPT |

## Camadas DR (`LAYERS`)

Alinhadas ao DR-ARQIA-0002 §7 (1–9 + 5b). O número da camada aparece no painel **Estação em Foco**, não como placa solta na cena.

## Dados e roteamento

- Classificações: Público · Interno · Confidencial · Secreto
- Gatilhos: `strictLatency`, `disconnected`, `anonymized`, `mcpMode` (`remote` | `local`)
- Presets em `PRESETS` (`scenarios.js`) encapsulam combinações comuns

O motor (`engine.js`) calcula o caminho e a estação ativa; `token.js` / `world.js` só visualizam.

## Democratização (esteira)

`democratizacao.js` define:

- origem da demanda (`DEMAND_ORIGIN`) e prédio na entrada da esteira
- portões de risco (`RISK_GATES`)
- faixas Negócio / TI (`LANES`)
- playback temporal (`playbackDemocratization`, `resetDemoPlayback`)

MCP na demo encadeia para legados quando o fluxo exige.

## Build

- Vite (`base: './'`) → `dist/`
- Docker multi-stage: `node:22-alpine` build + `nginx:1.27-alpine` serve porta **8080**
- Auth opcional no entrypoint (`docker/40-basic-auth.sh`)
