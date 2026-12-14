---
name: mcp-verify
description: Verify an MCP server through its selected transport. Use to check discovery, authorization, invocation, persistence, and the intended host.
---

## Purpose

Report which parts of the MCP call path actually ran against the reviewed revision.

## Triggers

Use after changing a tool, transport, authentication, adapter, or deployment boundary.

## Inputs

Pinned revision, tool inventory, selected transport and protocol versions, client version, environment, and approved test identities.

## Applicable profiles

Use `backend-mcp-fastmcp` or adapt the checks to a server with the same tool boundaries.

## Authority

Run approved fixture and target-environment checks. Use only explicitly authorized synthetic writes.

## Procedure

1. Run the product test command. For the fixture use `uv run --locked pytest -q`.
2. Use an MCP client over the selected transport. Verify initialization when the revision uses it, discovery, validation, invocation, and safe error results.
3. For remote HTTP, test the ingress, protected resource metadata, credentials, scopes, and Host and Origin handling. Use missing, invalid, expired, and insufficient credentials.
4. Exercise permitted and denied identities for each affected scope. For writes, test repeated operation IDs, conflicting payloads, and committed row read-back.
5. Test the selected host’s actual connector against the target endpoint when authorized. Verify the real database independently of any fixture adapter.

## Outputs

Check results bound to the source or artifact, environment, client, and protocol revision.

## Checks

Use PASS, FAIL, NOT RUN, and NOT APPLICABLE. A fixture result covers only the exercised path. Record hosted OAuth, database, and connector evidence separately.

## Failure handling

Locate the first failing boundary before retrying. Required checks without evidence keep verification incomplete.

## Owner

Technical owner for local checks. Environment owner for hosted checks.

## Provenance

MadVibe HTTP and container checks informed the split between fixture, packaging, and live evidence. [MCP transport specification](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `rules/stack/mcp-fastmcp.md` | `shared/rules/stack/mcp-fastmcp.md` |
