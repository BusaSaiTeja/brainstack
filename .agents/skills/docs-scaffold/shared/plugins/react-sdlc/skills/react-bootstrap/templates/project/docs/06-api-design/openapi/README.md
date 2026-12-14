# OpenAPI Contracts

Add an OpenAPI description when a service owner approves its HTTP contract.
Include methods, paths, authentication, request and response schemas, status codes, and safe examples.
Document external schema ownership and environment selection.

No placeholder operations or invented servers are generated. Choose a service owner and publication policy before adding a specification.

## Workflow

1. Install isolated tooling: `npm ci --prefix docs/06-api-design/tooling`.
2. Add `*.openapi.yaml` contracts with stable operation IDs, methods, paths, authorization, schemas, responses, and safe examples.
3. Run `npm run api:generate`; commit contracts and generated `generated/*.d.ts` together.
4. Run `npm run api:check` to validate schemas, detect type drift, and write `.traceability/openapi-inventory.json`.
5. Link selected capability operations using `docs/13-traceability/openapi-links.json` and run `npm run traceability:check`.
6. After the application build, run `npm run api:docs` to generate `dist/api-reference/`. CI publishes it when contracts exist.

With no contracts, the API check reports `SKIPPED` and does not require tooling installation.
CI installs the isolated tooling only when contracts exist.
The tooling uses its own TypeScript version to avoid changing the application's compiler.
Generated declarations are type references. They do not validate runtime data or prove a deployed API matches the contract.
The HTML reference describes only the contracts present. It does not establish runtime parity or deployment.
The application build clears `dist`, so generate the reference after that build.
External path-item references are unsupported by the inventory; consolidate them locally before checking.
