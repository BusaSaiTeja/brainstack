# 12. Testing and Quality Gates

[Previous](11-design-system-and-ui.md) | [Index](README.md) | [Next](13-build-and-deploy.md)

Keep tests in `__tests__/` directories beside their source.
Use Vitest and Testing Library for behavioral verification at the appropriate boundary.
Prefer observable behavior over assertions that mirror private implementation.

Run `npm run typecheck` and `npm run lint` after code changes.
Use `npm run check` for the complete scaffold sequence and `npm run build` for production bundling.
Record actual commands, results, and untested boundaries; never label a skipped command PASS.

See [test strategy](../10-testing/README.md) for unit, integration, browser, access, and contract responsibilities.
GAP — product-specific coverage targets and release checks need owners and risk-based acceptance conditions.
Passing frontend tests do not prove server authorization, migration safety, or deployment behavior.
