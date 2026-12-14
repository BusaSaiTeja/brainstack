# {{PAGE_ID}}: {{PAGE_NAME}} — Design brainstorm

| Document control | Value |
|---|---|
| Product / platform | {{PRODUCT_NAME}} / {{WEB_OR_FLUTTER}} |
| Page / requirements | {{PAGE_ID}} / {{REQUIREMENT_IDS}} |
| Owner / reviewers | {{OWNER}} / {{REVIEWERS}} |
| Status | {{EXPLORING_REVIEWED_SELECTED_OR_SUPERSEDED}} |
| Source revision / evidence | {{SOURCE_AND_EVIDENCE}} |
| Selected direction / decision | {{OPTION_AND_DECISION_LINK_OR_GAP}} |

## 1. Page purpose and completion

State users, their task, entry/exit, authority, completion, and failure recovery.
Link the PRD, page inventory, current interface when present, and applicable business rules.

## 2. Constraints and existing patterns

Record design tokens, reusable page patterns, content/data density, platform/input methods, accessibility, performance, and device/viewport targets.
Keep business, permission, API, and storage constraints visible during visual exploration.

## 3. Option A

Describe the interaction and layout direction with realistic representative content.
Include a wireframe, prototype, or sanitized screenshot reference when useful; label its evidence status.
Explain component composition, hierarchy, navigation, action feedback, draft handling, responsive/adaptive behavior, and tradeoffs.

## 4. Option B

Provide a meaningfully different layout or interaction model, not just another color palette.
Use the same task, data, access, and device constraints so the options can be compared.

## 5. Additional options

Add an option when it resolves a real uncertainty. Otherwise record why two options are sufficient.
For an established approved pattern, record reuse and the focused alternatives considered instead of inventing a redesign.

## 6. State and interaction coverage

| State or scenario | Option behavior | Evidence / gap |
|---|---|---|
| Loading / empty / error / denied / loaded | {{BEHAVIOR}} | {{EVIDENCE}} |
| Pending / validation / conflict / draft recovery | {{BEHAVIOR_OR_JUSTIFIED_NA}} | {{EVIDENCE}} |
| Offline / session expiry / account change | {{BEHAVIOR_OR_JUSTIFIED_NA}} | {{EVIDENCE}} |
| Keyboard / screen reader / touch / back navigation | {{PLATFORM_BEHAVIOR}} | {{EVIDENCE}} |
| Narrow/wide layout / text scaling / theme / reduced motion | {{PLATFORM_BEHAVIOR}} | {{EVIDENCE}} |

## 7. Compare options

| Criterion | Option A | Option B | Decision evidence |
|---|---|---|---|
| Task clarity and completion | {{ASSESSMENT}} | {{ASSESSMENT}} | {{EVIDENCE}} |
| Accessibility and platform fit | {{ASSESSMENT}} | {{ASSESSMENT}} | {{EVIDENCE}} |
| Dense data, failure and recovery | {{ASSESSMENT}} | {{ASSESSMENT}} | {{EVIDENCE}} |
| Reuse, implementation cost and performance | {{ASSESSMENT}} | {{ASSESSMENT}} | {{EVIDENCE}} |

## 8. Selected direction and rationale

Record the selected option, reasons, rejected alternatives, unresolved risks, and decision owner.
Selection does not imply stakeholder approval or implemented behavior without corresponding evidence.

## 9. Promote into the application design

Map the selected outcome into the page's MD.050 section, design-system patterns, acceptance criteria, and traceability.
The MD.050 and owned design system hold the selected contract; this record retains alternatives and rationale.

## 10. Open decisions and review evidence

| Item | Owner | Next evidence or acceptance condition | Status |
|---|---|---|---|
| {{GAP_OR_FINDING}} | {{OWNER}} | {{CONDITION}} | {{STATUS}} |

Record what was inspected, rendered, tested, and not run. Keep credentials and personal data out of examples.
