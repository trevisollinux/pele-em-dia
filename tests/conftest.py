import os

import pytest

os.environ.setdefault("PUBLIC_URL", "https://pele.test")
os.environ.setdefault("OLD_URL", "https://antigo.test")
os.environ.setdefault("SECRET_KEY", "teste")
os.environ.update(GOOGLE_CLIENT_ID="id", GOOGLE_CLIENT_SECRET="segredo")

from fastapi.testclient import TestClient  # noqa: E402

from server import app as server  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def running():
    with TestClient(server.app, base_url=os.environ["PUBLIC_URL"]) as client:
        with server.pool.connection() as conn:
            conn.execute("TRUNCATE users CASCADE")
        yield client
