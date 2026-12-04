import uuid

import pytest
from fastapi.testclient import TestClient

from app import auth, main
from app.main import app


@pytest.fixture(autouse=True)
def isolate_database(tmp_path, monkeypatch):
    database_path = tmp_path / "testpilot.db"
    monkeypatch.setattr(main, "DB_PATH", database_path)
    monkeypatch.setattr(auth, "DB_PATH", database_path)
    main.init_db()
    auth.init_auth_db()


@pytest.fixture
def auth_client():
    with TestClient(app) as client:
        response = client.post("/api/auth/signup", json={
            "email": f"test-{uuid.uuid4().hex}@example.test",
            "password": "test-password-123",
        })
        assert response.status_code == 201, response.text
        yield client
