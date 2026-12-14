# Engineering Map — {{PROJECT_NAME}}

Read this routing map before broad source searches.
The [documentation index](../docs/README.md) owns the ordered development workflow.

- [Architecture](architecture.md) routes runtime, ownership, data flow, and access questions.
- [Deployment](deployment.md) routes builds, settings, release, and recovery.
- [Conventions](conventions.md) routes implementation and validation rules.

Use [product requirements](../docs/01-product/PRD.md) for outcomes and [application design](../docs/02-application-design/application-design.md) for behavior.
Graph folders contain setup guidance until real graph files exist.
Every bootstrap runs `npm run context:setup`; verify readiness using `npm run context:check`.
Follow the [context lifecycle](../docs/03-architecture/context-tooling.md) and review all four wiki files before indexing.
Inspect graph databases only when present and supported by installed tools.
Update this map after architecture changes; keep contracts in their owning documents.
