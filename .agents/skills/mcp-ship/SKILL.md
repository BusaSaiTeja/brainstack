---
name: mcp-ship
description: Package or release a verified FastMCP server for its approved transport and hosting environment. Use for deployment, connector smoke checks, and recovery.
---

## Purpose

Deliver the reviewed server and demonstrate that the intended host reaches it with the approved authority.

## Triggers

Use to package a stdio entry point or prepare, deploy, or recover a hosted MCP release.

## Inputs

Approved destination, verified source or digest, supported clients, authorized test data, and rollback path.

## Applicable profiles

Use `backend-mcp-fastmcp` and `workflow/release-mcp.md` from the pinned resource root. Use [OCI and private Oracle guidance](references/oci-oracle.md) only when that topology is selected.

## Authority

Prepare local artifacts. Use the selected release authority before publishing, deploying, changing infrastructure, or changing identity settings.

## Procedure

1. For stdio, package the locked runtime and exact launch command. Keep protocol output on stdout and logs on stderr.
2. For HTTP, verify the image, public URL, TLS, forwarded headers, readiness, OAuth metadata, private dependencies, and per-process limits.
3. Record the release digest, schema compatibility, credential reference, and service recovery steps.
4. Release through the approved path. Verify real discovery and a scoped read with the target host. Exercise a write only against approved test data.
5. Record observed behavior and restore the previous compatible artifact if the agreed rollback criteria are met.

## Outputs

Packaged artifact, staging or release record, connector proof, and rollback instructions.

## Checks

A container build proves packaging. Require separate evidence for ingress, OAuth sign-in, real database access, and each supported hosted connector.

## Failure handling

Stop promotion when a required check fails or cannot run. Preserve the prior compatible artifact and identify the failed boundary.

## Owner

Release and environment owners.

## Provenance

Authored from the MadVibe FastMCP OCI deployment design and local container check. Target deployment remains a separate verification step.

<!-- dev-brain:export -->
## Exported shared resources

Repository paths named in this skill resolve inside this folder under `shared/`.

| Repository path | Exported copy |
|---|---|
| `plugins/mcp-sdlc/skills/mcp-verify/SKILL.md` | `shared/plugins/mcp-sdlc/skills/mcp-verify/SKILL.md` |
| `rules/stack/mcp-fastmcp.md` | `shared/rules/stack/mcp-fastmcp.md` |
| `workflow/release-mcp.md` | `shared/workflow/release-mcp.md` |
