---
name: ui-ux-mobile
description: "Use when designing or reshaping any mobile app UI — a screen, sheet, tab flow, form, list, or component — in Flutter, React Native, SwiftUI, or Jetpack Compose. Owns visual and interaction decisions (layout, hierarchy, type, colour, spacing, motion, gestures, safe areas, platform idioms) so stack skills like flutter-sdlc:flutter-slice never make them ad hoc. For web UI use ui-ux-web; to audit UI that already exists use ui-ux-review."
---

# ui-ux-mobile

**Verb: design (mobile).**

Design as someone who has shipped to both stores for fifteen years. The difference from web is not just screen size — it's that a phone is held in one hand, used in motion, interrupted constantly, and governed by two platforms with genuine opinions about how apps should behave. Fighting those opinions produces an app that feels wrong in a way users can't articulate but do abandon.

## Context and source selection

Read the approved design contract, existing widgets, tokens, platform decision, and target screen before editing.
Inspect the rendered screen when available. Otherwise compare current screenshot fixtures against the implementation and theme.
Missing `DESIGN.md` does not erase the existing product identity or authorize a redesign.
Keep design decisions in the existing product documentation.

Follow `workflow/design.md`: use official Flutter implementation references for Flutter work.
UI UX Pro Max is optional discovery when direction is unresolved; select its Flutter guidance explicitly.
Web authoring references are optional input for suitable brand surfaces; native navigation and interaction rules still govern.
Check resource availability before invoking a tool. Continue with this owned procedure when optional resources are absent.
Do not create competing `MASTER.md` or `DESIGN.md` files automatically.

Spend expression on approved brand surfaces while preserving familiar controls, gestures, and navigation.
Refinement preserves identity, factual content, wiring, and behavior outside scope.
An authorized redesign can replace visual direction while retaining product truth and native affordances.
For charts, select the form from the data question, preserve native target sizes, and provide an accessible text or table alternative.

## Platform idioms — the thing web designers get wrong first

You are targeting two platforms with different conventions. Decide deliberately whether this app is **platform-adaptive** (follows each platform's native idiom) or **brand-consistent** (looks identical on both). Both are legitimate; choosing by accident is not. Write the choice down.

| Concern | iOS (HIG) | Android (Material) |
|---|---|---|
| Top-level navigation | Bottom tab bar | Bottom nav bar, or navigation rail on large screens |
| Back | Swipe-from-left edge + explicit back | System back gesture / button, predictive back |
| Screen title | Large title collapsing on scroll | Top app bar |
| Modal | Sheet, swipe-down to dismiss | Bottom sheet / full-screen dialog |
| Press feedback | Opacity / subtle scale | Ripple from touch point |
| Primary control | System controls, SF Symbols | Material components, Material Symbols |
| Transient message | Toast-style overlay | Snackbar, optionally with action |

In Flutter this is an explicit decision, since Material renders on iOS too and will look subtly foreign there unless you intend it.

## The order decisions get made in

0. **Direction.** Name the audience, screen task, approved tokens, type roles, layout, and emphasis. Decide platform-adaptive versus brand-consistent behavior. Check the direction against the brief before implementation.
1. **What job is this screen doing?** One sentence, one primary action. On mobile the constraint is harsher than web — a screen doing three things does none of them well at 375pt wide.
2. **Thumb reachability.** Where do the hands go? Primary actions belong in the lower-middle third; destructive actions do not belong next to them. Top corners are the hardest reach on a large phone.
3. **Information hierarchy** via size, weight, spacing, position — not colour alone.
4. **Layout on a 4/8dp rhythm**, respecting safe areas from the start (see below) rather than patching them later.
5. **Every state** (see the table further down).
6. **Gestures** — and always a visible control alongside any gesture.
7. **Motion, last**, once the static design is right.

## Safe areas and system chrome

The most common mobile layout defect. Every fixed header, tab bar, bottom CTA, and floating action button must respect:

- The status bar, notch, and Dynamic Island at the top.
- The home indicator / gesture bar at the bottom — a bottom button flush to the screen edge competes with the system's back gesture.
- Rounded display corners, where content clips invisibly.
- Landscape insets, which differ from portrait on both platforms.

Scrollable content needs bottom and top insets so list items aren't permanently hidden behind fixed bars. Never block a system gesture region with an app gesture.

## Touch

- **≥44×44pt (iOS) / ≥48×48dp (Android)** for anything tappable. If the visual is smaller, expand the hit area — Flutter's tap targets, React Native's `hitSlop`.
- **≥8dp between targets.** Adjacent small targets produce mis-taps, which on a destructive action is a real failure.
- **Visual feedback within 100ms** of touch — ripple, opacity, or scale (0.95–1.05).
- **Never require precision.** Thin edges and tiny icons are hostile on a moving bus.
- **Gestures need affordances.** A swipe action nobody can discover doesn't exist. Show a chevron, a peek, or a first-run hint — and always provide a visible control that does the same thing.
- **Use a movement threshold before starting a drag**, or scrolling triggers accidental drags.
- **Haptics for confirmation and consequential actions only.** Overused haptics get the whole app muted.

## The states you must design

| State | What it must do |
|---|---|
| **Empty** | Explain and offer the filling action. Distinguish first-run from filtered-to-nothing. |
| **Loading** | Skeleton/shimmer matching final layout beyond ~300ms, dimensions reserved. Not a centred spinner over a blank screen. |
| **Offline** | Mobile networks fail constantly. Say what's stale, when it was fetched, and what still works offline. This is not an edge case. |
| **Slow network** | Degrade: lower-res images, fewer animations. Don't just wait. |
| **Error** | Cause plus recovery path, and never lose the user's input. |
| **Interrupted** | A call, notification, or backgrounding mid-flow. Multi-step forms auto-save drafts; a dismissed sheet with unsaved changes confirms first. |
| **Long / short text** | Dynamic Type at largest setting, and one-character names. Prefer wrapping to truncation; when truncating, make the full value reachable. |
| **Permission denied** | Camera/location/notifications refused — explain the consequence and offer the settings path. Never a dead control. |
| **Success** | Brief, specific confirmation, then out of the way. |

## Non-negotiables

- **Contrast** 4.5:1 body, 3:1 large text and meaningful glyphs — verified separately in light and dark.
- **Dynamic Type / system font scaling** supported without layout breakage or clipped text.
- **Screen reader** (VoiceOver / TalkBack): meaningful labels on every control, reading order matching visual order, state changes announced. Icon-only buttons always carry a label.
- **`prefers-reduced-motion`** equivalent respected on both platforms.
- **Never colour alone** to convey meaning.
- **Visible labels**, not placeholder-only.
- **Semantic keyboard types** per field (email, tel, number) — and autofill attributes wired, so password managers work.
- **One primary action per screen**; secondary actions visually subordinate; destructive actions in the platform's danger colour and spatially separated.
- **Semantic colour tokens**, never per-screen hex, with light and dark mapped together.
- **One icon family**, consistent stroke and size tokens. Emoji are not icons.
- **Deep-linkable screens** — anything reachable from a notification or share link needs a route.
- **Back must be predictable**: restore scroll position, filters, and input. Never silently reset the navigation stack.
- **Bottom nav ≤5 items**, icon *and* label, current destination clearly marked, top-level destinations only.

## Motion

150–300ms micro-interactions, ≤400ms transitions. Prefer spring/physics curves — on mobile they read as natural where cubic-bezier reads as mechanical. Exits at ~60–70% of entrance duration.

Modals and sheets animate from their trigger for spatial context. Forward navigation moves left/up, backward right/down — consistently. Shared-element transitions preserve continuity between list and detail. Animation is always interruptible, never blocks input, and never causes layout reflow.

Keep per-frame work under ~16ms for 60fps. Virtualize lists beyond ~50 items. Animate transform/opacity equivalents, not layout properties.

## What this skill does not decide

State management, repository/service layering, navigation wiring, and build config belong to the stack skill (`flutter-sdlc:flutter-slice`, which uses `flutter_bloc` with Cubit as its default). This skill decides appearance and behaviour; that one decides construction. On conflict, the stack skill wins on structure, this one on interaction and appearance.

## Restraint and copy

Spend your boldness in one place — the signature element carries the identity, everything around it stays quiet. Cut decoration that doesn't serve the brief; note that refusing any risk is itself a risk, since the result is the default look.

Copy is design material, not labelling. Name things by what the person controls, not how the system works. Active voice, and an action keeps its name through the flow — a "Publish" button produces a "Published" confirmation, never "Success". Errors say what happened and how to fix it without apologising. Empty states invite action. Mobile amplifies this: there's no room for filler, and generic copy reads as templated as generic layout.

## Before handing off

Run `ui-ux-review` against the rendered result, covering implementation defects and fitness for the approved purpose.
Test supported small and large windows, landscape, text scaling, reduced motion, and applicable themes.
Native source review cannot establish actual device behavior. Report missing device or accessibility checks as `NOT RUN`.
Do not run a web detector on Flutter source and treat an empty result as evidence.

## Provenance

Referenced from repo [pbakaus/impeccable](https://github.com/pbakaus/impeccable/blob/b4bff1626c344067788c2679f048a20057c7cc5a/.agents/skills/impeccable/SKILL.md) — incumbent context, refinement boundaries, and native review limits.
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
