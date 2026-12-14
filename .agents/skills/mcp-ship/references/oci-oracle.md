# FastMCP on OCI with private Oracle

Apply this topology when the product selects OCI Compute, Docker, and Oracle JDBC.

```text
Host MCP client
  | HTTPS / Streamable HTTP
  v
Nginx on OCI -> Uvicorn -> Starlette -> FastMCP
                                         |
                                       tools
                                         |
                           JPype -> JDBC Thin and UCP
                                         | TCPS
                                    private Oracle
```

- Expose TLS ingress at Nginx. Forward the exact MCP route, protected resource metadata, and Authorization and MCP headers. Keep the application port private.
- Start and close the JDBC pool in the ASGI lifespan. Move blocking JDBC operations off the event loop. Bound concurrency, pool acquisition, query time, and response size.
- Keep Oracle behind its private listener. Restrict network access to the application tier, verify certificate trust and hostname, and mount database credentials as secrets.
- Derive caller identity from the OAuth access token. Check workspace membership within the SQL scope. Bind data values and keep the runtime account distinct from the schema owner.
- Calculate the session ceiling as replicas × workers × connections per pool. Test Oracle login, grants, concurrent writes, and low-privilege denial before treating capacity or isolation as verified.
- Capture separate results for Nginx validation, image digest, public TLS and OAuth, Oracle TCPS, and each required host.

[FastMCP HTTP deployment](https://gofastmcp.com/docs/v3/deployment/http) · [Oracle JDBC and TLS](https://www.oracle.com/database/technologies/getting-started-using-jdbc.html)
