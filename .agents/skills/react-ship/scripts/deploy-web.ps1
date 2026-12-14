<#
.SYNOPSIS
  Web release script for React (Vite) and Next.js images on a VM over SSH.
  Runs local gates, builds and pushes an image, checks a candidate container
  on a loopback port, then replaces the live container.
.DESCRIPTION
  Reads configuration from .deploy.env in the project root.
  Runs local gates: typecheck, lint, test, build. Refuses uncommitted or untracked
  files unless explicitly permitted.

  Downtime: the live container is removed before the new one starts, so the swap
  has a service gap. This script records the gap; it does not measure or promise
  zero downtime. That claim needs a routing layer and its own measurement.

  DEPLOY_PROFILE selects the container port: vite-static and nextjs-static listen
  on 8080 (nginx); nextjs-node listens on 3000 (node server.js).
#>
[CmdletBinding()]
param(
    [string]$DeployEnvFile = ".deploy.env",
    [switch]$SkipLocalGates,
    [switch]$AllowDirtyDeploy
)

$ErrorActionPreference = "Stop"

function Write-Step {
    param([string]$Message)
    Write-Host "[deploy-web] $Message" -ForegroundColor Cyan
}

function Write-Fail {
    param([string]$Message)
    Write-Host "[deploy-web] ERROR: $Message" -ForegroundColor Red
    exit 1
}

function Assert-Command {
    param([string]$CommandName)
    if (-not (Get-Command $CommandName -ErrorAction SilentlyContinue)) {
        Write-Fail "Required command not found: $CommandName"
    }
}

# 1. Validate dependencies
@("docker", "git", "npm", "ssh", "curl") | ForEach-Object { Assert-Command $_ }

# 2. Load environment configuration
if (-not (Test-Path $DeployEnvFile)) {
    Write-Fail "Configuration file '$DeployEnvFile' not found. Copy .deploy.env.example to .deploy.env"
}

Get-Content $DeployEnvFile | Where-Object { $_ -match '^\s*([^#=]+)\s*=\s*(.*)\s*$' } | ForEach-Object {
    $key = $matches[1].Trim()
    $val = $matches[2].Trim()
    # Strip quotes if present
    if ($val -match '^["''](.*)["'']$') { $val = $matches[1] }
    [Environment]::SetEnvironmentVariable($key, $val, "Process")
}

$requiredKeys = @("DOCKER_USER", "IMAGE_NAME", "VM_USER", "VM_HOST", "VM_KEY_PATH", "CONTAINER_NAME", "HOST_PORT", "CANDIDATE_PORT", "APP_BASE_PATH")
foreach ($k in $requiredKeys) {
    if (-not [Environment]::GetEnvironmentVariable($k, "Process")) {
        Write-Fail "Missing required configuration variable '$k' in $DeployEnvFile"
    }
}

$DockerUser    = [Environment]::GetEnvironmentVariable("DOCKER_USER", "Process")
$ImageName     = [Environment]::GetEnvironmentVariable("IMAGE_NAME", "Process")
$VmUser        = [Environment]::GetEnvironmentVariable("VM_USER", "Process")
$VmHost        = [Environment]::GetEnvironmentVariable("VM_HOST", "Process")
$VmKeyPath     = [Environment]::GetEnvironmentVariable("VM_KEY_PATH", "Process")
$ContainerName = [Environment]::GetEnvironmentVariable("CONTAINER_NAME", "Process")
$HostPort      = [Environment]::GetEnvironmentVariable("HOST_PORT", "Process")
$CandidatePort = [Environment]::GetEnvironmentVariable("CANDIDATE_PORT", "Process")
$AppBasePath   = [Environment]::GetEnvironmentVariable("APP_BASE_PATH", "Process")
$AllowDirty    = [Environment]::GetEnvironmentVariable("ALLOW_DIRTY_DEPLOY", "Process") -eq "true" -or $AllowDirtyDeploy
$TestWorkers   = [Environment]::GetEnvironmentVariable("TEST_MAX_WORKERS", "Process")
if (-not $TestWorkers) { $TestWorkers = "2" }
$DeployProfile = [Environment]::GetEnvironmentVariable("DEPLOY_PROFILE", "Process")
if (-not $DeployProfile) { $DeployProfile = "vite-static" }
$Dockerfile    = [Environment]::GetEnvironmentVariable("DOCKERFILE", "Process")
if (-not $Dockerfile) { $Dockerfile = "Dockerfile" }

switch ($DeployProfile) {
    "vite-static"   { $ContainerPort = "8080" }
    "nextjs-static" { $ContainerPort = "8080" }
    "nextjs-node"   { $ContainerPort = "3000" }
    default         { Write-Fail "DEPLOY_PROFILE must be vite-static, nextjs-static, or nextjs-node" }
}
$HealthPath = "/healthz"
if (-not (Test-Path $Dockerfile)) { Write-Fail "DOCKERFILE not found: $Dockerfile" }

# 3. Worktree check: the image copies the build context, so untracked files would ship too.
$diff = git status --porcelain --untracked-files=all
if ($diff -and -not $AllowDirty) {
    Write-Fail "Worktree has uncommitted or untracked files. Commit them before deploying (or pass -AllowDirtyDeploy)."
}

$gitFullSha = (git rev-parse HEAD).Trim()
$gitSha = $gitFullSha.Substring(0, 12)
$ImageTag = if ($env:IMAGE_TAG) { $env:IMAGE_TAG } else { $gitSha }
$ImageRef = "${DockerUser}/${ImageName}:${ImageTag}"
$LatestRef = "${DockerUser}/${ImageName}:latest"

# 4. Local verification gates
if (-not $SkipLocalGates) {
    Write-Step "Running local quality gates (typecheck, lint, test, build)..."
    npm run typecheck
    if ($LASTEXITCODE -ne 0) { Write-Fail "Typecheck failed." }

    npm run lint
    if ($LASTEXITCODE -ne 0) { Write-Fail "Lint failed." }

    npm run test -- --maxWorkers=$TestWorkers
    if ($LASTEXITCODE -ne 0) { Write-Fail "Unit tests failed." }

    npm run build
    if ($LASTEXITCODE -ne 0) { Write-Fail "Local build failed." }
} else {
    Write-Step "WARNING: local gates skipped; this run relies on recorded CI evidence for $gitFullSha."
}

# 5. Build and tag Docker images
Write-Step "Building Docker image: $ImageRef ($DeployProfile, $Dockerfile)"
docker build -f "$Dockerfile" --build-arg APP_BASE_PATH="$AppBasePath" --build-arg IMAGE_REVISION="$gitFullSha" -t "$ImageRef" -t "$LatestRef" .
if ($LASTEXITCODE -ne 0) { Write-Fail "Docker build failed." }

Write-Step "Pushing Docker images to registry..."
docker push "$ImageRef"
if ($LASTEXITCODE -ne 0) { Write-Fail "Docker push failed for $ImageRef." }
docker push "$LatestRef"
if ($LASTEXITCODE -ne 0) { Write-Fail "Docker push failed for $LatestRef." }

# 6. Remote deployment with candidate verification
Write-Step "Starting candidate deployment on $VmHost (the swap has a service gap)..."

$remoteEnvDir = "/etc/$ContainerName"
$remoteScript = @"
set -eu

wait_healthy() {
  for attempt in 1 2 3 4 5 6 7 8 9 10; do
    if curl --fail --silent --max-time 5 "http://127.0.0.1:`$1$HealthPath" >/dev/null; then return 0; fi
    sleep 2
  done
  return 1
}

docker pull "$ImageRef"
NEW_IMAGE_ID=`$(docker image inspect -f '{{.Id}}' "$ImageRef")

docker rm -f "${ContainerName}-candidate" 2>/dev/null || true

echo "[remote] Starting candidate container on loopback port $CandidatePort..."
docker run -d --name "${ContainerName}-candidate" \
  -p "127.0.0.1:${CandidatePort}:${ContainerPort}" \
  --env-file "${remoteEnvDir}/env" \
  "`$NEW_IMAGE_ID"

if ! wait_healthy "$CandidatePort"; then
  echo "[remote] Candidate health check FAILED. The live container is unchanged."
  docker logs --tail 50 "${ContainerName}-candidate" || true
  docker rm -f "${ContainerName}-candidate"
  exit 1
fi
echo "[remote] Candidate healthy."

# Record the previous image by immutable image ID, not by a movable tag.
PREV_IMAGE_ID=`$(docker inspect -f '{{.Image}}' "${ContainerName}" 2>/dev/null || echo "none")
PREV_IMAGE_REF=`$(docker inspect -f '{{.Config.Image}}' "${ContainerName}" 2>/dev/null || echo "none")
echo "`$PREV_IMAGE_ID" > "${remoteEnvDir}/previous_image"
echo "`$PREV_IMAGE_REF" > "${remoteEnvDir}/previous_image_ref"
if [ "`$PREV_IMAGE_ID" = "none" ]; then
  echo "[remote] First deployment: no previous image exists. Recovery is manual (see the runbook)."
fi

GAP_START=`$(date -u +%Y-%m-%dT%H:%M:%SZ)
echo "[remote] Replacing the live container on port $HostPort (service gap starts `$GAP_START)..."
docker rm -f "${ContainerName}" 2>/dev/null || true
docker rm -f "${ContainerName}-candidate" 2>/dev/null || true

docker run -d --name "${ContainerName}" \
  --restart unless-stopped \
  -p "${HostPort}:${ContainerPort}" \
  --env-file "${remoteEnvDir}/env" \
  "`$NEW_IMAGE_ID"

if ! wait_healthy "$HostPort"; then
  echo "[remote] Live container is NOT healthy after the swap."
  echo "[remote] Restore: docker rm -f $ContainerName && docker run -d --name $ContainerName --restart unless-stopped -p ${HostPort}:${ContainerPort} --env-file ${remoteEnvDir}/env `$PREV_IMAGE_ID"
  exit 1
fi
GAP_END=`$(date -u +%Y-%m-%dT%H:%M:%SZ)
echo "`$NEW_IMAGE_ID" > "${remoteEnvDir}/current_image"
echo "[remote] Deployment SUCCESS. Service gap: `$GAP_START to `$GAP_END. Previous image: `$PREV_IMAGE_ID"
"@

# Windows here-strings use CRLF; the remote bash must receive LF only. Base64 transport
# avoids Windows PowerShell 5.1 mangling embedded quotes in native-command arguments.
$remoteScript = $remoteScript -replace "`r`n", "`n"
$encoded = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($remoteScript))
ssh -i "$VmKeyPath" -o StrictHostKeyChecking=accept-new "${VmUser}@${VmHost}" "printf '%s' $encoded | base64 -d | bash -s"
if ($LASTEXITCODE -ne 0) {
    Write-Fail "Remote deployment script failed."
}

Write-Step "Release complete: $ImageRef running on ${VmHost}:${HostPort}. Check the externally served route next."
