"""Shared test fixtures: authenticated client headers via dev-login."""
import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


@pytest.fixture(scope="session")
def auth_headers():
    """Authorization headers for an authenticated dev user."""
    res = client.post("/api/auth/dev-login")
    assert res.status_code == 200, f"dev-login failed: {res.text}"
    token = res.json()["token"]
    return {"Authorization": f"Bearer {token}"}
