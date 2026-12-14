import asyncio
import sys
from pathlib import Path

import httpx
from fastmcp import Client
from fastmcp.client.transports import StdioTransport, StreamableHttpTransport

from server import create_loopback_app


async def assert_fixture(client: Client) -> None:
    async with client:
        tools = await client.list_tools()
        assert [tool.name for tool in tools] == ["get_fixture_status"]
        reply = await client.call_tool("get_fixture_status", {})
        assert reply.structured_content == {"ready": True}


def test_stdio_lifecycle():
    transport = StdioTransport(
        command=sys.executable,
        args=[str(Path(__file__).with_name("server.py"))],
    )
    asyncio.run(assert_fixture(Client(transport, timeout=15)))


def test_streamable_http_lifecycle():
    async def exercise():
        app = create_loopback_app()

        def local_http(**options):
            return httpx.AsyncClient(transport=httpx.ASGITransport(app=app), **options)

        transport = StreamableHttpTransport("http://localhost/mcp", httpx_client_factory=local_http)
        async with app.router.lifespan_context(app):
            await assert_fixture(Client(transport, timeout=15))

    asyncio.run(exercise())
