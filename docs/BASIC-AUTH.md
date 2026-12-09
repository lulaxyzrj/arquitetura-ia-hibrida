# Basic Auth (vários usuários)

O nginx no container pode exigir login HTTP Basic. Credenciais **não** vão no Git: ficam no **Secret Manager**.

## Modos

| Modo | Env | Quando usar |
|---|---|---|
| Vários usuários | `BASIC_AUTH_HTPASSWD` | Padrão recomendado |
| Um usuário | `BASIC_AUTH_USER` + `BASIC_AUTH_PASSWORD` | Demo rápida |
| Sem auth | (nenhuma) | Dev local / serviço aberto |

## Gerar htpasswd

### Com `htpasswd` (apache2-utils)

```bash
sudo apt install -y apache2-utils   # Debian/Ubuntu/WSL

htpasswd -nbB bpacheco 'SUA_SENHA' > /tmp/htpasswd
htpasswd -nbB jfaria 'SUA_SENHA' >> /tmp/htpasswd
htpasswd -nbB cpaoliello 'SUA_SENHA' >> /tmp/htpasswd
htpasswd -nbB aleonardo 'SUA_SENHA' >> /tmp/htpasswd
```

### Sem `htpasswd` (Python + bcrypt)

```bash
pip install bcrypt   # se necessário

python3 - <<'PY'
from pathlib import Path
import bcrypt
users = [
  ("bpacheco", "SUA_SENHA"),
  ("jfaria", "SUA_SENHA"),
  ("cpaoliello", "SUA_SENHA"),
  ("aleonardo", "SUA_SENHA"),
]
lines = []
for u, p in users:
    h = bcrypt.hashpw(p.encode(), bcrypt.gensalt(rounds=5)).decode()
    if h.startswith("$2b$"):
        h = "$2y$" + h[4:]
    lines.append(f"{u}:{h}")
Path("/tmp/htpasswd").write_text("\n".join(lines) + "\n")
print("ok", len(lines), "users")
PY
```

## Secret Manager

```bash
PROJECT=arq-ia-hibrida-lhg
SA=865643150683-compute@developer.gserviceaccount.com   # SA do Cloud Run

# 1ª vez
gcloud secrets create basic-auth-htpasswd \
  --project="$PROJECT" \
  --replication-policy=automatic

# Sempre que mudar usuários/senhas
gcloud secrets versions add basic-auth-htpasswd \
  --project="$PROJECT" \
  --data-file=/tmp/htpasswd

gcloud secrets add-iam-policy-binding basic-auth-htpasswd \
  --project="$PROJECT" \
  --member="serviceAccount:${SA}" \
  --role="roles/secretmanager.secretAccessor"

rm -f /tmp/htpasswd
```

**Importante:** criar o secret vazio sem `versions add` quebra o deploy (`versions/latest was not found`).

## Ligar no Cloud Run

```bash
gcloud run deploy tp-arq-ia-hibrida \
  --source . \
  --project="$PROJECT" \
  --region=us-central1 \
  --allow-unauthenticated \
  --update-secrets=BASIC_AUTH_HTPASSWD=basic-auth-htpasswd:latest \
  --remove-secrets=BASIC_AUTH_USER,BASIC_AUTH_PASSWORD
```

Só atualizar usuários (já existe revisão com a env):

```bash
gcloud run services update tp-arq-ia-hibrida \
  --project="$PROJECT" \
  --region=us-central1 \
  --update-secrets=BASIC_AUTH_HTPASSWD=basic-auth-htpasswd:latest
```

## Testar

```bash
URL=https://tp-arq-ia-hibrida-XXXX.run.app

curl -s -o /dev/null -w '%{http_code}\n' -u 'jfaria:SUA_SENHA' "$URL/"
# esperado: 200

curl -s -o /dev/null -w '%{http_code}\n' -u 'jfaria:errada' "$URL/"
# esperado: 401
```

### Browser “só aceita o primeiro usuário”

O Chrome/Edge **guarda** o Basic Auth do domínio. Para outro login: janela anônima, limpar senhas do site, ou teste via `curl`.

## Usuários de referência (exemplo de operação)

Não versionar senhas. Em ambiente de demo já usado:

| Usuário | Papel típico |
|---|---|
| `bpacheco` | Time interno |
| `jfaria` | Time interno |
| `cpaoliello` | Time interno |
| `aleonardo` | Time interno |

Rotacione a senha compartilhada periodicamente e gere nova versão do secret.
