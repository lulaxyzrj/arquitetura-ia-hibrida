# Deploy (Docker e Cloud Run)

A imagem compila o Vite e serve `dist/` com **nginx** na porta **8080**.

## Build local da imagem

```bash
docker build -t arquitetura-ia-hibrida .
docker run --rm -p 8080:8080 arquitetura-ia-hibrida
```

## Cloud Run — serviço público

Adequado para demos internas sem login (ou atrás de outra camada).

```bash
export PROJECT=arq-ia-hibrida-lhg   # ajuste
export REGION=us-central1

gcloud run deploy arquitetura-ia-hibrida \
  --source . \
  --project="$PROJECT" \
  --region="$REGION" \
  --allow-unauthenticated
```

`--source .` usa o `Dockerfile` deste repositório (Cloud Build).

## Cloud Run — serviço com Basic Auth

Use um **segundo** serviço (ex.: `tp-arq-ia-hibrida`) quando quiser o popup de usuário/senha do navegador.

1. Prepare o secret htpasswd — veja [BASIC-AUTH.md](BASIC-AUTH.md).
2. Deploy apontando a env `BASIC_AUTH_HTPASSWD` para o secret:

```bash
export PROJECT=arq-ia-hibrida-lhg
export REGION=us-central1
export SERVICE=tp-arq-ia-hibrida

gcloud run deploy "$SERVICE" \
  --source . \
  --project="$PROJECT" \
  --region="$REGION" \
  --allow-unauthenticated \
  --update-secrets=BASIC_AUTH_HTPASSWD=basic-auth-htpasswd:latest \
  --remove-secrets=BASIC_AUTH_USER,BASIC_AUTH_PASSWORD
```

`--allow-unauthenticated` no IAM do Cloud Run é necessário para o navegador chegar no nginx; a proteção fica no **Basic Auth** do nginx.

### Alternativa: um único usuário

```bash
gcloud run deploy "$SERVICE" \
  --source . \
  --project="$PROJECT" \
  --region="$REGION" \
  --allow-unauthenticated \
  --update-secrets=BASIC_AUTH_USER=basic-auth-user:latest,BASIC_AUTH_PASSWORD=basic-auth-password:latest \
  --remove-secrets=BASIC_AUTH_HTPASSWD
```

Prioridade no container: **HTPASSWD** > USER+PASSWORD > auth off.  
Detalhes em `docker/40-basic-auth.sh`.

## Atualizar só o secret (sem rebuild)

Depois de `gcloud secrets versions add basic-auth-htpasswd ...`:

```bash
gcloud run services update tp-arq-ia-hibrida \
  --project="$PROJECT" \
  --region="$REGION" \
  --update-secrets=BASIC_AUTH_HTPASSWD=basic-auth-htpasswd:latest
```

Isso cria uma revisão nova (o entrypoint relê o secret).

## Variáveis / secrets

| Nome | Tipo | Uso |
|---|---|---|
| `BASIC_AUTH_HTPASSWD` | Secret (texto multilinha) | Conteúdo completo do arquivo htpasswd |
| `BASIC_AUTH_USER` | Secret / env | Login único (fallback) |
| `BASIC_AUTH_PASSWORD` | Secret / env | Senha única (fallback) |

Sem nenhuma delas: auth desligada (dev / serviço público).

## Health / porta

- Container escuta **8080**
- Cloud Run detecta automaticamente
- Não há endpoint `/health` dedicado; `GET /` com auth (se houver) basta

## Checklist pós-deploy

- [ ] URL abre (ou pede Basic Auth)
- [ ] Cena 3D ou fallback carrega
- [ ] Logs do Cloud Run mostram `basic-auth: enabled...` ou `disabled...`
- [ ] `curl -u user:pass -I URL` → 200; senha errada → 401
