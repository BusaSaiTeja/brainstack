# Test Strategy

Test observable behavior at the smallest boundary that proves the requirement.
Keep `__tests__/` beside its owner so feature moves carry their evidence.

| Layer | Useful evidence |
| --- | --- |
| Unit | Parsing, mapping, errors, storage, deterministic rules |
| Component | States, interaction, validation, focus, write recovery |
| Integration | Adapter behavior against agreed HTTP responses and failures |
| Browser | Direct routes, settings, keyboard, responsive behavior, built assets |
| Backend and access | Identity, record scope, denial, conflicts, transaction safety |
| Release | Environment, artifact identity, smoke checks, recovery |

Run typecheck, lint, and affected tests during implementation.
Use `npm run check` for complete scaffold verification and `npm run test:coverage` when coverage evidence is needed.
GAP — coverage targets, browser automation, backend tooling, and release evidence need owners.

Use user-facing assertions instead of private implementation checks.
Do not add browser dependencies or a fake backend merely to fill a folder.
Record unavailable checks honestly; mock tests do not prove a live service.
