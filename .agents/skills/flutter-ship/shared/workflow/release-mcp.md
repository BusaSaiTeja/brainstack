# MCP release verification

1. Record the tool contracts, supported clients, transport, artifact digest, and rollout owner.
2. Run local protocol and domain fixtures with the pinned dependencies. Record skipped boundaries separately.
3. For stdio, test the packaged launch command, discovery, call, stderr logging, and shutdown through the target client.
4. For Streamable HTTP, validate the exact ingress route, TLS, OAuth discovery, forwarded headers, readiness, and target data access.
5. Test discovery and a scoped read from each supported host. Use a designated test workspace for approved writes and read-back.
6. Record release and rollback compatibility with the data schema. Preserve the last verified build.

The [MCP stack rules](../rules/stack/mcp-fastmcp.md) define the required boundaries. Use the [release skill](../plugins/mcp-sdlc/skills/mcp-ship/SKILL.md) for the current hosting and transport decisions.
