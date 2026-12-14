#!/bin/sh
# -----------------------------------------------------------------------------
# Credential-proxy variant of the project's docker/entrypoint.sh.
# Use it only when nginx must attach a gateway credential server-side; copy it to
# docker/entrypoint.sh together with nginx.conf.template -> docker/nginx.conf.template.
# It writes the same window.__ENV__ shape as the default entrypoint, which
# src/shared/config/env.ts validates. That global is the one runtime-config owner.
# Never prints secrets sourced from BACKEND_BASIC_PASS to stdout or stderr.
# -----------------------------------------------------------------------------
set -eu

umask 077

fail() {
  printf '%s\n' "[web-entrypoint] $1" >&2
  exit 1
}

require_value() {
  eval "value=\${$1-}"
  [ -n "$value" ] || fail "$1 is required"
}

reject_control_characters() {
  if printf '%s' "$2" | LC_ALL=C grep -q '[[:cntrl:]]'; then
    fail "$1 must not contain control characters"
  fi
}

require_value APP_BASE_PATH
require_value BACKEND_UPSTREAM_ORIGIN
require_value BACKEND_BASE_PATH
require_value BACKEND_BASIC_USER
require_value BACKEND_BASIC_PASS

case "$APP_BASE_PATH" in
  /|/*/) ;;
  *) fail "APP_BASE_PATH must begin and end with '/'" ;;
esac
case "$APP_BASE_PATH" in
  *'//'*) fail "APP_BASE_PATH must not contain an empty segment" ;;
  *[!abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789./_-]*) fail "APP_BASE_PATH contains unsupported characters" ;;
  */./*|*/../*) fail "APP_BASE_PATH must not contain traversal segments" ;;
esac

BACKEND_UPSTREAM_ORIGIN=${BACKEND_UPSTREAM_ORIGIN%/}
if ! printf '%s\n' "$BACKEND_UPSTREAM_ORIGIN" | grep -Eq '^https?://[A-Za-z0-9.-]+(:[0-9]+)?$'; then
  fail "BACKEND_UPSTREAM_ORIGIN must be an http(s) origin with an optional port"
fi

BACKEND_BASE_PATH=${BACKEND_BASE_PATH%/}
if ! printf '%s\n' "$BACKEND_BASE_PATH" | grep -Eq '^/([A-Za-z0-9._-]+/)*[A-Za-z0-9._-]*$'; then
  fail "BACKEND_BASE_PATH must be a slash-delimited path"
fi
case "$BACKEND_BASE_PATH" in
  */.|*/..|*/./*|*/../*) fail "BACKEND_BASE_PATH must not contain traversal segments" ;;
esac

: "${ENVIRONMENT:=staging}"
: "${APP_VERSION:=unknown}"
: "${REQUEST_TIMEOUT_MS:=30000}"
: "${FEATURE_FLAGS_JSON:={}}"

case "$ENVIRONMENT" in
  development|staging|production) ;;
  *) fail "ENVIRONMENT must be development, staging, or production" ;;
esac
case "$REQUEST_TIMEOUT_MS" in
  *[!0-9]*|'') fail "REQUEST_TIMEOUT_MS must be a positive integer" ;;
esac
[ "$REQUEST_TIMEOUT_MS" -gt 0 ] || fail "REQUEST_TIMEOUT_MS must be a positive integer"

reject_control_characters BACKEND_BASIC_USER "$BACKEND_BASIC_USER"
reject_control_characters BACKEND_BASIC_PASS "$BACKEND_BASIC_PASS"

FEATURE_FLAGS_JSON=$(printf '%s' "$FEATURE_FLAGS_JSON" | jq -ce 'if type == "object" and all(.[]; type == "boolean") then . else error("must be an object of booleans") end') \
  || fail "FEATURE_FLAGS_JSON must be a JSON object of booleans"

API_BASE_URL="${APP_BASE_PATH}api"
BACKEND_BASIC_AUTH_B64=$(printf '%s' "${BACKEND_BASIC_USER}:${BACKEND_BASIC_PASS}" | base64 | tr -d '\n')
PUBLIC_ROOT="/usr/share/nginx/html${APP_BASE_PATH%/}"

[ -f "${PUBLIC_ROOT}/index.html" ] || fail "built application is missing from ${PUBLIC_ROOT}"

export APP_BASE_PATH BACKEND_UPSTREAM_ORIGIN BACKEND_BASE_PATH BACKEND_BASIC_AUTH_B64

# Render browser-safe config.js (no credentials). jq escapes every value; string
# substitution into JavaScript source would let a crafted value inject script.
CONFIG_JSON=$(jq -cn \
  --arg api "$API_BASE_URL" \
  --arg environment "$ENVIRONMENT" \
  --arg version "$APP_VERSION" \
  --argjson timeout "$REQUEST_TIMEOUT_MS" \
  --argjson flags "$FEATURE_FLAGS_JSON" \
  '{API_BASE_URL:$api,ENVIRONMENT:$environment,APP_VERSION:$version,REQUEST_TIMEOUT_MS:$timeout,FEATURE_FLAGS:$flags}') \
  || fail "runtime configuration could not be rendered"
printf 'window.__ENV__ = %s;\n' "$CONFIG_JSON" > "${PUBLIC_ROOT}/config.js"

# Render unprivileged Nginx reverse-proxy configuration
envsubst '${APP_BASE_PATH} ${BACKEND_UPSTREAM_ORIGIN} ${BACKEND_BASE_PATH} ${BACKEND_BASIC_AUTH_B64}' \
  < /etc/app/nginx.conf.template > /tmp/app-nginx.conf

# Strip credentials from memory before spawning process
unset BACKEND_BASIC_USER BACKEND_BASIC_PASS BACKEND_BASIC_AUTH_B64

# Validate Nginx syntax before handing off control
nginx -t -c /tmp/app-nginx.conf
exec "$@"
