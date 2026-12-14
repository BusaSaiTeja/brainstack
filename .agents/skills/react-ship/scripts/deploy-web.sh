#!/usr/bin/env bash
# =============================================================================
# Web release script for React (Vite) and Next.js images on a VM over SSH.
# Runs local gates, builds and pushes an image, starts a candidate container on
# a loopback port, checks its health, then replaces the live container.
#
# Downtime: the live container is removed before the new one starts, so the
# swap has a service gap. This script records the gap; it does not measure or
# promise zero downtime. A routing layer (two upstreams behind a proxy) is
# required for that claim, and it needs its own measurement.
#
# DEPLOY_PROFILE selects the container port: vite-static and nextjs-static
# listen on 8080 (nginx); nextjs-node listens on 3000 (node server.js).
# =============================================================================
set -Eeuo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEPLOY_ENV_FILE="${DEPLOY_ENV_FILE:-${PROJECT_ROOT}/.deploy.env}"

die() {
  printf '%s\n' "[deploy-web] ERROR: $1" >&2
  exit 1
}

on_error() {
  local exit_code=$?
  printf '%s\n' "[deploy-web] failed at line $1 (exit ${exit_code})" >&2
  exit "${exit_code}"
}
trap 'on_error $LINENO' ERR

require_command() {
  command -v "$1" >/dev/null 2>&1 || die "required command is unavailable: $1"
}

require_value() {
  local value_name="$1"
  [[ -n "${!value_name:-}" ]] || die "${value_name} must be set in ${DEPLOY_ENV_FILE}"
}

[[ -f "${DEPLOY_ENV_FILE}" ]] || die "deployment config not found: ${DEPLOY_ENV_FILE} (copy .deploy.env.example)"

# shellcheck disable=SC1090
source "${DEPLOY_ENV_FILE}"

for cmd in docker git npm ssh curl; do
  require_command "${cmd}"
done

for val in DOCKER_USER IMAGE_NAME VM_USER VM_HOST VM_KEY_PATH CONTAINER_NAME HOST_PORT CANDIDATE_PORT APP_BASE_PATH; do
  require_value "${val}"
done

DEPLOY_PROFILE="${DEPLOY_PROFILE:-vite-static}"
case "${DEPLOY_PROFILE}" in
  vite-static|nextjs-static) CONTAINER_PORT=8080 ;;
  nextjs-node) CONTAINER_PORT=3000 ;;
  *) die "DEPLOY_PROFILE must be vite-static, nextjs-static, or nextjs-node" ;;
esac
DOCKERFILE="${DOCKERFILE:-Dockerfile}"
HEALTH_PATH="/healthz"

[[ -f "${VM_KEY_PATH}" ]] || die "VM_KEY_PATH does not point to a readable private key"
[[ -f "${PROJECT_ROOT}/${DOCKERFILE}" ]] || die "DOCKERFILE not found: ${DOCKERFILE}"

if [[ "${ALLOW_DIRTY_DEPLOY:-false}" != "true" ]] && { ! git diff --quiet || ! git diff --cached --quiet || [[ -n "$(git ls-files --others --exclude-standard)" ]]; }; then
  die "worktree has uncommitted or untracked files; commit them or set ALLOW_DIRTY_DEPLOY=true deliberately"
fi

GIT_SHA="$(git rev-parse --verify HEAD)"
IMAGE_TAG="${IMAGE_TAG:-${GIT_SHA:0:12}}"
IMAGE_REF="${DOCKER_USER}/${IMAGE_NAME}:${IMAGE_TAG}"
LATEST_REF="${DOCKER_USER}/${IMAGE_NAME}:latest"

if [[ "${SKIP_LOCAL_GATES:-false}" != "true" ]]; then
  printf '%s\n' "[deploy-web] Running local quality gates..."
  npm run typecheck
  npm run lint
  npm run test -- --maxWorkers="${TEST_MAX_WORKERS:-2}"
  npm run build
else
  printf '%s\n' "[deploy-web] WARNING: local gates skipped; this run relies on recorded CI evidence for ${GIT_SHA}."
fi

printf '%s\n' "[deploy-web] Building Docker image: ${IMAGE_REF} (${DEPLOY_PROFILE}, ${DOCKERFILE})"
docker build -f "${DOCKERFILE}" --build-arg APP_BASE_PATH="${APP_BASE_PATH}" \
  --build-arg IMAGE_REVISION="${GIT_SHA}" -t "${IMAGE_REF}" -t "${LATEST_REF}" .

printf '%s\n' "[deploy-web] Pushing Docker image to registry..."
docker push "${IMAGE_REF}"
docker push "${LATEST_REF}"

printf '%s\n' "[deploy-web] Starting candidate deployment on ${VM_HOST} (the swap has a service gap)..."
REMOTE_ENV_DIR="/etc/${CONTAINER_NAME}"

ssh -i "${VM_KEY_PATH}" -o StrictHostKeyChecking=accept-new "${VM_USER}@${VM_HOST}" "bash -s" <<REMOTE_EOF
set -eu

wait_healthy() {
  for attempt in 1 2 3 4 5 6 7 8 9 10; do
    if curl --fail --silent --max-time 5 "http://127.0.0.1:\$1${HEALTH_PATH}" >/dev/null; then return 0; fi
    sleep 2
  done
  return 1
}

docker pull "${IMAGE_REF}"
NEW_IMAGE_ID=\$(docker image inspect -f '{{.Id}}' "${IMAGE_REF}")

docker rm -f "${CONTAINER_NAME}-candidate" 2>/dev/null || true

echo "[remote] Starting candidate container on loopback port ${CANDIDATE_PORT}..."
docker run -d --name "${CONTAINER_NAME}-candidate" \
  -p "127.0.0.1:${CANDIDATE_PORT}:${CONTAINER_PORT}" \
  --env-file "${REMOTE_ENV_DIR}/env" \
  "\${NEW_IMAGE_ID}"

if ! wait_healthy "${CANDIDATE_PORT}"; then
  echo "[remote] Candidate health check FAILED. The live container is unchanged."
  docker logs --tail 50 "${CONTAINER_NAME}-candidate" || true
  docker rm -f "${CONTAINER_NAME}-candidate"
  exit 1
fi
echo "[remote] Candidate healthy."

# Record the previous image by immutable image ID, not by a movable tag.
PREV_IMAGE_ID=\$(docker inspect -f '{{.Image}}' "${CONTAINER_NAME}" 2>/dev/null || echo "none")
PREV_IMAGE_REF=\$(docker inspect -f '{{.Config.Image}}' "${CONTAINER_NAME}" 2>/dev/null || echo "none")
echo "\${PREV_IMAGE_ID}" > "${REMOTE_ENV_DIR}/previous_image"
echo "\${PREV_IMAGE_REF}" > "${REMOTE_ENV_DIR}/previous_image_ref"
if [ "\${PREV_IMAGE_ID}" = "none" ]; then
  echo "[remote] First deployment: no previous image exists. Recovery is manual (see the runbook)."
fi

GAP_START=\$(date -u +%Y-%m-%dT%H:%M:%SZ)
echo "[remote] Replacing the live container on port ${HOST_PORT} (service gap starts \${GAP_START})..."
docker rm -f "${CONTAINER_NAME}" 2>/dev/null || true
docker rm -f "${CONTAINER_NAME}-candidate" 2>/dev/null || true

docker run -d --name "${CONTAINER_NAME}" \
  --restart unless-stopped \
  -p "${HOST_PORT}:${CONTAINER_PORT}" \
  --env-file "${REMOTE_ENV_DIR}/env" \
  "\${NEW_IMAGE_ID}"

if ! wait_healthy "${HOST_PORT}"; then
  echo "[remote] Live container is NOT healthy after the swap."
  echo "[remote] Restore: docker rm -f ${CONTAINER_NAME} && docker run -d --name ${CONTAINER_NAME} --restart unless-stopped -p ${HOST_PORT}:${CONTAINER_PORT} --env-file ${REMOTE_ENV_DIR}/env \${PREV_IMAGE_ID}"
  exit 1
fi
GAP_END=\$(date -u +%Y-%m-%dT%H:%M:%SZ)
echo "\${NEW_IMAGE_ID}" > "${REMOTE_ENV_DIR}/current_image"
echo "[remote] Deployment SUCCESS. Service gap: \${GAP_START} to \${GAP_END}. Previous image: \${PREV_IMAGE_ID}"
REMOTE_EOF

printf '%s\n' "[deploy-web] Release complete: ${IMAGE_REF} is active on ${VM_HOST}:${HOST_PORT}. Check the externally served route next."
