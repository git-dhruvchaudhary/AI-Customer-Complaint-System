"""
Smoke test for the FastAPI app itself. Uses the real app object -- the
startup event's DB check is wrapped in try/except in main.py, so this
passes even without a MySQL server running.
"""

from fastapi.testclient import TestClient


def test_health_check_returns_ok():
    from main import app

    with TestClient(app) as client:
        response = client.get("/health")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["service"] == "ccms-backend"
