# SDLC workflow: requirements to release

Use this workflow for each delivery slice: one business capability that the team can implement, test, and demonstrate.
Folder numbers define reading order. Design work overlaps; decisions, security, testing, and traceability continue throughout delivery.

**Roles:** The functional consultant (FC) clarifies business rules with users. The business owner approves scope and acceptance. Engineering owns technical design.

```text
User input -> PRD and functional rules (refine with prototypes)
          -> UI/UX prototype <-> Architecture, API, data, security review
          -> Agreed slice -> Parallel implementation -> Early integration
          -> Review and user acceptance -> Release and verification
```

## 1. Convert the starting input into an agreed PRD

| Starting input | What to do with the FC and users |
|---|---|
| Complete PRD | Review scope, contradictions, permissions, exceptions, dependencies, and acceptance examples. Confirm its owner and approval status. Resolve blocking gaps before dependent implementation. |
| Vague requirements | Interview users about their current process, problems, actors, inputs, outputs, and constraints. Walk through examples; draft scope and acceptance criteria. |
| Existing solution to replace or match | Inspect available screens, workflows, data, integrations, and operational evidence. Classify behavior as keep, change, or retire. Confirm migration and compatibility needs. |
| Partial PRD, screenshots, or spreadsheets | Separate evidence from assumptions. Build a workflow and rule inventory; ask the FC to resolve missing behavior. Screens alone do not establish rules. |
| Enhancement to an existing product | Identify affected requirements and contracts. Write the change, its acceptance criteria, and regression scope; update existing documents. |

For an existing solution, confirm the intended behavior with its business owner. Existing defects and workarounds require an explicit keep-or-change decision.

A PRD is ready for the selected slice when it records:

- Problem, intended outcomes, users, and business owner.
- Included scope, excluded scope, priorities, and dependencies.
- Stable requirement IDs, business rules, permissions, and data ownership.
- Testable acceptance criteria covering normal, exception, and denied actions.
- Agreed quality targets: performance, accessibility, confidentiality, and recovery where applicable.
- Open questions with owners and resolution points; blocking questions must be resolved before dependent implementation.

Review the draft with the FC and users using concrete examples. The business owner records agreement on scope and acceptance.
Use an agreed, versioned baseline; revise it when new evidence changes requirements.

## 2. Choose the design and prototype sequence

Start UX exploration within **02 Application design**. Use **08 Design system** patterns from the first prototype; that folder does not delay UX work.
API-first treats APIs as shared interfaces. API design-first specifies contracts before implementation. Both can accompany early UX prototyping.

Choose what to validate first from the largest uncertainty. Each flow is for one slice.

### Existing backend with reliable APIs

```text
User input -> PRD + functional rules -> Verify API behavior and access
           -> UI/UX prototype <-> User/FC + technical review
           -> Agree slice and API reuse or changes -> Parallel implementation
           -> Early integration -> Review + user acceptance -> Release + verification
```

### Existing backend with uncertain APIs

```text
User input -> Draft PRD + rules -> Inspect available source and real responses
           -> UI/UX prototype <-> API, data, security and user/FC review
           -> Agree slice and target contracts -> Parallel implementation
           -> Early integration -> Review + user acceptance -> Release + verification
```

### New application with clear requirements

```text
User input -> PRD + functional rules
           -> UI/UX prototype <-> Architecture, API, data and security review
           -> Agree slice and contracts -> Parallel implementation
           -> Early integration -> Review + user acceptance -> Release + verification
```

### Vague requirements or unfamiliar workflows

```text
User input -> Discovery -> Draft PRD + rules
           -> UI/UX prototype <-> User/FC feedback + technical review
           -> Refine PRD and rules -> Agree slice and contracts
           -> Parallel implementation -> Early integration
           -> Review + user acceptance -> Release + verification
```

### Existing solution to replace or extend

```text
User input + existing solution -> PRD + map current behavior and dependencies
           -> UI/UX prototype <-> User/FC keep-change-retire decisions + technical review
           -> Agree slice, migration needs and contracts -> Parallel implementation
           -> Early integration -> Review + user acceptance -> Release + verification
```

### API product serving several applications

```text
Consumer input -> PRD + consumer use cases
               -> UI/UX prototype where applicable <-> API, data and security review
               -> Agree slice and consumer contracts -> Parallel implementation
               -> Early integration -> Review + consumer acceptance -> Release + verification
```

For an API-only product, validate consumer examples or a client prototype instead of inventing a UI.

### High integration, performance, or migration uncertainty

```text
User input -> PRD + functional rules -> Investigate the riskiest mechanism
           -> UI/UX prototype <-> Risk investigation + user/FC review
           -> Agree feasible slice and contracts -> Parallel implementation
           -> Early integration -> Review + user acceptance -> Release + verification
```

Test prototypes with representative users and the FC. Engineers check data availability, permissions, failures, and technical feasibility alongside UX.
Record findings in application design; update requirements or decisions when behavior changes. Reuse existing evidence for unchanged flows.
Treat AI-generated screens as prototypes until behavior, accessibility, and contracts are verified. Visual polish does not establish readiness.

These sequences apply [GOV.UK risk-focused prototyping](https://www.gov.uk/service-manual/agile-delivery/how-the-alpha-phase-works), [OpenAPI design-first guidance](https://learn.openapis.org/best-practices.html), and [Swagger contract-based parallel development](https://swagger.io/blog/understanding-the-api-first-approach-to-building-products/).

## 3. Follow the thirteen documentation steps

| Step | Why it exists | What to do and record |
|---|---|---|
| **01 [Product](01-product/)** | Establish the business outcome and acceptance boundary. | Create or validate the PRD using the intake process above. Record scope, requirements, acceptance criteria, and unresolved decisions. |
| **02 [Application design](02-application-design/)** | Turn requirements into observable behavior. | Define journeys, screens, fields, rules, transitions, permissions, and exceptions. Prototype uncertain flows with users and the FC; check loading, empty, error, gated, and loaded states. |
| **03 [Architecture](03-architecture/)** | Establish system ownership and dependencies. | Agree runtime boundaries, component ownership, integrations, data flow, and deployment constraints. Identify technical risks and validate uncertain mechanisms with focused investigations. |
| **04 [Decisions](04-decisions/)** | Preserve the reasons behind consequential choices. | Record context, alternatives, decision, owner, consequences, and status when a choice arises. Link the affected requirements and designs. |
| **05 [Security](05-security/)** | Protect identities, data, and business actions. | Identify trust boundaries and threats. Agree authentication, server authorization, record scope, sensitive data handling, audit, and denial checks with relevant owners. |
| **06 [API design](06-api-design/)** | Give backend and frontend a shared interface. | Agree operations, payloads, field meanings, validation, errors, permissions, paging, and concurrency behavior. Record representative examples and approved OpenAPI coverage for the slice. |
| **07 [Database design](07-database-design/)** | Preserve business integrity and data ownership. | Define entities, constraints, transactions, concurrent updates, lifecycle, audit, and migration needs. Reconcile the schema with business rules and API contracts. |
| **08 [Design system](08-design-system/)** | Keep interaction and accessibility consistent. | Reuse templates, components, tokens, and interaction patterns from the first prototype. Specify required states; document additions when existing patterns cannot meet the requirement. |
| **09 [Delivery plans](09-delivery-plans/)** | Make execution and dependencies explicit. | Split scope into demonstrable slices. Assign owners, dependencies, implementation tasks, test scope, integration checkpoints, and acceptance criteria. Apply the readiness check below. |
| **10 [Testing](10-testing/)** | Establish evidence that requirements work. | Plan scenarios during requirements and design. Implement tests alongside code; verify rules, contracts, permissions, failures, concurrency, and critical user journeys. Record results and gaps. |
| **11 [Code reviews](11-code-reviews/)** | Catch defects across implementation boundaries. | Review persistence, HTTP contracts, adapters/mocks, cache behavior, UI states, and access. Review changes during development; resolve blocking findings before acceptance. |
| **12 [Deployment](12-deployment/)** | Release and operate a verified change. | The operations owner prepares configuration, secrets, migration order, recovery, and monitoring. Deploy to test/UAT for verification; release to production after acceptance and required readiness approvals. Run smoke checks. |
| **13 [Traceability](13-traceability/)** | Connect intent to implementation and evidence. | Maintain requirement-to-capability, contract, source, and test links from the first slice. Update them with changes; record actual test, acceptance, and release evidence. |

Testing and deployment preparation start before implementation. Traceability links support verification; their existence alone does not establish acceptance.

## 4. Decide when the team can split work

**Work together through the readiness check for each slice.** Do not wait for every feature's design to finish.
Include the FC, technical lead, backend/API engineer, frontend engineer, and tester; involve security and operations owners where their boundaries change.

Parallel implementation starts when the team confirms:

1. The business owner and FC agree scope, business rules, access, and acceptance examples.
2. Application behavior and required UI states are validated through prototypes or relevant existing evidence.
3. Architecture, data ownership, API contracts, and database rules agree for the slice.
4. Required UI patterns and test scenarios are defined; security and integration blockers are resolved.
5. Tasks, owners, dependencies, contract versions, and the first integration checkpoint are recorded.

This normally combines steps **01–09**, with test planning from **10** and traceability from **13**.
Record the readiness decision in the slice's delivery plan.

| Workstream | Independent work after readiness | Shared boundary |
|---|---|---|
| Backend/database | Implement domain rules, transactions, constraints, migrations, and persistence tests. | Preserve agreed data ownership, validation, concurrency, and lifecycle rules. |
| API | Implement endpoints, wire mapping, server access checks, errors, and contract tests. | Preserve the approved request/response contract and backend behavior. |
| Frontend | Implement screens, adapters, cache behavior, accessibility, and interaction tests. Use contract-aligned mocks while endpoints are unavailable. | Preserve field meanings, permissions, state transitions, and failure behavior. |
| Testing | Prepare test data and automate acceptance, integration, access, and regression scenarios. | Use the same acceptance examples and contract version as developers. |

Backend and API are responsibilities; one engineer can own both. Separate engineers must agree their internal interface before parallel work.
Use a real configured identity provider for authentication integration; a placeholder login does not establish readiness.

**Rejoin early:** connect the first usable endpoint to its screen and test a complete workflow. Repeat integration for each increment.
Before release, verify all slice criteria against the real services and required environment. Mock results alone cannot establish integration readiness.

## 5. Involve the functional consultant at these checkpoints

| Checkpoint | FC contribution | Team outcome |
|---|---|---|
| Intake and PRD | Resolve business intent, scope, terminology, priorities, and acceptance examples with users. | Agreed PRD baseline and decision owners. |
| Functional design and prototyping | Review prototypes with users; validate journeys, field rules, permissions, calculations, transitions, and exceptions. | Tested workflow assumptions and agreed behavior for the slice. |
| Readiness check | Confirm that API/data interpretations preserve business meaning; resolve business blockers. | Slice ready for implementation. Engineering retains technical design ownership. |
| Development and integration | Answer new business questions; review working increments when behavior is uncertain or complex. | Recorded clarifications and updated acceptance criteria where needed. |
| User acceptance | Coordinate realistic scenarios with users; distinguish defects from changed requirements. | Business owner records acceptance or outstanding conditions. |
| Production readiness | Confirm accepted business scope and known limitations. | Operations owner confirms deployment and recovery readiness; security owner approves relevant controls where required. |
| After release | Review user feedback and business outcomes; prioritize changes. | Accepted follow-up work linked to requirements. |

Routine coding decisions follow agreed conventions. Return to the FC when scope, rules, access, calculations, data meaning, or acceptance changes.
The FC need not attend every coding session; keep a named contact and an agreed clarification channel.

## 6. Control changes and close the slice

- Record changed requirements and decisions. Assess affected contracts, data, tests, estimates, and release dependencies before implementing the change.
- Coordinate contract changes with every affected workstream. Version the agreement and update examples, mocks, generated types, and tests together.
- Close the slice after required reviews, acceptance scenarios, and release checks pass. Record remaining gaps with owners and explicit release decisions.

Continue with the next slice using the same workflow. Keep documents aligned with accepted behavior and verified implementation.
