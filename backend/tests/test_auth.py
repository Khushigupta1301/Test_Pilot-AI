import uuid

from fastapi.testclient import TestClient

from app.main import app


def credentials():
    return {
        "email": f"user-{uuid.uuid4().hex}@example.test",
        "password": "secure-test-password",
    }


def test_protected_apis_require_sign_in():
    with TestClient(app) as client:
        assert client.get("/api/analyses").status_code == 401
        assert client.get("/api/dashboard").status_code == 401
        assert client.post("/api/analyze/demo", json={}).status_code == 401
        assert client.post("/api/code-assistant/chat", json={}).status_code == 401
        assert client.post("/api/code-optimizer/analyze", json={}).status_code == 401


def test_signup_login_and_logout_manage_session_cookie():
    account = credentials()
    with TestClient(app) as client:
        signup = client.post("/api/auth/signup", json=account)
        assert signup.status_code == 201
        assert "httponly" in signup.headers["set-cookie"].lower()
        assert client.get("/api/auth/me").json()["email"] == account["email"]

        assert client.post("/api/auth/logout").status_code == 204
        assert client.get("/api/auth/me").status_code == 401

        login = client.post("/api/auth/login", json=account)
        assert login.status_code == 200
        assert client.get("/api/auth/me").json()["id"] == login.json()["id"]


def test_duplicate_accounts_and_invalid_password_are_rejected():
    account = credentials()
    with TestClient(app) as client:
        assert client.post("/api/auth/signup", json=account).status_code == 201
        duplicate = {**account, "email": account["email"].upper()}
        assert client.post("/api/auth/signup", json=duplicate).status_code == 409
        wrong_password = {**account, "password": "incorrect-password"}
        assert client.post("/api/auth/login", json=wrong_password).status_code == 401


def test_analysis_history_is_private_to_each_account():
    with TestClient(app) as owner, TestClient(app) as other:
        owner.post("/api/auth/signup", json=credentials())
        other.post("/api/auth/signup", json=credentials())

        created = owner.post("/api/analyze/demo", json={"project_name": "Private test"})
        assert created.status_code == 200
        analysis_id = created.json()["analysis_id"]

        assert [item["id"] for item in owner.get("/api/analyses").json()["items"]] == [analysis_id]
        assert other.get("/api/analyses").json()["items"] == []
        assert other.get(f"/api/analyses/{analysis_id}").status_code == 404
        assert other.get(f"/api/analyses/{analysis_id}/report").status_code == 404
