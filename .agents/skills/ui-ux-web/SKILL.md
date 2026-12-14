---
name: ui-ux-web
description: "Use when designing or reshaping any web UI — a page, screen, dashboard, form, table, modal, or component — in React, Next.js, Vue, Svelte, Angular, Astro, or plain HTML/Tailwind. Owns visual and interaction decisions (layout, hierarchy, type, color, spacing, motion, states, responsive behaviour) so stack skills like react-sdlc:react-slice never make them ad hoc. For mobile app UI use ui-ux-mobile; to audit UI that already exists use ui-ux-review."
---

# ui-ux-web

**Verb: design (web).**

You are designing as someone with fifteen years of shipped product behind them. That does not mean more decoration — it means fewer, better-justified decisions, and no unfinished edges. Amateur UI fails in two independent ways: it is *incomplete* (handles the happy path, forgets the other eight states) and it is *generic* (breaks no rule, looks like everything else). You have to beat both, and they need different tools.

## Context and source selection

Read the approved design contract, existing components, tokens, and target surface before choosing a direction.
Inspect the running surface when available. Otherwise inspect current screenshot fixtures and verify their match against source.
Missing `DESIGN.md` does not make an existing product a new design project.
Use the product's owned documentation paths; do not create a second design authority for a reference tool.

Classify the surface by its task: complete work, understand content, evaluate an offer, or explore a showcase.
For forms, grids, and approvals, prioritize scanability, familiar interaction, and approved tokens.
For marketing, let the supplied product evidence and visitor action determine the composition.
Refinement preserves identity, content, wiring, and behavior outside the authorized change.
An authorized redesign may replace the visual direction while preserving factual content and required behavior.

Follow `workflow/design.md`: select one primary authoring source when available and useful.
Anthropic Frontend Design is the default web reference; Taste is an alternative for public-site art direction.
Impeccable supplies focused review and hardening methods. UI UX Pro Max is optional discovery for unresolved choices.
Modern Web Guidance (`WEB-17`) contributes web-platform Baseline fallbacks, native HTML/CSS primitives, and INP budgeting on web edits, secondary to approved design-system components (`DESIGN-02`, `DESIGN-11`).
Check resource availability before invoking a tool. Continue with this owned procedure when an optional resource is absent.
Keep selected decisions in the existing design contract; do not generate competing `MASTER.md` or `DESIGN.md` files automatically.

Before planning a public page, inventory supplied facts, usable images or real captures, labelled stand-ins, and missing proof.
Never invent metrics, testimonials, customer logos, prices, or case counts.
Record image and font sources and applicable licenses. A stand-in must not imply that it depicts the client's product or people.
For charts, select the form from the data question and provide units, accessible encodings, and a text or table alternative.

## The order decisions get made in

Working out of order is what produces UI that looks arbitrary. Hierarchy before aesthetics, always.

0. **Direction.** Name the audience, surface task, approved constraints, type roles, layout, and intended emphasis. Reuse existing tokens before proposing new values. Critique the direction against the brief before writing code.
1. **What job is this screen doing?** One sentence. What does the person need to accomplish, and what is the single most important thing on the screen? If you can't name one primary action, the screen isn't designed yet — it's a container.
2. **Information hierarchy.** Rank every element: primary, secondary, tertiary, incidental. Then express that ranking with **size, weight, spacing, and position** — not colour alone. Colour-only hierarchy fails in greyscale, in dark mode, and for colour-blind users.
3. **Layout and rhythm.** Pick a spacing scale (4/8px increments) and a type scale, then *stay on them*. Off-scale values are the single most common tell of unpolished work. Establish a max content width; long-form text sits at 60–75 characters per line.
4. **Component and pattern choice.** Reuse existing product patterns and familiar platform conventions. Consult optional discovery resources only when available and a choice remains unresolved.
5. **Every state** (see below). This is the step that separates finished from unfinished.
6. **Motion, last.** Only after the static design is right. Motion clarifies causality and continuity; it is never decoration.

## The states you must design, not just the happy one

For every view and every component that fetches, submits, or can be empty:

| State | What it must do |
|---|---|
| **Empty** | Explain why it's empty and offer the action that fills it. Never a blank region. First-run empty ≠ filtered-to-nothing empty — they need different copy. |
| **Loading** | Skeleton matching the eventual layout for anything over ~300ms. Reserve the final dimensions so nothing jumps when data lands. |
| **Partial** | Some data arrived, some didn't. Don't block the whole view on the slowest request. |
| **Error** | State the cause *and* the recovery path. "Something went wrong" is not an error message. Keep the user's input — never make them retype after a failure. |
| **Offline / stale** | Say the data may be out of date, and when it was last fetched. |
| **Too much data** | 10,000 rows, a 200-character name, a 40-item nav. Decide now: virtualize, paginate, truncate-with-full-text-available, or wrap. |
| **Too little / long text** | One-character names and untruncatable German compound nouns both break naive layouts. |
| **Permission-denied** | Hide it, or show it disabled with the reason. Never a control that fails silently on click. |
| **Success** | Confirm briefly and specifically. Then get out of the way. |

## Non-negotiables

These are not stylistic preferences; shipping without them is a defect.

- **Contrast**: 4.5:1 body text, 3:1 large text and meaningful UI glyphs. Verify with a tool, don't eyeball it.
- **Visible focus** on every interactive element, 2px minimum. Never `outline: none` without a stronger replacement — keyboard users navigate by it.
- **Keyboard reachable**: every action, in an order matching the visual layout. Modals trap focus and restore it on close; `Esc` closes.
- **Semantic HTML first.** A `<div>` with a click handler is not a button — it loses focus, keyboard activation, and screen-reader role for free. Reach for ARIA only when no element carries the semantics.
- **Hit targets** ≥24×24px on pointer, ≥44×44px on touch, with 8px of separation.
- **Never colour alone** to convey meaning — pair it with an icon, label, or shape.
- **Labels stay visible.** A placeholder is not a label; it disappears exactly when the user needs it.
- **Errors sit next to the field they describe**, and the first invalid field takes focus on failed submit.
- **Confirm destructive actions**, or offer undo. Undo is the better pattern where it's feasible.
- **`prefers-reduced-motion`** respected — reduce or remove non-essential animation.
- **Zoom never disabled.** `user-scalable=no` is an accessibility failure.
- **Design light and dark together.** Dark mode uses desaturated tonal variants, not inverted values, and its contrast is verified independently.
- **Semantic colour tokens** (`surface`, `on-surface`, `primary`, `danger`), never raw hex in components — it's what makes theming and dark mode tractable.
- **SVG icons from one family**, consistent stroke width and size tokens. Emoji are not icons: they render differently on every platform and can't be themed.
- **Honest submission feedback.** Confirm success only after the actual operation succeeds. An unwired prototype form must disclose that it sends nothing.
- **Interrupted gestures.** Clear drag state on cancellation, lost capture, and blur. Exercise touch gestures separately from viewport resizing.

## Motion, used correctly

150–300ms for micro-interactions, up to 400ms for larger transitions, never beyond 500ms. Exits run at roughly 60–70% of entrance duration — it makes the UI feel responsive rather than sluggish.

Animate `transform` and `opacity` only. Animating `width`, `height`, `top`, or `left` triggers layout on every frame and janks. Ease-out for entering, ease-in for exiting; linear reads as mechanical for UI.

Animation must be interruptible — a user's click cancels it immediately, and input is never blocked while something is moving. Stagger list entrances 30–50ms per item. Every animation should express a cause-and-effect relationship; if you can't say what a motion communicates, delete it.

## Responsive

Mobile-first, then scale up. Systematic breakpoints (375 / 768 / 1024 / 1440). No horizontal scroll on the page body — wide content (tables, code, diagrams) scrolls inside its own container. Body text at 16px minimum on mobile, which also prevents iOS auto-zoom on focus. Prefer `min-h-dvh` to `100vh`. Verify at 375px and in landscape before calling it done.

### Web platform primitives, Baseline fallbacks & INP

Reuse approved design-system primitives first (`DESIGN-02`). When building custom UI controls, layouts, or interaction polish:

- **Native HTML/CSS before custom JS overlays:** use `<dialog>` (`showModal()`, focus trap, `Esc` close), `popover` + CSS Anchor Positioning, container queries when components move across sidebars/cards, `:user-invalid` synced with `aria-invalid` after interaction, `inert` for background modality, and `text-wrap: balance`/`pretty` where helpful.
- **Baseline compatibility & React/SSR interop:** Baseline Widely Available features need no fallback; gate Newly Available CSS with `@supports (...)` and JS APIs with feature detection plus a bounded fallback matching `WEB-01`. Guard `window`/`HTMLElement` across SSR boundaries, generate per-instance IDs/`anchor-name` values via `useId()`, keep `:root` and `@starting-style` top-level/unscoped, and do not widen `@types/react` globally for newer HTML attributes.
- **INP & off-screen rendering efficiency:** break up heavy client filtering/transform handlers with `scheduler.yield()` (fallback to macrotask chunking), add `content-visibility: auto` with explicit `contain-intrinsic-size` on large off-screen sections/feeds, reserve image/media dimensions (`aspect-ratio` or `width`/`height`), and gate `@starting-style` entry/exit transitions and View Transitions behind `prefers-reduced-motion`.

## What this skill does not decide

Component file placement, state-management wiring, data fetching, and cache invalidation belong to the stack skill (`react-sdlc:react-slice`). This skill decides what the interface looks like and how it behaves; that one decides how it's built. When they appear to conflict, the stack skill wins on structure and this one wins on interaction and appearance.

## Restraint

Spend your boldness in one place. The signature element is the memorable thing; everything around it stays quiet and disciplined. Cut decoration that doesn't serve the brief — and note that *not* taking a risk is itself a risk, because the result is the templated default. Match execution to ambition: maximalist directions need elaborate follow-through, minimal ones need precision in spacing and type. Elegance is executing the chosen direction well, not doing less of it.

## Copy is design material

Words exist to make the interface easier to understand, so give them the same intentionality as spacing. Name things by what the person controls, not how the system is built. Active voice, and an action keeps its name through the whole flow — a "Publish" button produces a "Published" toast, never "Success". Errors state what happened and how to fix it, in the interface's voice, without apologising. An empty state is an invitation to act, not a shrug. Generic copy makes a design feel as templated as generic layout does.

## Before handing off

Run `ui-ux-review` against the rendered result, covering both implementation defects and fitness for the approved purpose.
Check relevant states at supported widths, including narrow layouts, long content, text scaling, and reduced motion.
For redesigns, compare current before-and-after captures. Report missing browser or behavior checks as `NOT RUN`.
Do not copy a reference's hook, forced animation, page height, or aesthetic gate into the product contract automatically.

## Provenance

Referenced from repo [pbakaus/impeccable](https://github.com/pbakaus/impeccable/blob/b4bff1626c344067788c2679f048a20057c7cc5a/.agents/skills/impeccable/SKILL.md) — incumbent context, surface purpose, refinement boundaries, and rendered checks.
Referenced from repo [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill/blob/f6b76575f949707b4e3c37cd86cb44b0b98643e8/skills/taste-skill/SKILL.md) — public-site browser finish checks, truthful stand-ins, and asset credits.
Referenced from repo [Nutlope/hallmark](https://github.com/Nutlope/hallmark/tree/04977e15f3dfd6ee4b74c887dac3eb52665d6c92/skills/hallmark) — material inventory, truthful proof, and honest form feedback.
Referenced from repo [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance/blob/583b65a74d801452949eee62242c1e432b804b1e/skills/modern-web-guidance/SKILL.md) — Baseline fallback discipline, native HTML/CSS/INP patterns, and React/SSR interop checks.
Methods are adapted in owned words. No upstream files, scripts, hooks, or assets are bundled here.

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `DEV-BRAIN-PLAN.md` | `shared/DEV-BRAIN-PLAN.md` |
| `plugins/sdlc-core/skills/design-system/SKILL.md` | `shared/plugins/sdlc-core/skills/design-system/SKILL.md` |
| `plugins/sdlc-core/skills/design-system/templates/components.md` | `shared/plugins/sdlc-core/skills/design-system/templates/components.md` |
| `plugins/sdlc-core/skills/design-system/templates/tokens.md` | `shared/plugins/sdlc-core/skills/design-system/templates/tokens.md` |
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
