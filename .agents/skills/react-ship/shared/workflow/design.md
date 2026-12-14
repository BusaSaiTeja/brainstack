# Design skills: selection and execution

**Reviewed:** 13 November 2026. Selected methods below are adapted in owned skills; external packages remain unimported candidates.
[Likely] This selection suits Nalsoft business applications and optional public sites. Validate it through the planned fixtures before claiming supported integrations.

## Required capabilities and recommended sources

Keep shared UX and design standards together. Keep web and Flutter implementation procedures separate.
Use the existing `ui-ux-web`, `ui-ux-mobile`, and `ui-ux-review` public names; add owned `design-system` and `design-brainstorm` skills.
An external source supplies references or a verified export; it does not become another workflow authority.

| Selection | Recommendation | Scope and limits |
|---|---|---|
| Owned design-system skill | **Required for both stacks.** | Establish or reuse the design contract, tokens, component states, accessibility, and platform mapping. |
| Anthropic Frontend Design | **Default source for new web authoring.** | Intentional visual direction, content, typography, and layout. Adapt its aesthetic defaults to the approved product system. |
| Impeccable | **Default source for web critique/audit/polish; optional native review.** | Review an existing surface; select it explicitly as an alternative authoring source if needed. Native audit/adapt can review Flutter source; our profile integration still needs a pilot. |
| UI UX Pro Max | **Good to have; recommended for discovery.** | Searchable patterns and stack references, including React and Flutter. Use when direction is unresolved; do not regenerate established product tokens each task. |
| Emil Design Engineering | **Good to have for focused interaction work.** | Motion purpose, feedback, popovers, perceived speed, interruption, and component detail. Adapt web examples rather than pasting them into Flutter. |
| Taste | **Good to have for public-site art direction.** | Select instead of another authoring source for a suitable marketing/company/landing site. Its editorial page conventions do not govern enterprise forms, grids, or approvals. |
| Hallmark | **Selected methods for material and truth checks.** | Inventory real content and missing proof; derive structure from the visitor task; distinguish defects from aesthetic suggestions. No theme engine or competing authoring workflow is adopted. |
| Official Flutter agent skills | **Default Flutter implementation references.** | Responsive constraints, layout fixes, widget/integration tests, localization, and previews where useful. Retain our BLoC/Dio architecture. |
| Vercel React skills | **Default relevant React quality references.** | Component composition and applicable React performance. Filter Next.js/server/Vercel-only assumptions from Vite/VM projects. |
| Modern Web Guidance | **Good to have on web UI edits and broad audits.** | Optional telemetry-disabled `legacy-scan`, Baseline `@supports` fallbacks, native primitives (`<dialog>`, `popover`, container queries, `:user-invalid`), and INP (`scheduler.yield`, `content-visibility`). Keep approved design-system components authoritative; never apply to Flutter or headless backends. |

The requirement is a capability with evidence. A vendor skill alone cannot satisfy design quality, accessibility, or release readiness.
Load only the applicable design references for each task; overlapping instructions increase conflict and context cost.

## Source identity and inspected evidence

| Source revision | Inspected entry or resource | Adoptable capability |
|---|---|---|
| [Anthropic `2c5958e`](https://github.com/anthropics/skills/tree/2c5958ecac7cee2b583967a2c4981d0f4a75c579) | `skills/frontend-design/SKILL.md`; skill-local license | Web design direction; `skills/doc-coauthoring/SKILL.md` separately supports documentation refinement/reader testing. |
| [UI UX Pro Max `6ae86f6`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/6ae86f61f520d6ca229d2f40e070410638c908c5) | `src/ui-ux-pro-max/templates/base/skill-content.md` | Search procedure and explicit React/Flutter stack selection; retain required scripts/data when accepted. |
| [Impeccable `b4bff16`](https://github.com/pbakaus/impeccable/tree/b4bff1626c344067788c2679f048a20057c7cc5a) | `.agents/skills/impeccable/SKILL.md` | `impeccable` entry, context/playbook routing, design review, and rendering checks. |
| [Emil `4061b67`](https://github.com/emilkowalski/skills/tree/4061b67b8d976a186aca118594f54b638c5f718a) | `skills/emil-design-eng/SKILL.md`; `skills/mobile-native/SKILL.md` | Focused interaction craft; `mobile-native` specifically addresses mobile web/CSS. |
| [Taste `f6b7657`](https://github.com/Leonxlnx/taste-skill/tree/f6b76575f949707b4e3c37cd86cb44b0b98643e8) | `skills/taste-skill/SKILL.md` | Public-site direction, reference resources, and browser finish checks. |
| [Hallmark `04977e1`](https://github.com/Nutlope/hallmark/tree/04977e15f3dfd6ee4b74c887dac3eb52665d6c92) | `skills/hallmark/SKILL.md`; `references/gates.md`; `references/patterns.md` within that skill | Material inventory, truthful proof, honest form feedback, and scoped design checks. |
| [Flutter `e5a88d2`](https://github.com/flutter/agent-plugins/tree/e5a88d2be19cbf7ba1ef974375e5846492aca2ac) | `skills/flutter-build-responsive-layout/SKILL.md`; relevant test/layout/localization entries | Native Flutter implementation and verification. |
| [Vercel `1a2c79d`](https://github.com/vercel-labs/agent-skills/tree/1a2c79d4e6c4a2283dc2c614b6538cbe1ed5ca62) | `skills/react-best-practices/SKILL.md`; `skills/composition-patterns/SKILL.md` | Applicable React performance and composition references. |
| [Modern Web Guidance `583b65a`](https://github.com/GoogleChrome/modern-web-guidance/tree/583b65a74d801452949eee62242c1e432b804b1e) | `skills/modern-web-guidance/SKILL.md` | Baseline `@supports`/feature fallbacks, native web UI primitives, INP budgeting, and telemetry-disabled optional `legacy-scan` rubric. |

The installed local Frontend Design skill differs from the current Anthropic revision. Treat it as a separate version until deliberately upgraded.
Register Impeccable's current `impeccable` entry separately from Anthropic's `frontend-design`.
Its [native guidance](https://github.com/pbakaus/impeccable/blob/b4bff1626c344067788c2679f048a20057c7cc5a/README.md#good-to-know) includes Flutter source review.
The detector, live browser mode, and edit hook remain web-only; native review does not prove real-device behavior.
Inspect source-local licenses and notices during acceptance. Keep exact resources, hashes, modifications, owner, and review date in the upstream manifest.
Impeccable can launch or download a native tool; verify its binary origin/checksums and offline behavior before enabling that path.
Candidate tools' model settings, hooks, automatic delegation, discovery formats, and installation commands must respect the Dev Brain host/action policy.

## Methods incorporated in owned skills

The `ui-ux-web`, `ui-ux-mobile`, `ui-ux-review`, and `design-system` entries implement the applicable methods below.
Their public names stay unchanged. Optional external tools are not prerequisites for using these procedures.

| Method | Owned behavior | Integration boundary |
|---|---|---|
| Incumbent context | Read approved contracts, source, and current captures before editing; preserve refinement scope. | Missing `DESIGN.md` does not authorize a redesign or a second contract. |
| Surface purpose | Fit hierarchy and expression to completing work, reading, evaluating an offer, or exploring a showcase. | Familiar enterprise controls are valid; distinctiveness alone is not a release requirement. |
| Separate review evidence | Record purpose assessment before optional detector findings; then verify technical defects in context. | No automatic delegation, forced external detector, or uncalibrated score gate. |
| Material and content truth | Inventory supplied facts, real captures, stand-ins, and absent proof; verify claims and form outcomes. | Never invent testimonials, customer logos, metrics, or successful submissions. |
| Browser finish | Inspect supported widths and relevant states; verify assets render and retain image/font credits. | No forced motion, fixed section heights, placeholder business claims, or automatic hooks. |
| Native review | Use Flutter/platform checks for native layouts, semantics, touch, lifecycle, and reduced motion. | Web detector output cannot establish native behavior; absent device checks remain `NOT RUN`. |

Referenced from repo [pbakaus/impeccable](https://github.com/pbakaus/impeccable/tree/b4bff1626c344067788c2679f048a20057c7cc5a/.agents/skills/impeccable) — incumbent context, surface purpose, evidence separation, extraction, and scoped audit methods.
Referenced from repo [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill/blob/f6b76575f949707b4e3c37cd86cb44b0b98643e8/skills/taste-skill/SKILL.md) — browser finish checks, truthful stand-ins, and asset credits for public sites.
Referenced from repo [Nutlope/hallmark](https://github.com/Nutlope/hallmark/tree/04977e15f3dfd6ee4b74c887dac3eb52665d6c92/skills/hallmark) — material inventory, truthful proof, and honest form feedback.
Referenced from repo [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance/blob/583b65a74d801452949eee62242c1e432b804b1e/skills/modern-web-guidance/SKILL.md) — Baseline fallback discipline, native HTML/CSS/INP complements, and telemetry-disabled optional `legacy-scan`.

Inspected licenses at these revisions: Impeccable and Modern Web Guidance CLI code are Apache-2.0 (`guides/` content is CC-BY-4.0); Taste and Hallmark are MIT.
Impeccable's `NOTICE.md` also identifies MIT-derived native references from `ehmo/platform-design-skills`.
Asset and font licenses remain separate. No upstream files, engines, hooks, or assets are redistributed by these method adaptations.

## Task routes

```text
PRD/page inventory -> Shared constraints -> Optional research -> Page design brainstorm
                           -> Selected direction -> MD.050 and design-system contract
    Web      -> ui-ux-web -> One authoring source -> React slice -> UI review -> React verify
    Flutter  -> ui-ux-mobile -> Flutter references -> Flutter slice -> UI review -> Device verify
Existing UI -> Read current contract -> Focused correction -> Relevant review/checks
```

| Task | Load | Required result |
|---|---|---|
| New product or consequential redesign | Product requirements, design-system procedure, relevant discovery references | Users/journeys, design contract, tokens, component/state map, rationale, test targets. |
| Page layout or interaction alternatives | `design-brainstorm`, applicable web/mobile design procedure, selected authoring source | `docs/02-application-design/design-brainstorm/<PAGE-ID>.md`: options, states, comparison, rationale; promote the selected direction into MD.050. |
| Existing Nalsoft form, grid, dashboard, or approval | Existing tokens/templates, relevant web/mobile procedure | Consistent workflow, complete states, access feedback, keyboard/touch behavior, retained input. |
| New React surface | `ui-ux-web`, selected authoring reference, `react-slice` | Integrated feature, explicit state/transport boundaries, browser checks. |
| New Flutter surface | `ui-ux-mobile`, official Flutter references, `flutter-slice` | Constraint-safe widgets, BLoC state, semantics, lifecycle and supported device checks. |
| Motion or interaction defect | Applicable stack procedure; Emil references if useful | Purposeful feedback, interruption and reduced-motion behavior; measured performance when affected. |
| Public marketing site | Approved brief, Taste or another chosen authoring source | Content-specific direction, responsive rendered checks, accessibility, budget evidence. |
| Design review | `ui-ux-review`; applicable Impeccable references for web | Findings with location, trigger, impact, correction, and current rendered evidence. |

## Integration and acceptance

Keep source selectors in the validated product configuration: discovery source, one web authoring source, review source, and mobile references.
The resolver checks capabilities and exports only accepted resources at the locked revision.
Bundle the full required dependency closure: skill, references, scripts, data, assets, notices, and verified runtime dependencies.
Do not make a runtime task depend on fetching moving guidelines or installing a latest release.
Do not copy source-specific model directives into universal rules.

Pilot realistic briefs: an enterprise form, a dense data screen, a Flutter phone/tablet flow, and an optional marketing page.
Compare against the existing product system, not star counts or a single attractive screenshot.
Check all relevant states, light/dark themes, supported sizes, long content, input methods, text scaling, reduced motion, and error recovery.
Use Storybook or Flutter widget previews when component coverage justifies them; keep keyboard/device verification explicit.
Record defects, accessibility, performance, edit scope, conflicts, reproducibility, runtime requirements, and maintenance cost.
Promote a candidate only when the applicable host/profile fixtures pass and an owner accepts its maintenance.

The [shared design standard](../rules/standards/design.md) owns requirements.
The [documentation workflow](documentation.md) owns exact document structures and page brainstorm placement; `explanations/` does not hold those records.
The [master plan](../DEV-BRAIN-PLAN.md) owns the complete lifecycle and plugin structure.
