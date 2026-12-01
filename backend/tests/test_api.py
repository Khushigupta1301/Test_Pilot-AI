from io import BytesIO
from zipfile import ZipFile
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def make_zip(files):
    stream = BytesIO()
    with ZipFile(stream, "w") as archive:
        for name, content in files.items():
            archive.writestr(name, content)
    return stream.getvalue()

def test_health_endpoint():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"

def test_compare_java_archives_reports_real_diff_without_running_tests():
    before = make_zip({
        "src/main/java/demo/PaymentService.java": "package demo; public class PaymentService { public int refund(int x) { return x; } }",
        "src/test/java/demo/PaymentServiceTest.java": "package demo; class PaymentServiceTest {}",
    })
    after = make_zip({
        "src/main/java/demo/PaymentService.java": "package demo; public class PaymentService { public int refund(int x) { return x - 1; } }",
        "src/test/java/demo/PaymentServiceTest.java": "package demo; class PaymentServiceTest {}",
    })
    response = client.post("/api/analyze/compare", files={
        "base_archive": ("base.zip", before, "application/zip"),
        "target_archive": ("target.zip", after, "application/zip"),
    }, data={"project_name": "API test project"})
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["summary"]["changed_files"] == 1
    assert result["summary"]["tests_not_run"] == 1
    assert result["tests"][0]["outcome"] == "NOT_RUN"
    assert "No code was executed" in result["demo_notice"]

def test_compare_rejects_non_zip_uploads():
    response = client.post("/api/analyze/compare", files={
        "base_archive": ("base.zip", b"not a zip", "application/zip"),
        "target_archive": ("target.zip", b"not a zip", "application/zip"),
    })
    assert response.status_code == 400
