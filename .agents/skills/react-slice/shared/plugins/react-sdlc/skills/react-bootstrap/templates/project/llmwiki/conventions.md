# Engineering Conventions

[AGENTS.md](../AGENTS.md) is canonical. CLAUDE.md and CODEX.md redirect to it; GEMINI.md repeats its advisor protocol, then redirects.

- App modules compose features and shared mechanisms. Features cannot import siblings; shared cannot import features or app.
- Query owns server state. Feature adapters own mapping. Zustand owns client state.
- Tests live in `__tests__/`; shared UI uses semantic tokens and clear ownership.

Run typecheck and lint after code changes, with meaningful tests for behavior.
Use `npm run check` for complete checks and `npm run build` for production bundling.
Edit only AGENTS.md, run `npm run sync:rules`, then `npm run check:rules`.

Read [review order](../docs/03-architecture/16-code-review-protocol.md) and [design governance](../docs/08-design-system/governance.md).
Add project-specific roles, backend conventions, and production claims only after the owning contract is approved.
