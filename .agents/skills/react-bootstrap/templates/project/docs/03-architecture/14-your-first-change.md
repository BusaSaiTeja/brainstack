# 14. Your First Change

[Previous](13-build-and-deploy.md) | [Index](README.md) | [Next](15-glossary.md)

Read the [engineering rules](../../AGENTS.md), [engineering map](../../llmwiki/index.md), and the relevant approved requirement.
Trace the Home route from the router into its feature component and shared UI.

1. State the observable change and its owning module.
2. Inspect callers and contracts using available graphs or targeted searches.
3. Implement within the feature and shared boundaries.
4. Add a meaningful test when behavior changes.
5. Run typecheck, lint, and affected tests.
6. Update contracts, traceability, and routing memory when their claims change.

Report the resulting behavior, verification evidence, and remaining GAPs.
Avoid rewriting unrelated scaffolding or adding a framework for a small change.
