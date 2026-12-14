from fastmcp import FastMCP


def create_server() -> FastMCP:
    server = FastMCP("Development fixture")

    @server.tool(annotations={"readOnlyHint": True, "openWorldHint": False})
    def get_fixture_status() -> dict[str, bool]:
        """Return the readiness of the synthetic development fixture."""
        return {"ready": True}

    return server


def create_loopback_app():
    """Return the local development fixture for a loopback ASGI server."""
    return create_server().http_app(
        path="/mcp",
        transport="streamable-http",
        json_response=True,
        stateless_http=True,
        allowed_hosts=["localhost", "127.0.0.1"],
        allowed_origins=["http://localhost", "http://127.0.0.1"],
    )


if __name__ == "__main__":
    create_server().run(transport="stdio", show_banner=False)
