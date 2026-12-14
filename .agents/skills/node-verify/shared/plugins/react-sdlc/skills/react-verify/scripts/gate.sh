#!/usr/bin/env sh
# react-verify's gate for Linux, macOS, CI, and Git Bash. Delegates to gate.mjs.
# Exit codes match gate.ps1: 0 GATE-PASS, 1 GATE-FAIL, 2 GATE-INCOMPLETE.
# A required check that did not run never produces GATE-PASS.
# Arguments are forwarded unchanged, for example:
#   ./gate.sh --diff-path src/app/App.tsx --base origin/main
set -u

script_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)

if ! command -v node >/dev/null 2>&1; then
  printf '%s\n' '## Gate results' \
    '| Check | Command | Exit code | Result |' \
    '|---|---|---|---|' \
    '| typecheck | npx tsc --noEmit | n/a | NOT RUN |' \
    '| lint | npx eslint <changed files> | n/a | NOT RUN |' \
    '' \
    '- typecheck (required): node is not on PATH' \
    '- lint (required): node is not on PATH' \
    '' \
    'GATE-INCOMPLETE: typecheck, lint'
  exit 2
fi

exec node "${script_dir}/gate.mjs" "$@"
