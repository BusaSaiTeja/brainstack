#requires -Version 5.1
<#
.SYNOPSIS
  Convert a legacy flat traceability registry to schemaVersion 1.

.DESCRIPTION
  Reads the legacy format (app, artifacts, units; usually docs/traceability.json)
  and writes the backend-neutral schemaVersion 1 registry (usually
  docs/13-traceability/traceability.json). Mapping:

    app.code                       -> project
    app.appId/objectPrefix/groupPrefix -> extensions.backend-oracle-ords
    artifacts.prd                  -> documents.applicationDesign (legacy "PRD" was the MD.050)
    artifacts.schema               -> documents.databaseDesign
    artifacts.api                  -> documents.apiReference
    artifacts.collection           -> documents.apiCollection
    XXINT_/XXCUST_ exemption       -> sharedEntityPrefixes
    units[].id                     -> capabilities[].id and pageId (join key unchanged)
    units[].screen                 -> name
    units[].prdPage                -> designLocator "Page <n>"
    status TO BE BUILT/BUILT/WITHDRAWN -> planned/implemented/withdrawn
    access personas/groups/accessType/isAdmin/derived -> access roles/permissions/mode/admin/derived
    tables / endpoints             -> dataEntities / apiOperations
    collectionRequests, notes      -> unchanged
    sourceFiles                    -> sourceFiles when BUILT, else plannedSourceFiles

  The legacy format has no requirements, so requirements start empty. The
  script prints that GAP. It never overwrites an existing output file and
  never deletes the legacy file; a human retires it in a reviewed change.

  This file is ASCII-only for Windows PowerShell 5.1.

  Exit codes: 0 written, 2 could not run.

.EXAMPLE
  ./migrate-traceability.ps1
  ./migrate-traceability.ps1 -Legacy docs/traceability.json -Out docs/13-traceability/traceability.json
#>
[CmdletBinding()]
param(
    [string]$Legacy,
    [string]$Out,
    [string]$RepoRoot = (Get-Location).Path
)

$ErrorActionPreference = 'Stop'

function Stop-NotRun {
    param([string]$Reason)
    Write-Host 'MIGRATION: NOT RUN' -ForegroundColor Yellow
    Write-Host "  $Reason"
    exit 2
}

if (-not $Legacy) { $Legacy = Join-Path $RepoRoot 'docs/traceability.json' }
if (-not $Out)    { $Out    = Join-Path $RepoRoot 'docs/13-traceability/traceability.json' }

if (-not (Test-Path -LiteralPath $Legacy)) { Stop-NotRun "Legacy registry not found: $Legacy" }
if (Test-Path -LiteralPath $Out) { Stop-NotRun "Output already exists: $Out. Merge by hand; this script never overwrites." }

try { $reg = Get-Content -LiteralPath $Legacy -Raw -Encoding UTF8 | ConvertFrom-Json }
catch { Stop-NotRun "Legacy registry is not parseable JSON: $($_.Exception.Message)" }

if ($null -ne $reg.PSObject.Properties['schemaVersion']) { Stop-NotRun 'Input already has schemaVersion; nothing to migrate.' }
if (-not $reg.units -or @($reg.units).Count -eq 0) { Stop-NotRun 'Legacy registry has no units.' }

function Get-List {
    param($Value)
    if ($null -eq $Value) { return ,@() }
    return ,@($Value)
}

$statusMap = @{ 'TO BE BUILT' = 'planned'; 'BUILT' = 'implemented'; 'WITHDRAWN' = 'withdrawn' }
$modeMap   = @{ 'V' = 'view'; 'M' = 'modify' }

$capabilities = New-Object System.Collections.ArrayList
foreach ($u in @($reg.units)) {
    if (-not $statusMap.ContainsKey("$($u.status)")) { Stop-NotRun "Unit $($u.id) has unknown status '$($u.status)'." }
    $status = $statusMap["$($u.status)"]

    $access = [ordered]@{
        roles       = (Get-List $u.access.personas)
        permissions = (Get-List $u.access.groups)
    }
    if ($modeMap.ContainsKey("$($u.access.accessType)")) { $access.mode = $modeMap["$($u.access.accessType)"] }
    if ($null -ne $u.access.isAdmin) { $access.admin = [bool]$u.access.isAdmin }
    if ($null -ne $u.access.derived) { $access.derived = (Get-List ($u.access.derived | ForEach-Object { "$_".ToLowerInvariant() })) }

    $cap = [ordered]@{
        id                 = $u.id
        name               = $u.screen
        pageId             = $u.id
        designLocator      = "Page $($u.prdPage)"
        status             = $status
        access             = $access
        requirementIds     = @()
        dataEntities       = (Get-List $u.tables)
        apiOperations      = (Get-List $u.endpoints)
        collectionRequests = (Get-List $u.collectionRequests)
    }
    if ($status -eq 'implemented') { $cap.sourceFiles = (Get-List $u.sourceFiles) }
    else                           { $cap.plannedSourceFiles = (Get-List $u.sourceFiles) }
    $cap.verificationEvidence = @()
    if ($u.notes) { $cap.notes = "$($u.notes)" }
    [void]$capabilities.Add($cap)
}

$documents = [ordered]@{}
$artifactMap = [ordered]@{ prd = 'applicationDesign'; schema = 'databaseDesign'; api = 'apiReference'; collection = 'apiCollection' }
foreach ($k in $artifactMap.Keys) {
    $v = $reg.artifacts.$k
    if ($v) { $documents[$artifactMap[$k]] = "$v" }
}

$oracle = [ordered]@{}
foreach ($k in @('appId', 'objectPrefix', 'groupPrefix')) {
    if ($null -ne $reg.app.PSObject.Properties[$k]) { $oracle[$k] = $reg.app.$k }
}

$result = [ordered]@{
    schemaVersion        = 1
    project              = "$($reg.app.code)"
    status               = 'active'
    documents            = $documents
    sharedEntityPrefixes = @('XXINT_', 'XXCUST_')
    requirements         = @()
    capabilities         = $capabilities.ToArray()
    extensions           = [ordered]@{ 'backend-oracle-ords' = $oracle }
}

$json = ConvertTo-Json -InputObject $result -Depth 12
$dir = Split-Path -Parent $Out
if ($dir -and -not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
# UTF-8 without BOM, so strict JSON readers accept the first byte.
[System.IO.File]::WriteAllText($Out, $json + "`n", (New-Object System.Text.UTF8Encoding $false))

Write-Host "MIGRATION: WRITTEN $Out ($($capabilities.Count) capability(ies) from $Legacy)"
Write-Host 'GAP: requirements are empty after migration - owner: product-owner - acceptance: requirement IDs recorded and linked to capabilities'
Write-Host "Next: run check-coherence.ps1 -Registry $Out, then retire $Legacy in a reviewed change. Two registries make the checker report NOT RUN."
exit 0
