# Documentation Workflow

These documents guide {{PROJECT_NAME}} from product discovery through operation.
Numbered folders define reading order. Product, application, API, data, and interface decisions evolve together.
Templates are starting guidance. A GAP is an unresolved decision, not proof of implemented behavior.

Use the [SDLC workflow](SDLC-Workflow.md) for intake, prototype sequences, consultant checkpoints, and team handoffs. UX exploration starts in application design; reuse design-system patterns from the first prototype.

| Stage | Folder | Deliverable and acceptance condition |
| --- | --- | --- |
| 01 | [Product](01-product/PRD.md) | Outcomes, users, scope, risks, and testable requirements are agreed |
| 02 | [Application design](02-application-design/application-design.md) | Journeys, screens, capabilities, field rules, and five states are defined |
| 03 | [Architecture](03-architecture/README.md) | Runtime boundaries, source ownership, state, and quality gates are explicit |
| 04 | [Decisions](04-decisions/README.md) | Record significant choices, alternatives, consequences, and status. |
| 05 | [Security](05-security/README.md) | Define trust boundaries, controls, ownership, and verification. |
| 06 | [API design](06-api-design/api-design.md) | OpenAPI contracts are validated and generate types; decisions and uncovered behavior remain documented |
| 07 | [Database design](07-database-design/database-design.md) | Data invariants link to versioned migrations and a selected isolated validator when applicable |
| 08 | [Design system](08-design-system/README.md) | Semantic tokens and component contracts link to optional executable Storybook examples |
| 09 | [Delivery plans](09-delivery-plans/README.md) | Small slices have dependencies, owners, checks, and acceptance criteria |
| 10 | [Testing](10-testing/README.md) | Define test scope, evidence, quality gates, and unresolved gaps. |
| 11 | [Code reviews](11-code-reviews/README.md) | Findings include evidence, impact, correction, and resolution |
| 12 | [Deployment](12-deployment/runbook.md) | Configuration, release, recovery, and smoke checks are executable |
| 13 | [Traceability](13-traceability/README.md) | Validated requirement, capability, contract, source, and test links produce CI evidence |

[Security](05-security/README.md), [testing](10-testing/README.md), and [decisions](04-decisions/README.md) apply across every stage.
The [engineering map](../llmwiki/index.md) routes short questions to their owning source.

## Work sequence

1. Resolve the next slice's product and access decisions.
2. Choose the prototype sequence; validate workflows and technical feasibility together.
3. Agree application, API, data, and UI contracts for the slice.
4. Record a delivery plan, verification scope, and readiness decision.
5. Implement workstreams in parallel; integrate the first usable workflow early.
6. Review affected layers and capture actual results.
7. Update traceability and the operating runbook before release.

The numbered folders are navigation, not sequential approval gates. Update only the contracts and evidence affected by the current slice.

## Compatibility paths

Existing automation can continue opening the root context files below.
Each redirects to a canonical document; do not maintain duplicate designs.

| Compatibility file | Canonical owner |
| --- | --- |
| [PRD.md](PRD.md) | Product requirements |
| [UX_FLOWS.md](UX_FLOWS.md) | Application journeys and behavior |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | Design system chapters |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Architecture guide |
| [DATABASE.md](DATABASE.md) | Data design |
| [API.md](API.md) | HTTP contracts |
| [SECURITY.md](SECURITY.md) | Security decisions |
| [CODE_STYLE.md](CODE_STYLE.md) | Engineering conventions |
| [TESTING.md](TESTING.md) | Test strategy |

Use vendor-independent document names and stable requirement identifiers after the product defines them.
Source proves current implementation; approved contracts define intended behavior. Resolve disagreements before acceptance.
