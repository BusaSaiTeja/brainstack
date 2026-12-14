# Task routing and non-design skill defaults

**Decision date:** 12 November 2026. These are selected procedures and reference candidates, not installed plugin claims.
Frontend source choices remain in the [design workflow](design.md). This file routes all other development work.

## Execution contract

```text
Classify task -> Load AGENTS and owned contracts -> Select minimal applicable skills
             -> Plan/implement or review -> Verify -> Document -> Record evidence
```

Choose one primary skill by task, stack, and risk. Add a specialist skill when the change crosses its boundary.
Keep one task owner and one output contract; specialist references cannot start a competing lifecycle.
Resolve missing dependent decisions before implementation; continue independent authorized work.
Use existing standing authorization. Additional agents, external publication, commits, and releases follow the applicable action policy.

## Default procedures by task

| Task | Organization skill entry or entries | Default reference or supporting method | Required outcome |
|---|---|---|---|
| Quick lookup or low-risk local edit | Direct source lookup | Owning source, contract if relevant, and focused checks. | Verified answer or scoped change with the applicable project checks. |
| Concept, mechanism, or architecture explanation | `explain-concept`; dedicated document writer only when that document is requested | Diagram Design relationship selection; Anatomy model/state verification when useful. | Automatically choose short text, table, ASCII diagram, persistent diagram, or interactive artifact from the concept and user constraints. |
| PRD and scope | `docs-product-prd`, `arbitration` | TimeCapture PRD structure and owned business requirements; selected planning/coherence references. | Requirement IDs, journeys, rules, owners, acceptance, and unresolved decisions. |
| Application design and page alternatives | `design-brainstorm`, `docs-application-design`; selected web/mobile design skills | TimeCapture MD.050 structure, shared constraints, and applicable interface references. | Per-page alternatives and selected direction in the dedicated folder, then MD.050 and design-system updates. |
| Platform and architecture | `stack-decide`, `docs-architecture`, relevant schema/API/stack skills | Capability spikes, TimeCapture architecture structure, current estate and official guidance. | Feasible platform ADR, complete chapter set, boundaries, data/authority ownership, selected profiles and budgets. |
| New project or adoption | `react-bootstrap` / `flutter-bootstrap` / `node-bootstrap`; `docs-scaffold` | Owned templates and pinned package/host fixtures. | Runnable foundation, preserved existing behavior, local rules, CI and honest baseline checks. |
| Feature implementation | `react-slice` / `flutter-slice` / `node-slice`; affected API/schema skills | Existing product patterns and applicable framework references. | Integrated business slice with contracts, state ownership, failure handling, tests, and documentation. |
| Bug or incident investigation | `systematic-debugging`; `maintain` for incidents | Adapted Superpowers root-cause method. | Reproduction/evidence, isolated cause, safe correction, regression proof, operational recovery when needed. |
| Code review | `code-review`; applicable `api-audit`, `schema-audit`, `ui-ux-review` | Owned six-layer protocol; selected Anthropic PR Review Toolkit methods. | Scope-bound findings, current evidence, dispositions, and re-review after relevant edits. |
| Review feedback | `code-review` plus affected implementation/verification skills | Adapted Superpowers reception method. | Verify each suggestion against current behavior; fix, reject with evidence, or record unresolved risk. |
| Security | `security-review`, `secret-scan`, `dependency-audit` | Owned threats/identity rules; Trail of Bits differential review and applicable OWASP controls. | Direct denial/abuse evidence, findings and owned exceptions, no exposed credentials. |
| API or integration | `api-contract`, `api-emit-handler`, `api-collection`, `api-audit` | Owned Oracle/ORDS/session patterns; selected generic API principles. | Validated operation semantics, complete module definitions, consumer parity, failure and authorization evidence. |
| Schema or PL/SQL | `schema-model`, `schema-document`, `schema-emit`, `plsql-conventions`, `schema-audit` | Oracle-specific constraints, query plans, transaction/concurrency patterns, configured utPLSQL. | Data integrity, safe contention behavior, atomic domain changes, audited migrations and recovery. |
| Test design and verification | `docs-test-plan`; `react-verify` / `flutter-verify` / `node-verify`; relevant schema/API audits; `evidence-contract` | Structured plan/cases, behavioral test analysis, official stack guidance, and actual run/UAT records. | Traceable scenarios, risk-appropriate checks, regression/failure and real integration evidence, defect/re-test links, explicit limits and business acceptance. |
| Performance | `performance-review` plus stack verification | Applicable Vercel React, Flutter profiling, Oracle query/load evidence. | Reproducible bottleneck and measured improvement against product budgets. |
| Refactor or simplification | Relevant `*-slice`, `code-review`, `*-verify` | Optional Anthropic simplifier principles, bounded to the authorized scope. | Preserved behavior, clearer ownership, relevant regression proof, review of final content. |
| Documentation | Dedicated writer from the document catalog, `doc-coherence` | Captured TimeCapture/Portal structures, owned decisions, coauthoring/reader-testing references. | Correct sections/tables/chapters, current design or runtime evidence, traceability, and explicit unresolved owners. |
| Release | `react-ship` / `flutter-ship` / `node-ship`, `api-publish`, `schema-promote` as affected | Owned VM, GitHub Actions, ORDS migration, store and eligible Shorebird workflows. | Identified accepted artifacts, compatibility, authorized promotion, smoke/observation and repair/restore. |
| Maintenance or retirement | `maintain`; debugging/review/audit skills when affected | Owned operational schedules, dependency/security review, restore drills and incident learning. | SLO/support obligations, current runbooks, resolved findings, recovery evidence, safe data/access retirement. |
| Node.js backend service | `node-bootstrap`, `node-slice`, `node-verify`, `node-ship` | `rules/stack/node-service.md`, `workflow/release-node-service.md`, `rules/standards/identity.md` | Fail-closed config, atomic store state, bounded upstream calls, verified gates, and hardened proxy/service deployment. |
| Agent application | `agent-bootstrap`, `agent-slice`, `agent-verify`, `agent-ship` | Selected runtime only; typed tools, scoped authority, evaluations and failure fixtures. | Verified task behavior, memory isolation, injection/denial controls, budgets, monitoring and recovery. |
| Python FastMCP server | `mcp-bootstrap`, `mcp-slice`, `mcp-verify`, `mcp-ship` | Choose the transport and host. Implement typed tools with server-side scope checks and a bounded data adapter. | Protocol, role, and persistence evidence. Verify deployed ingress and each advertised connector separately. |

The agent-application route applies only when the product requires an AI runtime. It does not enable developer-agent delegation automatically.
The registry has 66 skill entries, including dedicated document families, page brainstorming, Node.js backend services, and automatic concept explanation selection.
Use the [documentation workflow](documentation.md) and catalog to select the exact writer; preserve legacy `docs-prd` MD.050 compatibility.

## Review selection

**Default:** owned `code-review` skill plus the [six-layer protocol](code-review.md).
**Recommended enrichment:** selected PR Review Toolkit methods for tests, silent failures, types, comments, and general review.
**Optional Claude/GitHub mode:** Anthropic's separate `code-review` plugin after adapter checks.
**Security-sensitive work:** add `security-review` with relevant differential-review methods.
**Feedback:** verify technical claims before changing code; do not accept suggestions merely because an automated reviewer produced them.

Claude Code is an execution environment, not a replacement for a review protocol.
An independent reader can improve separation; no assistant brand or agent count establishes correctness.
Apply the same owned protocol through each supported host; capability and action checks determine which automation is available.

## Sources and integration limits

- [Anthropic official plugins](https://github.com/anthropics/claude-plugins-official/tree/e0ab6e51219eef74e417a0e1d89e5d53e5e763d4): selected toolkit reviewer methods; optional PR command and simplifier references.
- [Superpowers](https://github.com/obra/superpowers/tree/22f0b463e7a5e579904dd6211a520321035526f7): debugging, review handoff/reception, and evidence methods.
- [Trail of Bits](https://github.com/trailofbits/skills/tree/e4dd0bb5b15535f7c5a0834187dffba6ac37e4ff): risk-focused differential security review.
- Other approved source candidates, stack limits, and pins remain in [the master plan](../DEV-BRAIN-PLAN.md#7-public-repository-reuse).

Import only accepted resources with their full dependency closure, notices, owner, tests, and pinned hashes.
Adapt automatic delegation, hardcoded models, instruction filenames, skip behavior, tool assumptions, write actions, and scoring to Dev Brain contracts.
Tool capability failures remain explicit; documentation or a previous successful run cannot establish current readiness.

## Source attribution

Record each external method where it changes an owned skill, rule, or document.
Use one line per source: `Referenced from repo [owner/name](immutable source URL) — <adapted method>.`
Link to the inspected file or folder at a full commit, rather than a moving branch.
Keep the revision, inspected paths, local targets, license findings, and review date in [the upstream manifest](../third-party/upstream.json).
Distinguish methods written in owned words from copied resources and recommendations that remain candidates.
Copied resources also require notices, hashes, dependency closure, and acceptance checks.
Read [the reference review](../docs/reference-adoption.md) for the adoption decisions and excluded upstream defaults.
