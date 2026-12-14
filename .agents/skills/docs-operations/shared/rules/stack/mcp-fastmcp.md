# FastMCP server

Applies when the product exposes MCP capabilities through Python FastMCP.

| Rule | Required behavior | Evidence |
| --- | --- | --- |
| MCP-01 | Choose stdio or Streamable HTTP from the host requirements. Pin the runtime and record the protocol versions exercised. | Client round trip over the selected transport. |
| MCP-02 | Publish named tools with typed inputs and bounded outputs. Treat received content as untrusted data. Keep schema changes compatible or document migration. | Discovery and outcome checks against the public tool contract. |
| MCP-03 | Resolve the caller from the transport or verified credentials. Check workspace and operation rights at the data boundary. | Allowed and denied identities, including cross-scope denial. |
| MCP-04 | For private HTTP endpoints, validate token issuer, audience, expiry, and the required scope. Validate Host and supplied Origin. Keep credentials outside tool arguments and logs. | HTTP denial cases and an authorized call through the intended ingress. |
| MCP-05 | Keep approval and data authorization explicit. Define a durable write and replay contract before allowing automated retries. | Committed ID and read-back. For retryable writes, check duplicate and conflicting operation IDs. |
| MCP-06 | Bound blocking adapter work, connections, deadlines, and result sizes. Release resources with the application lifecycle. | Workload, timeout, and shutdown evidence from the relevant environment. |
| MCP-07 | Scope evidence to the exercised boundary. Verify each advertised integration using its own host, identity, and data service. | Fixture and live results recorded separately. |

For stdio, reserve stdout for protocol messages and send logs to stderr. For HTTP, verify metadata and challenge behavior when OAuth is selected. Store durable application data in the selected backend. Keep product choices in the product architecture.

[MCP architecture](https://modelcontextprotocol.io/docs/learn/architecture) · [FastMCP 3 HTTP deployment](https://gofastmcp.com/docs/v3/deployment/http)
