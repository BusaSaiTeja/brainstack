#requires -Version 5.1
<#
.SYNOPSIS
    node-verify's gate for Windows PowerShell and pwsh. Delegates to gate.mjs.
#>
param(
    [string[]]$DiffPaths,
    [string]$BaseRef = 'HEAD',
    [string]$ProjectDir = '.',
    [string]$ManifestOut = ''
)

$ErrorActionPreference = 'Stop'

$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
    Write-Host '## Gate results'
    Write-Host '| Check | Command | Exit code | Result |'
    Write-Host '|---|---|---|---|'
    Write-Host '| syntax | node --check <changed js files> | n/a | NOT RUN |'
    Write-Host '| test | npm run check | n/a | NOT RUN |'
    Write-Host ''
    Write-Host '- syntax (required): node is not on PATH'
    Write-Host '- test (required): node is not on PATH'
    Write-Host ''
    Write-Host 'GATE-INCOMPLETE: syntax, test'
    exit 2
}

$gateArgs = @((Join-Path $PSScriptRoot 'gate.mjs'), '--project', $ProjectDir, '--base', $BaseRef)
foreach ($path in $DiffPaths) {
    if ($path) { $gateArgs += @('--diff-path', $path) }
}
if ($ManifestOut) { $gateArgs += @('--manifest-out', $ManifestOut) }

& $node.Source @gateArgs
$code = $LASTEXITCODE
if ($null -eq $code) {
    Write-Host 'GATE-INCOMPLETE: gate.mjs did not report an exit code'
    exit 2
}
exit $code
