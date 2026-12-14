<#
.SYNOPSIS
  Verify that a design-document set agrees with its traceability registry.

.DESCRIPTION
  Reads one traceability registry in either supported format:

    schemaVersion 1 (backend-neutral, canonical path
      docs/13-traceability/traceability.json, schema
      templates/traceability.schema.json): requirements and capabilities.
    legacy flat (docs/traceability.json, schema
      templates/traceability-legacy.schema.json): app, artifacts, units.

  Without -Registry the script looks at the canonical path, then the legacy
  path. Finding both is NOT RUN: two registries are two sources of truth.

  schemaVersion 1 finding codes:
    ID-INVALID, ID-DUPLICATE   identifier rules
    LINK-UNKNOWN               requirement/capability reference does not resolve
    OPERATION-INVALID          apiOperations entry is not 'METHOD /path' or an operationId
    SOURCE-MISSING             sourceFiles path missing, or implemented with none
    EVIDENCE-MISSING           evidence path missing or escapes the repository
    PRD-MISSING                requirement id absent from documents.prd
    DESIGN-MISSING             capability pageId absent from documents.applicationDesign
    SCHEMA-MISSING             data entity absent from documents.databaseDesign
    API-MISSING                operation absent from documents.apiDesign / apiReference
    COLLECTION-MISSING         request absent from documents.apiCollection
    ORPHAN-TABLE               (backend-oracle-ords extension) unclaimed prefixed table
    ORPHAN-REQUEST             collection request no capability claims

  Legacy: reads docs/traceability.json and checks, for every unit, that the
  PRD, the schema document, the API reference and the Postman collection all
  actually contain what the registry claims they contain -- then checks the
  reverse, so a table or request nobody claims surfaces too.

  Seven legacy finding codes:
    PRD-MISSING         unit id absent from the PRD
    SCHEMA-MISSING      declared table absent from the schema document
    API-MISSING         declared endpoint absent from api.md
    COLLECTION-MISSING  declared request absent from the collection
    SOURCE-MISSING      a BUILT unit names a source path that does not exist
    ORPHAN-TABLE        schema document defines a prefixed table no unit claims
    ORPHAN-REQUEST      collection holds a request no unit claims

  Exit 0 clean, 1 drift found, 2 could not run. Exit 2 is NOT exit 0: a checker
  that could not read its registry has reported nothing, and reporting nothing
  as clean defeats every other check here.

  WHAT THIS CANNOT DO: it matches names, so it finds absence, not disagreement.
  A Field Properties row saying Varchar2(100) against a VARCHAR2(240) column
  passes -- both documents mention the field. Do not read a green run as "the
  documents agree".

.PARAMETER Registry
  Path to traceability.json. Default: docs/13-traceability/traceability.json,
  else docs/traceability.json, under -RepoRoot.

.PARAMETER RepoRoot
  Root the registry's relative paths resolve against. Default: current location.

.PARAMETER Markdown
  Also regenerate the human-readable traceability.md beside the registry.

.EXAMPLE
  ./check-coherence.ps1
  ./check-coherence.ps1 -Registry docs/traceability.json -Markdown
#>
[CmdletBinding()]
param(
    [string]$Registry,
    [string]$RepoRoot = (Get-Location).Path,
    [switch]$Markdown
)

$ErrorActionPreference = 'Continue'

# This file is deliberately ASCII-only: Windows PowerShell 5.1 reads a BOM-less
# .ps1 as ANSI, so a literal em-dash in source becomes mojibake and breaks the
# parse. Verified the hard way (2026-08-10). The generated markdown IS UTF-8, so
# the two characters it needs are built from code points instead of typed.
$EM  = [char]0x2014   # em dash
$MID = [char]0x00B7   # middot

$findings = [System.Collections.Generic.List[object]]::new()
function Add-Finding {
    param($Code, $Unit, $Detail)
    $findings.Add([pscustomobject]@{ Code = $Code; Unit = $Unit; Detail = $Detail })
}

function Fail-NotRun {
    param([string]$Reason)
    Write-Host ''
    Write-Host 'COHERENCE: NOT RUN' -ForegroundColor Yellow
    Write-Host "  $Reason"
    Write-Host '  NOT RUN is not a pass. Fix the cause and re-run.'
    exit 2
}

# --- resolve the registry -----------------------------------------------------
# Canonical schemaVersion 1 path first, then the legacy flat path. Both present
# means two sources of truth, which is exactly the drift this skill prevents.
if (-not $Registry) {
    $canonicalPath = Join-Path $RepoRoot 'docs/13-traceability/traceability.json'
    $legacyPath    = Join-Path $RepoRoot 'docs/traceability.json'
    $hasCanonical  = Test-Path -LiteralPath $canonicalPath
    $hasLegacy     = Test-Path -LiteralPath $legacyPath
    if ($hasCanonical -and $hasLegacy) {
        Fail-NotRun "Two registries found: docs/13-traceability/traceability.json and docs/traceability.json. Pass -Registry, or finish the migration and retire the legacy file."
    } elseif ($hasCanonical) {
        $Registry = $canonicalPath
    } elseif ($hasLegacy) {
        $Registry = $legacyPath
    } else {
        Fail-NotRun "No registry at docs/13-traceability/traceability.json or docs/traceability.json under $RepoRoot."
    }
}

# --- schemaVersion 1 (backend-neutral) ----------------------------------------
function Get-Prop {
    param($Obj, [string]$Name)
    if ($null -eq $Obj) { return $null }
    $p = $Obj.PSObject.Properties[$Name]
    if ($null -eq $p) { return $null }
    return $p.Value
}

# Output unrolls; wrap a call in @() wherever .Count matters. On 5.1 a single
# unrolled [pscustomobject] has no .Count, which would break the summary line.
function Get-List {
    param($Obj, [string]$Name)
    $v = Get-Prop $Obj $Name
    if ($null -eq $v) { return @() }
    return @($v)
}

# Repository-relative, inside the repository, and an existing file.
function Test-LocalFile {
    param([string]$Relative)
    if ([string]::IsNullOrWhiteSpace($Relative)) { return $false }
    if ($Relative -match '^[A-Za-z]:' -or $Relative -match '^[\\/]') { return $false }
    if ($Relative -match '(^|[\\/])\.\.([\\/]|$)') { return $false }
    return (Test-Path -LiteralPath (Join-Path $RepoRoot $Relative) -PathType Leaf)
}

function Get-EvidencePath {
    param($Item)
    if ($Item -is [string]) { return $Item }
    return (Get-Prop $Item 'path')
}

function Invoke-NeutralCheck {
    param($Reg)
    $idPattern = '^[A-Za-z][A-Za-z0-9_.:-]*$'
    $opPattern = '^(?:(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS) /\S*|[A-Za-z][A-Za-z0-9_.-]*)$'
    $requirements = @(Get-List $Reg 'requirements')
    $capabilities = @(Get-List $Reg 'capabilities')
    if ($requirements.Count -eq 0 -and $capabilities.Count -eq 0) {
        Fail-NotRun "Registry declares no requirements and no capabilities: $Registry"
    }

    # Declared documents must exist; a missing one means its checks cannot run.
    $documents = Get-Prop $Reg 'documents'
    $docText = @{}
    $docLines = @{}
    if ($null -ne $documents) {
        foreach ($p in $documents.PSObject.Properties) {
            if (-not (Test-LocalFile $p.Value)) {
                Fail-NotRun "documents.$($p.Name) does not resolve to a file in the repository: $($p.Value)"
            }
            $full = Join-Path $RepoRoot $p.Value
            $docText[$p.Name]  = Get-Content -LiteralPath $full -Raw -Encoding UTF8
            $docLines[$p.Name] = Get-Content -LiteralPath $full -Encoding UTF8
        }
    }
    $sharedPrefixes = Get-List $Reg 'sharedEntityPrefixes'
    $oracle = Get-Prop (Get-Prop $Reg 'extensions') 'backend-oracle-ords'
    $objectPrefix = Get-Prop $oracle 'objectPrefix'

    $collectionNames = [System.Collections.Generic.List[string]]::new()
    if ($docText.ContainsKey('apiCollection')) {
        try { $coll = $docText['apiCollection'] | ConvertFrom-Json }
        catch { Fail-NotRun "documents.apiCollection is not parseable JSON -- $($_.Exception.Message)" }
        $script:neutralCollection = $collectionNames
        function Add-CollectionItems {
            param($Items, [string]$Prefix)
            foreach ($it in $Items) {
                if ($null -ne (Get-Prop $it 'item')) {
                    $childPrefix = $it.name
                    if ($Prefix) { $childPrefix = "$Prefix / $($it.name)" }
                    Add-CollectionItems -Items $it.item -Prefix $childPrefix
                } elseif ($null -ne (Get-Prop $it 'request')) {
                    if ($Prefix) { $script:neutralCollection.Add("$Prefix / $($it.name)") }
                    else         { $script:neutralCollection.Add($it.name) }
                }
            }
        }
        Add-CollectionItems -Items (Get-List $coll 'item') -Prefix ''
    }

    # Identifiers.
    $reqIds = New-Object 'System.Collections.Generic.HashSet[string]'
    foreach ($r in $requirements) {
        $id = Get-Prop $r 'id'
        if (-not ($id -is [string]) -or $id -notmatch $idPattern) { Add-Finding 'ID-INVALID' "$id" 'requirement id is missing or invalid'; continue }
        if (-not $reqIds.Add($id)) { Add-Finding 'ID-DUPLICATE' $id 'requirement id is declared twice' }
    }
    $capIds = New-Object 'System.Collections.Generic.HashSet[string]'
    foreach ($c in $capabilities) {
        $id = Get-Prop $c 'id'
        if (-not ($id -is [string]) -or $id -notmatch $idPattern) { Add-Finding 'ID-INVALID' "$id" 'capability id is missing or invalid'; continue }
        if (-not $capIds.Add($id)) { Add-Finding 'ID-DUPLICATE' $id 'capability id is declared twice' }
    }

    # Requirements: links, PRD presence, evidence.
    foreach ($r in $requirements) {
        $id = Get-Prop $r 'id'
        foreach ($cid in (Get-List $r 'capabilityIds')) {
            if (-not $capIds.Contains("$cid")) { Add-Finding 'LINK-UNKNOWN' $id "unknown capability $cid" }
        }
        if ((Get-Prop $r 'status') -ne 'withdrawn' -and $docText.ContainsKey('prd')) {
            if ($docText['prd'] -notmatch [regex]::Escape("$id")) { Add-Finding 'PRD-MISSING' $id "id not found in $($documents.prd)" }
        }
        foreach ($e in (@(Get-List $r 'verificationEvidence') + @(Get-List $r 'releaseEvidence'))) {
            $path = Get-EvidencePath $e
            if ($null -eq $path -and $null -ne (Get-Prop $e 'release')) { continue }
            if (-not (Test-LocalFile $path)) { Add-Finding 'EVIDENCE-MISSING' $id "evidence path missing or outside the repository: $path" }
        }
    }

    # Capabilities: links, sources, evidence, documents.
    $claimedEntities = New-Object 'System.Collections.Generic.HashSet[string]' ([StringComparer]::OrdinalIgnoreCase)
    $claimedRequests = New-Object 'System.Collections.Generic.HashSet[string]' ([StringComparer]::OrdinalIgnoreCase)
    foreach ($c in $capabilities) {
        $id = Get-Prop $c 'id'
        $status = Get-Prop $c 'status'
        foreach ($t in (Get-List $c 'dataEntities'))       { [void]$claimedEntities.Add("$t") }
        foreach ($q in (Get-List $c 'collectionRequests')) { [void]$claimedRequests.Add("$q") }

        $pageId = Get-Prop $c 'pageId'
        if ($pageId -and $docText.ContainsKey('applicationDesign')) {
            if ($docText['applicationDesign'] -notmatch [regex]::Escape("$pageId")) {
                Add-Finding 'DESIGN-MISSING' $id "pageId $pageId not found in $($documents.applicationDesign)"
            }
        }
        if ($status -eq 'withdrawn') { continue }

        foreach ($rid in (Get-List $c 'requirementIds')) {
            if (-not $reqIds.Contains("$rid")) { Add-Finding 'LINK-UNKNOWN' $id "unknown requirement $rid" }
        }
        $sources = @(Get-List $c 'sourceFiles')
        if ($status -eq 'implemented' -and $sources.Count -eq 0) {
            Add-Finding 'SOURCE-MISSING' $id 'status is implemented but sourceFiles is empty'
        }
        foreach ($f in $sources) {
            if (-not (Test-LocalFile "$f")) { Add-Finding 'SOURCE-MISSING' $id "source file missing or outside the repository: $f" }
        }
        foreach ($e in (Get-List $c 'verificationEvidence')) {
            $path = Get-EvidencePath $e
            if (-not (Test-LocalFile $path)) { Add-Finding 'EVIDENCE-MISSING' $id "evidence path missing or outside the repository: $path" }
        }
        foreach ($t in (Get-List $c 'dataEntities')) {
            if (-not $docText.ContainsKey('databaseDesign')) { break }
            $shared = $false
            foreach ($sp in $sharedPrefixes) { if ("$t".StartsWith("$sp", [StringComparison]::OrdinalIgnoreCase)) { $shared = $true } }
            if ($shared) { continue }
            if ($docText['databaseDesign'] -notmatch [regex]::Escape("$t")) {
                Add-Finding 'SCHEMA-MISSING' $id "data entity $t not found in $($documents.databaseDesign)"
            }
        }
        foreach ($op in (Get-List $c 'apiOperations')) {
            if ("$op" -notmatch $opPattern) { Add-Finding 'OPERATION-INVALID' $id "not 'METHOD /path' or an operationId: $op"; continue }
            foreach ($docName in @('apiDesign', 'apiReference')) {
                if (-not $docLines.ContainsKey($docName)) { continue }
                $hit = $false
                if ("$op" -match '^([A-Z]+) (/\S*)$') {
                    $method = $Matches[1]
                    # The negative lookahead stops '/npt/leave' matching '/npt/leave/requests'.
                    $pathRx = [regex]::Escape($Matches[2]) + '(?![A-Za-z0-9_/{:-])'
                    foreach ($line in $docLines[$docName]) {
                        if ($line -match $pathRx -and $line -match "\b$method\b") { $hit = $true; break }
                    }
                } else {
                    $hit = $docText[$docName] -match ('\b' + [regex]::Escape("$op") + '\b')
                }
                if (-not $hit) { Add-Finding 'API-MISSING' $id "operation '$op' not found in documents.$docName" }
            }
        }
        if ($docText.ContainsKey('apiCollection')) {
            foreach ($q in (Get-List $c 'collectionRequests')) {
                if (-not ($collectionNames -contains "$q")) { Add-Finding 'COLLECTION-MISSING' $id "request '$q' not found in $($documents.apiCollection)" }
            }
        }
    }

    # Reverse checks.
    if ($objectPrefix -and $docText.ContainsKey('databaseDesign')) {
        foreach ($m in [regex]::Matches($docText['databaseDesign'], "\b$([regex]::Escape($objectPrefix))_[A-Z0-9_]+_T\b")) {
            if (-not $claimedEntities.Contains($m.Value)) {
                Add-Finding 'ORPHAN-TABLE' '-' "$($m.Value) is defined in the database design but no capability claims it"
                [void]$claimedEntities.Add($m.Value)
            }
        }
    }
    foreach ($q in $collectionNames) {
        if (-not $claimedRequests.Contains($q)) { Add-Finding 'ORPHAN-REQUEST' '-' "collection request '$q' is claimed by no capability" }
    }

    if ($Markdown) {
        $mdPath = Join-Path (Split-Path -Parent $Registry) 'traceability.md'
        $sb = [System.Text.StringBuilder]::new()
        $title = Get-Prop $Reg 'project'
        if (-not $title) { $title = 'Project' }
        [void]$sb.AppendLine("# $title $EM Traceability")
        [void]$sb.AppendLine()
        [void]$sb.AppendLine("GENERATED FROM $(Split-Path -Leaf $Registry) (schemaVersion 1) BY check-coherence.ps1 $EM DO NOT HAND-EDIT.")
        [void]$sb.AppendLine()
        [void]$sb.AppendLine('| Requirement | Status | Capabilities | Evidence |')
        [void]$sb.AppendLine('|---|---|---|---|')
        foreach ($r in $requirements) {
            $ev = @(@(Get-List $r 'verificationEvidence') | ForEach-Object { Get-EvidencePath $_ })
            [void]$sb.AppendLine("| ``$(Get-Prop $r 'id')`` | $(Get-Prop $r 'status') | $((Get-List $r 'capabilityIds') -join ', ') | $($ev -join '<br>') |")
        }
        [void]$sb.AppendLine()
        [void]$sb.AppendLine('| Capability | Name | Status | Operations | Data entities |')
        [void]$sb.AppendLine('|---|---|---|---|---|')
        foreach ($c in $capabilities) {
            [void]$sb.AppendLine("| ``$(Get-Prop $c 'id')`` | $(Get-Prop $c 'name') | $(Get-Prop $c 'status') | $((Get-List $c 'apiOperations') -join '<br>') | $((Get-List $c 'dataEntities') -join '<br>') |")
        }
        [System.IO.File]::WriteAllText($mdPath, $sb.ToString(), (New-Object System.Text.UTF8Encoding $false))
        Write-Host "Regenerated $mdPath"
    }

    Write-Host ''
    Write-Host "Coherence check $EM schemaVersion 1, $($requirements.Count) requirement(s), $($capabilities.Count) capability(ies)"
    Write-Host ''
    if ($findings.Count -eq 0) {
        Write-Host 'COHERENCE: PASS' -ForegroundColor Green
        Write-Host '  Every declared link resolves; no orphans in the declared documents.'
        Write-Host "  Name-level only $EM this does not assert the documents agree on types, acceptance, or deployment."
        exit 0
    }
    $findings | Sort-Object Code, Unit | Format-Table -AutoSize -Wrap Code, Unit, Detail | Out-String | Write-Host
    Write-Host "COHERENCE: FAIL $EM $($findings.Count) finding(s)" -ForegroundColor Red
    Write-Host '  Propagation is incomplete. Edit the named artifacts; do not annotate.'
    exit 1
}

# --- load registry ------------------------------------------------------------
if (-not (Test-Path -LiteralPath $Registry)) {
    Fail-NotRun "Registry not found: $Registry"
}
try {
    $reg = Get-Content -LiteralPath $Registry -Raw -Encoding UTF8 | ConvertFrom-Json
} catch {
    Fail-NotRun "Registry is not parseable JSON: $Registry -- $($_.Exception.Message)"
}

# --- choose the format --------------------------------------------------------
$hasUnits   = $null -ne $reg.PSObject.Properties['units']
$hasVersion = $null -ne $reg.PSObject.Properties['schemaVersion']
$hasNeutral = ($null -ne $reg.PSObject.Properties['capabilities']) -or ($null -ne $reg.PSObject.Properties['requirements'])
if (($hasVersion -or $hasNeutral) -and $hasUnits) {
    Fail-NotRun "Registry mixes schemaVersion 1 fields with legacy units: $Registry. Finish the migration."
}
if ($hasVersion -or $hasNeutral) {
    if (-not $hasVersion) {
        Write-Host 'NOTE: schemaVersion is missing; reading as schemaVersion 1. Add "schemaVersion": 1 to match the schema.'
    } elseif ($reg.schemaVersion -ne 1) {
        Fail-NotRun "Unsupported schemaVersion $($reg.schemaVersion): $Registry"
    }
    Invoke-NeutralCheck -Reg $reg
}

# --- legacy flat format (unchanged behavior) ----------------------------------
if (-not $reg.units -or $reg.units.Count -eq 0) {
    Fail-NotRun "Registry has no units: $Registry"
}
if (-not $reg.app -or -not $reg.app.objectPrefix) {
    Fail-NotRun "Registry is missing app.objectPrefix, which the ORPHAN-TABLE check needs."
}

# --- load artifacts -----------------------------------------------------------
function Resolve-Artifact {
    param([string]$Relative, [string]$Label)
    if (-not $Relative) { Fail-NotRun "Registry artifacts.$Label is not set." }
    $p = Join-Path $RepoRoot $Relative
    if (-not (Test-Path -LiteralPath $p)) {
        Fail-NotRun "artifacts.$Label points at a file that does not exist: $Relative"
    }
    return $p
}

$prdPath        = Resolve-Artifact $reg.artifacts.prd        'prd'
$schemaPath     = Resolve-Artifact $reg.artifacts.schema     'schema'
$apiPath        = Resolve-Artifact $reg.artifacts.api        'api'
$collectionPath = Resolve-Artifact $reg.artifacts.collection 'collection'

$prdText    = Get-Content -LiteralPath $prdPath    -Raw -Encoding UTF8
$schemaText = Get-Content -LiteralPath $schemaPath -Raw -Encoding UTF8
$apiLines   = Get-Content -LiteralPath $apiPath          -Encoding UTF8

try {
    $collection = Get-Content -LiteralPath $collectionPath -Raw -Encoding UTF8 | ConvertFrom-Json
} catch {
    Fail-NotRun "Collection is not parseable JSON: $($reg.artifacts.collection) -- $($_.Exception.Message)"
}

# --- flatten the collection to "Folder / Request" -----------------------------
$collectionRequests = [System.Collections.Generic.List[string]]::new()
function Walk-Items {
    param($Items, [string]$Prefix)
    foreach ($it in $Items) {
        if ($null -ne $it.item) {
            $childPrefix = $it.name
            if ($Prefix) { $childPrefix = "$Prefix / $($it.name)" }
            Walk-Items -Items $it.item -Prefix $childPrefix
        } elseif ($null -ne $it.request) {
            if ($Prefix) { $collectionRequests.Add("$Prefix / $($it.name)") }
            else         { $collectionRequests.Add($it.name) }
        }
    }
}
Walk-Items -Items $collection.item -Prefix ''

# --- forward checks -----------------------------------------------------------
$claimedTables   = New-Object 'System.Collections.Generic.HashSet[string]' ([StringComparer]::OrdinalIgnoreCase)
$claimedRequests = New-Object 'System.Collections.Generic.HashSet[string]' ([StringComparer]::OrdinalIgnoreCase)

foreach ($u in $reg.units) {

    if ($u.status -eq 'WITHDRAWN') {
        # A withdrawn unit still has to be findable in the PRD, so inbound
        # references land somewhere -- but nothing else about it is checked.
        if ($prdText -notmatch [regex]::Escape($u.id)) {
            Add-Finding 'PRD-MISSING' $u.id "Withdrawn unit is not mentioned in the PRD; inbound references have nowhere to land."
        }
        foreach ($t in $u.tables)             { [void]$claimedTables.Add($t) }
        foreach ($r in $u.collectionRequests) { [void]$claimedRequests.Add($r) }
        continue
    }

    if ($prdText -notmatch [regex]::Escape($u.id)) {
        Add-Finding 'PRD-MISSING' $u.id "id not found in $($reg.artifacts.prd)"
    }

    foreach ($t in $u.tables) {
        [void]$claimedTables.Add($t)
        # Central tables are referenced, not defined here -- exempt.
        if ($t -match '^(XXINT_|XXCUST_)') { continue }
        if ($schemaText -notmatch [regex]::Escape($t)) {
            Add-Finding 'SCHEMA-MISSING' $u.id "table $t not found in $($reg.artifacts.schema)"
        }
    }

    foreach ($e in $u.endpoints) {
        $parts  = $e -split ' ', 2
        $method = $parts[0]
        $path   = $parts[1]
        # The negative lookahead stops a short path from matching a longer one:
        # without it '/npt/leave' matches the row documenting
        # '/npt/leave/requests' and a genuinely undocumented endpoint reads as
        # covered. Bare substring matching here is a false PASS, not a shortcut.
        $pathRx = [regex]::Escape($path) + '(?![A-Za-z0-9_/{:-])'
        $hit = $false
        foreach ($line in $apiLines) {
            if ($line -match $pathRx -and $line -match "\b$method\b") { $hit = $true; break }
        }
        if (-not $hit) {
            Add-Finding 'API-MISSING' $u.id "no line in $($reg.artifacts.api) carries both '$method' and '$path'"
        }
    }

    foreach ($r in $u.collectionRequests) {
        [void]$claimedRequests.Add($r)
        if (-not ($collectionRequests -contains $r)) {
            Add-Finding 'COLLECTION-MISSING' $u.id "request '$r' not found in $($reg.artifacts.collection)"
        }
    }

    if ($u.status -eq 'BUILT') {
        if (-not $u.sourceFiles -or $u.sourceFiles.Count -eq 0) {
            Add-Finding 'SOURCE-MISSING' $u.id "status is BUILT but sourceFiles is empty"
        } else {
            foreach ($f in $u.sourceFiles) {
                if (-not (Test-Path -LiteralPath (Join-Path $RepoRoot $f))) {
                    Add-Finding 'SOURCE-MISSING' $u.id "status is BUILT but $f does not exist"
                }
            }
        }
    }
}

# --- reverse checks -----------------------------------------------------------
$prefix = $reg.app.objectPrefix
foreach ($m in [regex]::Matches($schemaText, "\b$([regex]::Escape($prefix))_[A-Z0-9_]+_T\b")) {
    if (-not $claimedTables.Contains($m.Value)) {
        Add-Finding 'ORPHAN-TABLE' '-' "$($m.Value) is defined in the schema document but no unit claims it"
        [void]$claimedTables.Add($m.Value)   # report once
    }
}

foreach ($r in $collectionRequests) {
    if (-not $claimedRequests.Contains($r)) {
        Add-Finding 'ORPHAN-REQUEST' '-' "collection request '$r' is claimed by no unit"
    }
}

# --- regenerate traceability.md ----------------------------------------------
if ($Markdown) {
    $mdPath = Join-Path (Split-Path -Parent $Registry) 'traceability.md'
    $sb = [System.Text.StringBuilder]::new()
    [void]$sb.AppendLine("# $($reg.app.code) $EM Traceability")
    [void]$sb.AppendLine()
    [void]$sb.AppendLine("GENERATED FROM $(Split-Path -Leaf $Registry) BY check-coherence.ps1 $EM DO NOT HAND-EDIT.")
    [void]$sb.AppendLine()
    $appIdText = 'unassigned'
    if ($null -ne $reg.app.appId) { $appIdText = "$($reg.app.appId)" }
    [void]$sb.AppendLine("Application code ``$($reg.app.code)`` $MID app_id ``$appIdText`` $MID object prefix ``$($reg.app.objectPrefix)``")
    [void]$sb.AppendLine()
    [void]$sb.AppendLine('| ID | Screen | Status | Access | Tables | Endpoints |')
    [void]$sb.AppendLine('|---|---|---|---|---|---|')
    foreach ($u in $reg.units) {
        $acc = @()
        if ($u.access.isAdmin)                { $acc += 'IS_ADMIN=Y' }
        if ($u.access.personas.Count -gt 0)   { $acc += ($u.access.personas -join '+') }
        if ($u.access.derived)                { $acc += ($u.access.derived | ForEach-Object { "derived:$_" }) }
        if ($u.access.groups.Count -gt 0)     { $acc += ($u.access.groups -join ', ') }
        $acc += $u.access.accessType
        [void]$sb.AppendLine("| ``$($u.id)`` | $($u.screen) | $($u.status) | $($acc -join " $MID ") | $(($u.tables) -join '<br>') | $(($u.endpoints) -join '<br>') |")
    }
    # UTF-8 WITHOUT a BOM. Set-Content -Encoding UTF8 on Windows PowerShell 5.1
    # emits one, and a BOM ahead of the leading '#' stops strict markdown
    # parsers seeing an H1. Verified 2026-08-10.
    [System.IO.File]::WriteAllText($mdPath, $sb.ToString(), (New-Object System.Text.UTF8Encoding $false))
    Write-Host "Regenerated $mdPath"
}

# --- report -------------------------------------------------------------------
Write-Host ''
Write-Host "Coherence check $EM $($reg.units.Count) unit(s), prefix $prefix"
Write-Host ''
if ($findings.Count -eq 0) {
    Write-Host 'COHERENCE: PASS' -ForegroundColor Green
    Write-Host '  Every unit resolves in all four artifacts; no orphans.'
    Write-Host "  Name-level only $EM this does not assert the documents agree on types."
    exit 0
}

$findings | Sort-Object Code, Unit | Format-Table -AutoSize -Wrap Code, Unit, Detail | Out-String | Write-Host
Write-Host "COHERENCE: FAIL $EM $($findings.Count) finding(s)" -ForegroundColor Red
Write-Host '  Propagation is incomplete. Edit the named artifacts; do not annotate.'
exit 1
