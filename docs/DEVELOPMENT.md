# Desenvolvimento

## Pré-requisitos

- Node.js **20+** (recomendado 22, igual ao Dockerfile)
- npm 10+
- Navegador com WebGL para a cena 3D

## Scripts

| Comando | Função |
|---|---|
| `npm install` | Instala dependências (`three`, `vite`) |
| `npm run dev` | Vite em `127.0.0.1:5173` |
| `npm run build` | Gera `dist/` |
| `npm run preview` | Serve o build em `127.0.0.1:4173` |

Configuração em `vite.config.js` (`base: './'` para deploy relativo).

## Fluxo de trabalho sugerido

1. Subir `npm run dev`
2. Alterar `src/sim/scenarios.js` para estações / presets
3. Alterar `src/sim/democratizacao.js` para esteira / portões
4. Ajustar malha / materiais em `src/scene/world.js`
5. Validar UI em `src/ui/*` e `src/style.css`
6. `npm run build` antes de abrir PR ou deploy

## Convenções

- **pt-BR** em textos de interface e comentários voltados ao usuário
- JavaScript vanilla (ES modules); sem React/Vue
- Estado da simulação só no `engine` (e playback em `democratizacao`); a cena é apresentação
- Ícones em `public/icons/`; brand em `public/brand/`
- Não versionar `node_modules/`, `dist/`, `.env`, secrets

## Docker local (opcional)

```bash
docker build -t arquitetura-ia-hibrida .
docker run --rm -p 8080:8080 arquitetura-ia-hibrida
# http://127.0.0.1:8080
```

Com um usuário:

```bash
docker run --rm -p 8080:8080 \
  -e BASIC_AUTH_USER=demo \
  -e BASIC_AUTH_PASSWORD='troque-me' \
  arquitetura-ia-hibrida
```

## Troubleshooting

| Sintoma | O que checar |
|---|---|
| Tela preta / sem 3D | WebGL; use o fallback 2D ou outro browser/GPU |
| `file://` não carrega módulos | Use `npm run dev` ou `preview` |
| Porta 5173 ocupada | `npx vite --port 5174` ou mate o processo antigo |
| Ícone / textura sumiu | Caminho em `public/` e hard refresh |
| Auth local não pede senha | Sem `BASIC_AUTH_*` o nginx fica com auth off (esperado) |

## Testes manuais mínimos

Antes de merge / deploy:

- [ ] View Arquitetura: preset “Consulta interna na nuvem”
- [ ] Preset “Dado secreto on-prem” (roteamento on-prem)
- [ ] Preset “Agente + MCP legado”
- [ ] View Democratização: pacote anda na esteira; “Reiniciar ciclo”
- [ ] View Combinada
- [ ] Clique em estação → painel lateral com camada
- [ ] `npm run build` sem erro
