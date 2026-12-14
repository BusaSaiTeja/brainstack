---
name: ui-ux-review
description: "Use to audit UI that already exists — a page, screen, component, or whole flow — for accessibility, interaction, layout, visual-consistency, and polish defects, on web or mobile. Produces severity-ranked findings with file:line and a concrete failure scenario. Run before calling any UI work done, and whenever UI \"looks unprofessional\" but the reason isn't obvious. For making design decisions use ui-ux-web or ui-ux-mobile."
---

# ui-ux-review

**Verb: review (UI/UX).**

Reviewing is a separate pass from designing. Doing both at once is how gaps survive — you see what you intended rather than what's there. Read the code as written.

## Target and two review passes

Resolve a stable source path or route, the requested scope, and the approved design contract.
Read existing tokens, components, product requirements, and current rendered evidence before judging the surface.
Missing design files do not authorize replacing an existing visual identity.

1. **Purpose pass.** Assess hierarchy, task completion, discoverability, content truth, and fit to the approved audience and design contract.
2. **Defect pass.** Check applicable categories below using source, measured values, and rendered behavior.

Record the purpose assessment before reading optional detector output, so its findings do not anchor design judgment.
Separate functional, accessibility, and truth defects from contextual aesthetic suggestions.
Familiar enterprise patterns do not fail merely because they are conventional.
Suggest a new direction only when evidence shows a mismatch with the brief; route that decision to the owned design procedure.
Optional specialist tools can enrich either pass when present. Their absence does not block this owned procedure.
Never treat an empty web detector result as a native audit or a complete accessibility check.

## Priority order

Work top to bottom. A contrast failure outranks a spacing inconsistency, and shipping is blocked by different things than polish is.

| # | Category | Severity | Blocks ship? |
|---|---|---|---|
| 1 | Accessibility | CRITICAL | Yes |
| 2 | Touch & interaction | CRITICAL | Yes |
| 3 | Missing states | HIGH | Yes |
| 4 | Performance & layout stability | HIGH | Usually |
| 5 | Layout & responsive | HIGH | Usually |
| 6 | Visual consistency | MEDIUM | No |
| 7 | Typography & colour | MEDIUM | No |
| 8 | Forms & feedback | MEDIUM | Sometimes |
| 9 | Navigation | HIGH | Usually |
| 10 | Motion | MEDIUM | No |
| 11 | Charts & data | LOW–HIGH | Depends |

Use the approved design contract and applicable platform standards for detailed requirements.
Load optional Impeccable, UI UX Pro Max, or chart references only when available and relevant.
For broad web UI modernization or full-surface audits (never isolated single-component edits, backend services, or Flutter), when Node `>=22` and authorized CLI access are available, an optional `DISABLE_TELEMETRY=1 npx --yes modern-web-guidance@latest legacy-scan <path> --json --telemetry=false` pass (or `"telemetry": false` in `.mwgrc`) may supplement static findings; inspect every hit against its `keepWhen`/`dropWhen` rubric so intentional fallbacks, cross-file helpers, and third-party vendor assets are not falsely flagged. When unavailable, offline, or unapproved, record `legacy-scan` as `NOT RUN` and complete this checklist directly.
Verify detector findings in context before reporting them. A detector signal alone is not a defect.

## 1. Accessibility (CRITICAL)

- Body text below 4.5:1 contrast; large text or meaningful glyphs below 3:1. **Measure it.** Check light *and* dark independently — passing one says nothing about the other.
- `outline: none` / removed focus rings with no stronger replacement.
- Interactive element unreachable by keyboard, or tab order not matching visual order.
- `<div>`/`<span>` with a click handler instead of a real button — loses role, focus, and keyboard activation.
- Icon-only control with no accessible label.
- Input with no visible label, or a placeholder standing in for one.
- Meaning conveyed by colour alone.
- Heading levels skipped.
- Modal that doesn't trap focus, doesn't restore it on close, or doesn't close on `Esc`.
- Motion that ignores `prefers-reduced-motion`.
- Zoom disabled (`user-scalable=no`, `maximum-scale=1`).
- Mobile: text that clips or reflows broken at largest Dynamic Type; missing screen-reader labels; state changes not announced.

## 2. Touch & interaction (CRITICAL)

- Hit target under 24×24px (pointer) or 44×44pt / 48×48dp (touch); adjacent targets closer than 8px.
- Primary interaction available only on hover — unreachable on touch entirely.
- No pressed/active feedback, or feedback slower than ~100ms.
- Async action with no pending state — button stays live, double-submits.
- Disabled control that still looks enabled, or looks disabled but still fires.
- Gesture-only action with no visible alternative and no discoverable affordance.
- Drag state that survives cancellation, lost pointer capture, or blur. A resized viewport does not prove touch behavior.
- App gesture colliding with a system gesture (edge-back, Control Center, home indicator).
- Destructive action with neither confirmation nor undo.

## 3. Missing states (HIGH)

For every fetching, submitting, or possibly-empty view, confirm each exists — this is the most commonly skipped category and the one that most makes UI feel unfinished:

**empty** (and first-run vs. filtered-to-nothing distinguished) · **loading** (skeleton with reserved dimensions, not a bare spinner) · **partial** · **error** (cause *and* recovery, user input preserved) · **offline/stale** · **overflow** (long text, huge lists) · **underflow** (one character, zero items) · **permission-denied** · **success**

A blank region where data hasn't arrived, or a raw "Something went wrong", is a finding.

## 4. Performance & layout stability (HIGH)

- Image or media without dimensions / `aspect-ratio` — causes layout shift.
- Async content with no reserved space; content that visibly jumps on load.
- Animating `width`/`height`/`top`/`left` instead of `transform`/`opacity`.
- Long list not virtualized beyond ~50 items.
- High-frequency handler (scroll, resize, input) not debounced or throttled.
- Fonts without `font-display: swap`, or every weight preloaded.
- Blocking work on the main thread pushing frames past ~16ms or degrading INP without `scheduler.yield()` / chunking.
- Heavy off-screen sections/feeds missing `content-visibility: auto` + `contain-intrinsic-size`, or LCP hero media missing `fetchpriority` / preload prioritization.
- `@starting-style` / View Transitions lacking `prefers-reduced-motion` guards or placed inside scoped selectors where top-level CSS is required.
- Baseline Newly Available CSS/browser APIs shipped without `@supports` or feature-detection fallbacks matching supported browsers (`WEB-01`, `WEB-17`).

## 5. Layout & responsive (HIGH)

- Horizontal scroll on the page body. Wide content must scroll inside its own container.
- Fixed pixel container widths where the viewport varies.
- Body text under 16px on mobile (also triggers iOS auto-zoom).
- Line length outside ~35–60 characters (mobile) or ~60–75 (desktop).
- `100vh` on mobile instead of `min-h-dvh`.
- Content permanently hidden behind a fixed header or bottom bar.
- Safe areas ignored — content under the notch, Dynamic Island, or gesture bar.
- Landscape broken or untested.
- Nested scroll regions fighting the main scroll.

## 6. Visual consistency (MEDIUM)

- Off-scale spacing values — the clearest tell of unpolished work. Everything on a 4/8 rhythm or there's a reason.
- Mixed icon families, stroke widths, or arbitrary icon sizes.
- Emoji used as structural icons.
- Ad-hoc shadow values instead of one elevation scale.
- Raw hex in components instead of semantic tokens.
- Filled and outline icons mixed at the same hierarchy level.
- Inconsistent border radius across sibling components.
- More than one primary CTA competing on a screen.

## 7. Typography & colour (MEDIUM)

- Body line-height outside 1.5–1.75.
- Type sizes off the scale.
- Hierarchy carried by colour rather than size/weight/spacing.
- Dark mode built by inverting light values rather than using desaturated tonal variants.
- Incorrect rendered reading order, placement, or directional icons in a supported RTL locale. Inspect direction-sensitive behavior before prescribing property changes.
- Grey-on-grey secondary text below contrast minimums.
- Proportional figures in numeric columns where tabular figures belong — numbers shift as they change.

## 8. Forms & feedback (MEDIUM)

- Validation on every keystroke instead of on blur.
- Errors collected at the top only, not beside the field.
- Failed submit that doesn't focus the first invalid field.
- Required fields unmarked.
- Long form with no draft persistence.
- Sheet/modal dismissing unsaved changes without confirmation.
- Toast that steals focus, or isn't announced to screen readers.
- Error text that states a problem but no fix.
- Wrong mobile keyboard type; autofill attributes missing.
- Submission reports success without a successful operation, or an unwired prototype form conceals that it sends nothing.
- Interactive validation fires before blur/interaction instead of pairing `:user-invalid` with `aria-invalid`, missing `autocomplete` tokens, or Enter-to-submit firing during active IME composition (`isComposing`).

## 9. Navigation (HIGH)

- Bottom nav over 5 items, or icon-only.
- Current location not visually marked.
- Back not restoring scroll position, filters, or input.
- Navigation stack silently reset, or unexpected jump to home.
- Modal used as a primary navigation flow.
- Key screen with no deep link.
- Navigation placement shifting between pages.
- Tab + sidebar + bottom nav mixed at one hierarchy level.
- Destructive item (delete account, log out) sitting among ordinary nav items.

## 10. Motion (MEDIUM)

- Duration outside 150–300ms for micro-interactions, or over 500ms anywhere.
- Linear easing on UI transitions.
- Exit animation as slow as or slower than its entrance.
- Animation that can't be interrupted, or that blocks input while running.
- Decorative motion communicating nothing.
- More than one or two elements animating for attention in a single view.
- Transition causing reflow or layout shift.

## 11. Charts & data (LOW–HIGH)

Check that the chart form matches the data question and labels include units.
Provide exact values, accessible interaction, and a text summary or table alternative.
Check empty and error states, narrow layouts, and encodings beyond color alone.
For public claims, verify metrics, testimonials, customer logos, and asset credits against supplied evidence.
Label sample data and stand-ins. Do not report an illustrative value as product proof.

## Output

Use the host's verified findings interface when available; otherwise provide a ranked list. Every finding carries:

- **`file:line`** — where it is.
- **The concrete failure scenario** — the state or input that triggers it and what breaks. "Contrast is low" is not a finding; "secondary label `#9CA3AF` on `#F3F4F6` is 2.1:1, unreadable for low-vision users, at `Card.tsx:42`" is.
- **Severity**, per the priority table.
- **The category number**, so a reader can pull the underlying rule set.

Report the purpose assessment separately, with the target, audience, strongest evidence, and prioritized changes or justified preservation.
Identify which findings are required corrections and which are optional design suggestions.
State the checked sizes, states, themes, input methods, browser or device, and the current content identity.
Report checks as `PASS`, `FAIL`, `NOT RUN`, or justified `NOT APPLICABLE`.
Screenshots establish captured appearance; they cannot establish keyboard, touch, persistence, authorization, or performance behavior.
Keep findings concise and actionable. Do not manufacture defects to fill a category or turn a preference into a release gate.

## Provenance

Referenced from repo [pbakaus/impeccable](https://github.com/pbakaus/impeccable/tree/b4bff1626c344067788c2679f048a20057c7cc5a/.agents/skills/impeccable/reference) — purpose assessment before detector evidence, scoped technical audit, RTL and touch checks, and native limits.
Referenced from repo [Nutlope/hallmark](https://github.com/Nutlope/hallmark/tree/04977e15f3dfd6ee4b74c887dac3eb52665d6c92/skills/hallmark/references) — truthful proof, honest form feedback, and separation of defects from aesthetic suggestions.
Referenced from repo [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance/blob/583b65a74d801452949eee62242c1e432b804b1e/skills/modern-web-guidance/SKILL.md) — optional telemetry-disabled `legacy-scan` rubric, INP/rendering checks, and Baseline fallback audit.
Methods are adapted in owned words. No upstream files, scripts, hooks, or assets are bundled here.
