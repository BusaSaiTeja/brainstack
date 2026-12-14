---
name: design-system
description: "Use when a product needs its shared design contract established, adopted, extended, or audited across web and Flutter. Produces docs/08-design-system/ with tokens.md, components, page patterns, accessibility, platform mappings, and governance. Never replaces existing approved tokens, copies upstream aesthetic defaults, or claims rendered or accessible behavior without evidence."
---

# design-system

## Purpose

Own one design contract that web and Flutter implementations share.
The contract covers users, journeys, semantic tokens, components, states, accessibility, platform mappings, and governance.
Existing approved tokens stay authoritative. New tokens or components need a concrete product reason.
Requirements live in `rules/standards/design.md` (DESIGN-01 to DESIGN-13). Routing lives in `workflow/design.md`.

```text
Users and journeys -> Existing design inventory -> Semantic tokens -> Components and states
      -> Page patterns -> Web mapping (CSS/Tailwind) | Flutter mapping (ThemeData/extensions)
      -> Accessibility targets -> Governance -> Rendered evidence
```

## Triggers

- A new product reaches the `design` lifecycle stage.
- An existing product adopts Dev Brain and its tokens need an owned contract.
- A page brainstorm or feature needs a token, component, or pattern that does not exist.
- A consequential redesign or brand change is approved.
- `sdlc-core/ui-ux-review` finds token drift or inconsistent states across pages.

Do not use this skill to design one page. Use `sdlc-core/design-brainstorm` with `sdlc-core/ui-ux-web` or `sdlc-core/ui-ux-mobile`.

## Inputs

| Input | Source | Required |
|---|---|---|
| Users, journeys, brand, accessibility target | PRD and MD.050 | Yes; otherwise `GAP` for `product-owner` |
| Existing tokens | CSS custom properties, Tailwind theme, Flutter `ThemeData` and `ThemeExtension` code | When present |
| Existing components and page templates | Product source and current design documents | When present |
| Selected platforms | Platform ADR under `docs/04-decisions/` | Yes |
| Selected page directions | `docs/02-application-design/design-brainstorm/` | When present |
| Optional discovery source | UI UX Pro Max, selected per `workflow/design.md` | Only when direction is unresolved |

## Applicable profiles

| Profile | Mapping target |
|---|---|
| `web-react`, `web-react-pwa`, `web-nextjs` | CSS custom properties, Tailwind semantic theme keys, accessible React primitives. |
| `mobile-flutter-bloc` | `ColorScheme`, `TextTheme`, `ThemeExtension` fields, owned widgets. |
| `backend-oracle-ords` | `NOT APPLICABLE` unless the backend emits user-facing content. |
| `universal` | The product-selected interface technology. |

## Authority

| Action | Limit |
|---|---|
| Read | Product source, design documents, brand assets, rendered interfaces. |
| Execute | Local rendering, contrast calculation, token extraction scripts, component previews. |
| Write | Files under `docs/08-design-system/`. |
| Needs human approval | New brand values, token renames or removals, accessibility target changes, exceptions. |
| Never | Overwrite approved token values, create a competing `DESIGN.md`, store personal data or production screenshots in shared resources, commit. |

Token value changes in product source go through `react-sdlc/react-slice` or `flutter-sdlc/flutter-slice`.

## Procedure

1. Read the PRD and MD.050. List users, primary journeys, brand constraints, and the accessibility target.
2. Inventory existing tokens in source with `file:line`. Record each value as authoritative.
3. Inventory existing components and page templates. Record their states and owners.
4. Map each existing value to a semantic token name. Never rename an approved token silently.
5. Add a token only for a concrete product need. Record the need and the requesting page or feature.
6. Fill the token table in `docs/08-design-system/tokens.md` from `templates/tokens.md`.
7. Give every semantic token a web mapping and a Flutter mapping, or `NOT APPLICABLE` with a reason.
8. Fill the component table in `docs/08-design-system/components.md` from `templates/components.md`.
9. Record state coverage per component: loading, empty, error, denied, loaded.
10. Add pending, invalid, disabled, conflict, offline, and recovery states where relevant.
11. Record page patterns in `docs/08-design-system/templates.md`: form, grid, dashboard, approval, detail.
12. For each pattern, record web and Flutter navigation and interaction conventions separately.
13. Record accessibility targets and input behavior in `docs/08-design-system/accessibility.md`.
14. Compute contrast for each foreground and background token pair. Record the ratio and target.
15. Record governance in `docs/08-design-system/governance.md`: change route, approvers, exceptions, deprecation.
16. Render representative components on each platform. Record captured states and missing states.
17. Update `docs/08-design-system/README.md` with links and the current artifact state.
18. Send changed contracts to `sdlc-core/doc-coherence` for traceability.

Compare token and component inventories with current rendered examples before declaring the contract complete.
Record differences between documented values, implementation values, and observed rendering with source locations and owners.
Extract reusable patterns from the incumbent product; do not replace its identity because a named context file is missing.
Any context file required by an optional tool must point to the owned contract or be an explicitly derived view.

| Token group | Semantic examples |
|---|---|
| Color roles | surface, on-surface, primary, on-primary, danger, warning, success, focus ring, disabled |
| Typography | display, title, body, label, caption, numeric data |
| Spacing and density | spacing steps, compact and comfortable density |
| Shape and elevation | radius steps, elevation levels, borders |
| Motion | duration and easing per purpose; reduced-motion alternative |
| Icons and breakpoints | icon sizes; web breakpoints and Flutter width classes |

Share token meaning, not pixel-for-pixel values. Preserve platform units and conventions.
A phone-sized web page uses the web mapping, not the Flutter mapping.

## Outputs

| File | Catalog section |
|---|---|
| `docs/08-design-system/README.md` | Purpose and design principles |
| `docs/08-design-system/tokens.md` | Semantic token contract |
| `docs/08-design-system/components.md` | Components and state coverage |
| `docs/08-design-system/templates.md` | Page patterns and platform mappings |
| `docs/08-design-system/accessibility.md` | Accessibility and input behavior |
| `docs/08-design-system/governance.md` | Governance, exceptions and evidence |

Sections follow the `design-system` artifact in `profiles/documents/catalog.json`.
An existing product design document path overrides these defaults through project mapping.

## Checks

| ID | Check | PASS condition |
|---|---|---|
| C1 | Existing tokens preserved | Every inventoried source token appears unchanged, with its `file:line` source. |
| C2 | Platform mapping | Every semantic token has a web and a Flutter mapping or justified `NOT APPLICABLE`. |
| C3 | State coverage | Every component lists loading, empty, error, denied, and loaded behavior. |
| C4 | Contrast | Every text and focus token pair meets the recorded target, or has an approved exception. |
| C5 | Rendered evidence | Each claimed state has a current capture or test; missing states show `NOT RUN`. |
| C6 | New token reason | Every added token names the product need and requesting page or feature. |
| C7 | Governance | Change route, approver roles, and exception expiry rules are recorded. |
| C8 | Section contract | The six catalog sections exist across the output files. |

## Failure handling

| Condition | Action |
|---|---|
| Accessibility target not decided | Record `GAP` for `product-owner`. Use contrast results as information only. |
| Two existing token sets conflict | Use `sdlc-core/arbitration`. Keep both until an owner decides. |
| Brand values missing | Record `GAP` for `business-owner`. Do not invent brand colors or fonts. |
| A platform cannot render a state | Record `NOT RUN` with the blocker. |
| Upstream skill suggests different aesthetics | Project tokens govern. Record the suggestion only as rejected input. |
| A token change would break existing pages | Record impact and migration. Request approval before any source change. |

## Owner

Skill owner: `dev-brain-maintainer`. Design contract acceptance: `product-owner` with `technical-owner`.
Brand values: `business-owner`.

## Provenance

Authored for Dev Brain on 2026-11-12 from DEV-BRAIN-PLAN.md section 4 (Design skill selection) and `workflow/design.md`.
Requirements come from `rules/standards/design.md`. The output contract comes from `profiles/documents/catalog.json`.
Optional discovery reference: UI UX Pro Max at
https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/6ae86f61f520d6ca229d2f40e070410638c908c5. It is not adapted into this procedure.
Referenced from repo [pbakaus/impeccable](https://github.com/pbakaus/impeccable/blob/b4bff1626c344067788c2679f048a20057c7cc5a/.agents/skills/impeccable/SKILL.md) — incumbent visual evidence and extraction of documented tokens and reusable patterns.
No upstream files were copied. Registry status: `authored`.

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `DEV-BRAIN-PLAN.md` | `shared/DEV-BRAIN-PLAN.md` |
| `profiles/documents/catalog.json` | `shared/profiles/documents/catalog.json` |
| `profiles/documents/design-brainstorm-page.md` | `shared/profiles/documents/design-brainstorm-page.md` |
| `profiles/documents/nalsoft-structure.json` | `shared/profiles/documents/nalsoft-structure.json` |
| `profiles/documents/test-cases.md` | `shared/profiles/documents/test-cases.md` |
| `profiles/documents/test-plan.md` | `shared/profiles/documents/test-plan.md` |
| `profiles/documents/test-report.md` | `shared/profiles/documents/test-report.md` |
| `profiles/documents/timecapture-structure.json` | `shared/profiles/documents/timecapture-structure.json` |
| `profiles/documents/uat.md` | `shared/profiles/documents/uat.md` |
| `rules/stack/flutter.md` | `shared/rules/stack/flutter.md` |
| `rules/stack/react.md` | `shared/rules/stack/react.md` |
| `rules/standards/design.md` | `shared/rules/standards/design.md` |
| `rules/standards/identity.md` | `shared/rules/standards/identity.md` |
| `rules/universal/security.md` | `shared/rules/universal/security.md` |
| `workflow/code-review.md` | `shared/workflow/code-review.md` |
| `workflow/design.md` | `shared/workflow/design.md` |
| `workflow/documentation.md` | `shared/workflow/documentation.md` |
