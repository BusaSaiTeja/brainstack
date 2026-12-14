# Shared design standards

Applies to web and mobile interfaces. Share the design contract; implement and verify each platform separately.
Use the [design workflow](../../workflow/design.md) to select applicable skills and upstream references.

```text
Users and journeys -> Design contract -> Semantic tokens and components
                         |                         |
                    React/web                 Flutter/mobile
                         |                         |
                  Browser checks              Device checks
```

## Required contract

| ID | Required rule | Evidence/enforcer |
|---|---|---|
| DESIGN-01 | Define users, primary tasks, content, business constraints, brand, platform, and accessibility targets before choosing aesthetics. | Design brief linked to PRD and journeys. |
| DESIGN-02 | Reuse the existing approved design system. New styles or components require a concrete product reason. | Token/component review and documented exceptions. |
| DESIGN-03 | Own semantic colors, typography, spacing, density, shapes, elevation, motion, icons, and interaction states centrally. | Token checks and component examples. |
| DESIGN-04 | Map shared concepts to web CSS/tokens and Flutter ThemeData/extensions. Preserve platform units and interaction conventions. | Equivalent semantic mappings; no assumed pixel-for-pixel parity. |
| DESIGN-05 | Define loading, empty, error, denied, and loaded states; include pending, invalid, disabled, conflict, offline, and recovery states where relevant. | State inventory and rendered examples. |
| DESIGN-06 | Provide readable content, clear hierarchy, predictable navigation, understandable errors, retained drafts, and feedback for actions. | Journey and failure checks. |
| DESIGN-07 | Verify contrast, accessible names/states, keyboard and focus, screen readers, text scaling, reduced motion, and non-color status cues. | Applicable browser/device accessibility checks. |
| DESIGN-08 | Support required viewports/windows, orientation, input methods, locale/RTL, safe areas, keyboards, and long content. | Representative layout and interaction matrix. |
| DESIGN-09 | Choose motion for purpose and interruption behavior; respect reduced motion, input latency, and frame budgets. | Interaction checks and profiling where affected. |
| DESIGN-10 | Inspect the rendered interface across relevant states, themes, sizes, and supported platforms. Record what could not be checked. | Current screenshots plus behavior/accessibility evidence. |
| DESIGN-11 | Select one primary authoring source per task. Project requirements and approved design decisions govern conflicting suggestions. | Task routing and source selection record. |
| DESIGN-12 | Keep design and code references current with requirement, component, token, test, and release links. | Documentation coherence and review. |
| DESIGN-13 | Keep page alternatives in `docs/02-application-design/design-brainstorm/<PAGE-ID>.md`; promote selected decisions into MD.050 and the design system. | Brainstorm index, selection rationale, and traceability checks. |

The design contract belongs in the product's existing design documentation. Do not create a competing `DESIGN.md` authority automatically.
Tools requiring a specific context file receive a generated pointer or an explicitly owned derived view.
Keep credentials, personal data, and sensitive production screenshots outside shared skill resources.

## Platform obligations

| Shared | Web implementation | Flutter implementation |
|---|---|---|
| Hierarchy, semantic tokens, content, states, accessible interaction | Semantic HTML, keyboard/focus, DOM labels, browser zoom, pointer/hover/touch, responsive CSS | Constraints, ThemeData, Semantics, text scaling, safe areas, native keyboard, touch/back behavior |
| Motion intent, feedback, interruption, reduced motion | CSS/browser or selected React animation mechanism | Flutter animation lifecycle, controllers, frame profiling, accessibility preferences |
| Design-system components and examples | Accessible React primitives; component previews when useful | Owned widgets; widget previews/tests when useful |
| Consistent journey and failure outcomes | Browser/PWA lifecycle, worker/cache updates | App lifecycle, process death, permissions, device navigation |

A mobile viewport does not make browser code a native Flutter implementation.
Share token meaning and business outcomes; choose navigation and interaction patterns appropriate to each platform.
Do not add motion libraries, custom cursors, fonts, gradients, or effects merely because an upstream skill prefers them.

## Completion

Use `ui-ux-review` for applicable visual and accessibility review, then the relevant stack verification skill.
Screenshots prove appearance at the captured state; they do not prove keyboard access, server authorization, persistence, or performance.
Run real browser/device checks for affected behavior and report required unrun checks honestly.
Use the [React](../stack/react.md), [Flutter](../stack/flutter.md), and [code review](../../workflow/code-review.md) standards for implementation evidence.
