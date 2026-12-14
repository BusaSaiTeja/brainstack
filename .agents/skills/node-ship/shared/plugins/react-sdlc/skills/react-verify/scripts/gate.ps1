#requires -Version 5.1
<#
.SYNOPSIS
    react-verify's gate for Windows PowerShell and pwsh. Delegates to gate.mjs.

.DESCRIPTION
    gate.mjs is the single implementation; gate.ps1 and gate.sh only forward arguments,
    so all three report the same results and exit codes:
      0  GATE-PASS        every required check is PASS or justified NOT APPLICABLE
      1  GATE-FAIL        a required check ran and failed
      2  GATE-INCOMPLETE  a required check is NOT RUN (missing tool, script, dependency, or Git answer)

    A required check that did not run never produces GATE-PASS. If Node itself is
    missing, this wrapper prints the NOT RUN table and exits 2.

    Vite profile checks: change-manifest, typecheck (whole project), lint (changed files,
    including untracked files). Next.js profile checks: mode-scripts, typecheck, lint,
    test, build; hydration and direct-routes are listed NOT RUN (release scope).

.PARAMETER DiffPaths
    Explicit files to lint. Changed files from the change manifest are always added,
    so an explicit list cannot drop a new or untracked file.

.PARAMETER BaseRef
    Git revision for the change manifest. Default: HEAD (uncommitted and untracked changes).

.PARAMETER Framework
    vite or nextjs. Default: .bootstrap/files.json, then package.json detection.

.PARAMETER HostingMode
    Next.js only: static-export or node-server. Default: .bootstrap/files.json.

.PARAMETER ManifestOut
    Optional path for the change-manifest JSON evidence file.

.EXAMPLE
    ./gate.ps1
    ./gate.ps1 -DiffPaths src/features/products/api/products.queries.ts
#>
param(
    [string[]]$DiffPaths,
    [string]$BaseRef = 'HEAD',
    [ValidateSet('', 'vite', 'nextjs')]
    [string]$Framework = '',
    [ValidateSet('', 'static-export', 'node-server')]
    [string]$HostingMode = '',
    [string]$ManifestOut = ''
)

$ErrorActionPreference = 'Stop'

$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
    Write-Host '## Gate results'
    Write-Host '| Check | Command | Exit code | Result |'
    Write-Host '|---|---|---|---|'
    Write-Host '| typecheck | npx tsc --noEmit | n/a | NOT RUN |'
    Write-Host '| lint | npx eslint <changed files> | n/a | NOT RUN |'
    Write-Host ''
    Write-Host '- typecheck (required): node is not on PATH'
    Write-Host '- lint (required): node is not on PATH'
    Write-Host ''
    Write-Host 'GATE-INCOMPLETE: typecheck, lint'
    exit 2
}

$gateArgs = @((Join-Path $PSScriptRoot 'gate.mjs'), '--base', $BaseRef)
foreach ($path in $DiffPaths) {
    if ($path) { $gateArgs += @('--diff-path', $path) }
}
if ($Framework) { $gateArgs += @('--profile', $Framework) }
if ($HostingMode) { $gateArgs += @('--hosting-mode', $HostingMode) }
if ($ManifestOut) { $gateArgs += @('--manifest-out', $ManifestOut) }

& $node.Source @gateArgs
$code = $LASTEXITCODE
if ($null -eq $code) {
    Write-Host 'GATE-INCOMPLETE: gate.mjs did not report an exit code'
    exit 2
}
exit $code
