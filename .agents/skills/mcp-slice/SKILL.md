---
name: mcp-slice
description: Implement or change one FastMCP tool end to end. Use for typed discovery and invocation, scoped backend access, and durable results.
---

## Purpose

Carry one tool from a stable input schema through server authorization and its data adapter to a verifiable result.

## Triggers

Use for a named FastMCP tool, its result shape, or its persistence and access behavior.

## Inputs

Tool name, callers, typed input and output, operation authority, error behavior, data owner, and replay rules.

## Applicable profiles

Use `backend-mcp-fastmcp` or an existing FastMCP service. Read `rules/stack/mcp-fastmcp.md` from the pinned resource root.

## Authority

Edit the selected tool and supporting code. Reuse existing application logic. Keep production data and remote deployments outside fixture execution.

## Procedure

1. Trace discovery and invocation through the existing server before changing a public tool name or its schema.
2. Put a narrow typed boundary around the business action. Treat tool arguments, resource content, and model output as untrusted.
3. Derive identity from verified context. Check resource membership and action authority on each call. Bind values in SQL adapters.
4. For writes, define approval ownership, transaction boundaries, replay behavior, and the stable record ID. Check the saved values by reading them back.
5. Bound list size and timeouts. Map domain denials to tool errors and keep credentials and row data out of logs.
6. Test the public entry point with `mcp-verify`.

## Outputs

Registered tool, domain and adapter changes, contract updates, and the relevant read, denial, write, or replay cases.

## Checks

Inspect the discovered schema and invoke the tool through the selected client transport. Cover permitted use, invalid input, and cross-scope denial.

## Failure handling

Retain a compatible contract or record the migration when existing clients depend on it. Reconcile an ambiguous write before trying again.

## Owner

Product technical owner and data owner.

## Provenance

Authored from the MadVibe release checklist tool and its fixture check.

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `rules/stack/mcp-fastmcp.md` | `shared/rules/stack/mcp-fastmcp.md` |
