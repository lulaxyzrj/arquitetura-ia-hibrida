# Segurança

## O que este app é

Aplicação **estática** de demonstração. Não armazena credenciais da TRANSPETRO, não chama Azure OpenAI de verdade e não processa dado classificado.

## Segredos

- Basic Auth e demais secrets ficam no **Google Secret Manager** / variáveis do Cloud Run
- Não versionar `.env`, htpasswd, senhas ou chaves de serviço
- Ver [docs/BASIC-AUTH.md](docs/BASIC-AUTH.md)

## Superfície de ataque (produção)

| Camada | Nota |
|---|---|
| Cloud Run IAM | `allUsers` + Basic Auth no nginx = qualquer um alcança o challenge; só quem tem senha entra |
| Basic Auth | Senha compartilhada é frágil; rotacione; prefira IAP quando houver domínio |
| Conteúdo | XSS típico de front estático: evite `innerHTML` com input externo (hoje o conteúdo é controlado) |

## Reporte

Se encontrar vazamento de secret, senha em commit ou exposição indevida, avise o mantenedor do projeto **antes** de abrir issue pública e rotacione a credencial.
