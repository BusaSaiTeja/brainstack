---
name: mcp-bootstrap
description: Scaffold or adopt a Python FastMCP server. Use for a new MCP service or to establish its transport, tool boundary, and runnable verification fixture.
---

## Purpose

Create a small FastMCP foundation with one real MCP client round trip before adding product tools.

## Triggers

Use for a greenfield or adopted FastMCP server. Route established tool changes to `mcp-slice`. Ordinary MCP client configuration and agent orchestration use their own workflows.

## Inputs

- The requested transport, intended hosts, approved identity boundary, and current Python manifests.
- For adoption, the existing entry point, session behavior, tool contracts, and data authority.

## Applicable profiles

The candidate `backend-mcp-fastmcp` profile records the package baseline. Read `rules/stack/mcp-fastmcp.md` from the pinned resource root.

## Authority

Write the selected project. Deployment and identity provider configuration require their own authorization.

## Procedure

1. Resolve the transport from host constraints. Use stdio for a launched local process. Use Streamable HTTP for a network endpoint.
2. Reuse an adopted server and lockfile. For a new service, copy [the development fixture](templates/project/) into the chosen project root.
3. Keep server construction separate from transport startup and product data access. Preserve lifecycle setup and cleanup for connections.
4. Rename the example and resolve the package lock with `uv lock`. Run `uv run --locked pytest -q`.
5. For remote HTTP, establish the public resource URL, OAuth authority, origin policy, and deployed limits before exposing business tools.

## Outputs

Runnable entry point, product-owned manifest and lock, transport and configuration notes, and a discovery and invocation fixture.

## Checks

Confirm the selected transport, initialization behavior, advertised input schema, result, and process shutdown using the pinned client. The development fixture has a synthetic status tool and loopback HTTP test configuration.

## Failure handling

Record missing host requirements as decisions. Leave unresolved authorization and deployment checks at NOT RUN.

## Owner

Dev Brain maintainer. Product technical owner approves runtime choices.

## Provenance

Authored from the MadVibe MCP pilot and FastMCP transport guidance. Pilot fixture results cover local behavior. [FastMCP transports](https://gofastmcp.com/docs/v3/clients/transports)

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `rules/stack/mcp-fastmcp.md` | `shared/rules/stack/mcp-fastmcp.md` |
