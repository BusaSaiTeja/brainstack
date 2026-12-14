#!/usr/bin/env sh
# node-verify's gate for Linux, macOS, CI, and Git Bash. Delegates to gate.mjs.
set -u

script_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)

if ! command -v node >/dev/null 2>&1; then
  printf '%s\n' '## Gate results' \
    '| Check | Command | Exit code | Result |' \
    '|---|---|---|---|' \
    '| syntax | node --check <changed js files> | n/a | NOT RUN |' \
    '| test | npm run check | n/a | NOT RUN |' \
    '' \
    '- syntax (required): node is not on PATH' \
    '- test (required): node is not on PATH' \
    '' \
    'GATE-INCOMPLETE: syntax, test'
  exit 2
fi

exec node "${script_dir}/gate.mjs" "$@"
