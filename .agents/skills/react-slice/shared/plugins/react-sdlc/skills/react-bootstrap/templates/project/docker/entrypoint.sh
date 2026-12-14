#!/bin/sh
# Render public configuration with JSON escaping; no backend credential belongs here.
set -eu
APP_BASE_PATH="${APP_BASE_PATH:-/}"
printf '%s' "$APP_BASE_PATH" | grep -Eq '^/([A-Za-z0-9_-]+/)*$' || { echo 'Invalid APP_BASE_PATH' >&2; exit 1; }
PUBLIC_ROOT="/usr/share/nginx/html${APP_BASE_PATH%/}"
[ -f "$PUBLIC_ROOT/index.html" ] || { echo 'Missing application at configured base path' >&2; exit 1; }
case "${ENVIRONMENT:-production}" in development|staging|production) ;; *) echo 'Invalid ENVIRONMENT' >&2; exit 1;; esac
CONFIG_JSON=$(jq -cn \
    --arg api "${API_BASE_URL:-${APP_BASE_PATH}api}" \
    --arg environment "${ENVIRONMENT:-production}" \
    --arg version "${APP_VERSION:-0.1.0}" \
    --argjson timeout "${REQUEST_TIMEOUT_MS:-30000}" \
    '{API_BASE_URL:$api,ENVIRONMENT:$environment,APP_VERSION:$version,REQUEST_TIMEOUT_MS:$timeout,FEATURE_FLAGS:{}}')
printf 'window.__ENV__ = %s;\n' "$CONFIG_JSON" > "$PUBLIC_ROOT/config.js"
export APP_BASE_PATH
envsubst '${APP_BASE_PATH}' < /etc/app/nginx.conf.template > /tmp/app-nginx.conf
nginx -t -c /tmp/app-nginx.conf
exec "$@"
