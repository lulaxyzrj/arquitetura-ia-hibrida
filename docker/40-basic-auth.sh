#!/bin/sh
# Habilita Basic Auth no nginx.
# Prioridade:
#   1) BASIC_AUTH_HTPASSWD  — conteúdo completo do arquivo htpasswd (vários usuários)
#   2) BASIC_AUTH_USER + BASIC_AUTH_PASSWORD — um único usuário
# Sem nenhuma das opções: auth off (dev/local).
set -eu

CONF=/etc/nginx/conf.d/default.conf
HTPASSWD_FILE=/etc/nginx/htpasswd

enable_auth() {
  sed -i \
    's|#AUTH_PLACEHOLDER|auth_basic "Arquitetura IA Hibrida";\n    auth_basic_user_file /etc/nginx/htpasswd;|' \
    "$CONF"
}

if [ -n "${BASIC_AUTH_HTPASSWD:-}" ]; then
  printf '%s\n' "$BASIC_AUTH_HTPASSWD" > "$HTPASSWD_FILE"
  chmod 644 "$HTPASSWD_FILE"
  enable_auth
  n=$(grep -c . "$HTPASSWD_FILE" || true)
  echo "basic-auth: enabled via BASIC_AUTH_HTPASSWD (${n} entries)"
elif [ -n "${BASIC_AUTH_USER:-}" ] && [ -n "${BASIC_AUTH_PASSWORD:-}" ]; then
  htpasswd -nbB "$BASIC_AUTH_USER" "$BASIC_AUTH_PASSWORD" > "$HTPASSWD_FILE"
  enable_auth
  echo "basic-auth: enabled for user=${BASIC_AUTH_USER}"
else
  sed -i 's|#AUTH_PLACEHOLDER|auth_basic off;|' "$CONF"
  echo "basic-auth: disabled (set BASIC_AUTH_HTPASSWD or USER+PASSWORD to enable)"
fi
