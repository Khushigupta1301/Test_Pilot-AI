import json
import sys
import types

import pytest

from app.code_optimizer import _validate_source as validate_optimizer
from app.code_assistant import _validate_source as validate_assistant


def test_optimizer_python_syntax_validation_passes():
    result = validate_optimizer("sample.py", "def add(a, b):\n    return a + b\n")
    assert result["checked"] is True
    assert result["passed"] is True


def test_optimizer_python_syntax_validation_reports_error():
    result = validate_optimizer("sample.py", "def add(:\n    return 1\n")
    assert result["checked"] is True
    assert result["passed"] is False
    assert "Line 1" in result["details"]


def test_optimizer_unknown_language_is_explicitly_unchecked():
    result = validate_optimizer("sample.rs", "fn main() {}")
    assert result["checked"] is False
    assert result["passed"] is None


def test_assistant_python_syntax_validation_passes():
    result = validate_assistant("sample.py", "print('hello')\n")
    assert result["checked"] is True
    assert result["passed"] is True


def test_optimizer_endpoint_returns_mocked_complete_optimization(monkeypatch, auth_client):
    monkeypatch.setenv("GEMINI_API_KEY", "unit-test-key")
    payload = {
        "answer": "Replaced repeated membership checks with a set.",
        "optimized_code": "items = {1, 2, 3}\nprint(2 in items)\n",
        "summary": ["Use a set for average O(1) membership checks."],
        "original_time_complexity": "O(n) per lookup",
        "optimized_time_complexity": "O(1) average per lookup",
        "original_space_complexity": "O(n)",
        "optimized_space_complexity": "O(n)",
        "optimizations": [{"title": "Use a set", "explanation": "Faster membership tests", "impact": "Time"}],
        "behavior_preservation": "Same membership result for this example.",
        "needs_clarification": False,
    }

    class FakeModels:
        def generate_content(self, **kwargs):
            return types.SimpleNamespace(text=json.dumps(payload))

    class FakeClient:
        def __init__(self, api_key):
            assert api_key == "unit-test-key"
            self.models = FakeModels()

    fake_genai = types.SimpleNamespace(Client=FakeClient)
    fake_google = types.ModuleType("google")
    fake_google.genai = fake_genai
    monkeypatch.setitem(sys.modules, "google", fake_google)

    response = auth_client.post("/api/code-optimizer/analyze", json={
        "filename": "sample.py", "language": "Python",
        "code": "items = [1, 2, 3]\nprint(2 in items)\n",
        "goal": "balanced", "messages": [], "message": "Optimize membership checks"
    })
    assert response.status_code == 200, response.text
    data = response.json()
    assert "optimized_code" in data
    assert "items = {1, 2, 3}" in data["optimized_code"]
    assert data["validation"]["passed"] is True
    assert data["runtime_benchmark"]["performed"] is False


def test_assistant_endpoint_requires_gemini_configuration(monkeypatch, auth_client):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    response = auth_client.post("/api/code-assistant/chat", json={
        "filename": "sample.py", "language": "Python", "code": "print('hi')",
        "detected_errors": [], "messages": [], "message": "Explain this code"
    })
    assert response.status_code == 503
    assert "GEMINI_API_KEY" in response.json()["detail"]


def test_assistant_endpoint_returns_mocked_complete_correction(monkeypatch, auth_client):
    monkeypatch.setenv("GEMINI_API_KEY", "unit-test-key")
    payload = {
        "answer": "Added a guard for division by zero.",
        "corrected_code": "def divide(a, b):\n    if b == 0:\n        raise ValueError('b cannot be zero')\n    return a / b\n",
        "summary": ["Added division-by-zero handling."],
        "issues": [{"line": 2, "title": "Zero division", "explanation": "The divisor may be zero.", "severity": "high"}],
        "needs_clarification": False,
    }

    class FakeModels:
        def generate_content(self, **kwargs):
            return types.SimpleNamespace(text=json.dumps(payload))

    class FakeClient:
        def __init__(self, api_key):
            assert api_key == "unit-test-key"
            self.models = FakeModels()

    fake_google = types.ModuleType("google")
    fake_google.genai = types.SimpleNamespace(Client=FakeClient)
    monkeypatch.setitem(sys.modules, "google", fake_google)

    response = auth_client.post("/api/code-assistant/chat", json={
        "filename": "sample.py", "language": "Python", "code": "def divide(a, b):\n    return a / b\n",
        "detected_errors": [], "messages": [], "message": "Fix division by zero"
    })
    assert response.status_code == 200, response.text
    data = response.json()
    assert "raise ValueError" in data["corrected_code"]
    assert data["validation"]["passed"] is True
    assert data["execution_tested"] is False


@pytest.mark.parametrize(("endpoint", "payload"), [
    ("/api/code-assistant/chat", {
        "filename": "sample.py", "language": "Python", "code": "print('hi')",
        "detected_errors": [], "messages": [], "message": "Explain this code",
    }),
    ("/api/code-optimizer/analyze", {
        "filename": "sample.py", "language": "Python", "code": "print('hi')",
        "goal": "balanced", "messages": [], "message": "Optimize this code",
    }),
])
def test_ai_endpoints_reject_example_api_key(monkeypatch, auth_client, endpoint, payload):
    monkeypatch.setenv("GEMINI_API_KEY", "your_gemini_api_key_here")

    response = auth_client.post(endpoint, json=payload)

    assert response.status_code == 503
    assert "GEMINI_API_KEY" in response.json()["detail"]
    assert "backend/.env" in response.json()["detail"]


@pytest.mark.parametrize(("endpoint", "payload"), [
    ("/api/code-assistant/chat", {
        "filename": "sample.py", "language": "Python", "code": "print('hi')",
        "detected_errors": [], "messages": [], "message": "Explain this code",
    }),
    ("/api/code-optimizer/analyze", {
        "filename": "sample.py", "language": "Python", "code": "print('hi')",
        "goal": "balanced", "messages": [], "message": "Optimize this code",
    }),
])
def test_ai_endpoints_report_invalid_gemini_key_actionably(monkeypatch, auth_client, endpoint, payload):
    monkeypatch.setenv("GEMINI_API_KEY", "unit-test-key")

    class FakeModels:
        def generate_content(self, **kwargs):
            raise RuntimeError("400 INVALID_ARGUMENT: API_KEY_INVALID: API key not valid.")

    class FakeClient:
        def __init__(self, api_key):
            assert api_key == "unit-test-key"
            self.models = FakeModels()

    fake_google = types.ModuleType("google")
    fake_google.genai = types.SimpleNamespace(Client=FakeClient)
    monkeypatch.setitem(sys.modules, "google", fake_google)

    response = auth_client.post(endpoint, json=payload)

    assert response.status_code == 503
    assert "Gemini rejected the configured API key" in response.json()["detail"]
