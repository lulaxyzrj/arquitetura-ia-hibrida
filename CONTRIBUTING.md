# Contribuindo

Obrigado por melhorar o simulador. Este repositório é **front-end estático** de comunicação da Fundação de Arquitetura de IA.

## Antes de abrir PR

1. Leia [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) e [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
2. Rode o checklist manual de desenvolvimento
3. `npm run build` sem erro
4. Não commite `node_modules/`, `dist/`, `.env` nem arquivos de secret

## Escopo aceito

- Correções de UI / cena / roteamento simulado
- Novos presets ou estações alinhados aos DRs
- Docs e scripts de deploy
- Acessibilidade e fallback 2D

## Fora de escopo (sem alinhamento prévio)

- Backend real de IA / APIs com dado da companhia
- Homologação ou “aprovação” de produto Microsoft no app
- Credenciais ou senhas no repositório
- Redesign que quebre a leitura das zonas DR

## Estilo

- pt-BR na UI
- Diffs pequenos e focados
- Mensagens de commit no imperativo, com o *porquê* (ex.: “fix esteira: MCP deve chegar ao legado”)

## Segurança

Veja [SECURITY.md](SECURITY.md). Nunca cole senhas de Basic Auth em issue/PR.
