from datetime import datetime, timezone
from pathlib import Path
from difflib import unified_diff
import json
import os
import re
import sqlite3
import uuid
import zipfile
from io import BytesIO
from fastapi import Depends, FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from .algorithms import risk_features_to_score, prioritize_tests, localize
from .auth import get_current_user, init_auth_db, router as auth_router
from .code_assistant import router as code_assistant_router
from .code_optimizer import router as code_optimizer_router

DB_PATH = Path(__file__).resolve().parent.parent / "testpilot.db"
app = FastAPI(title="TestPilot AI API", version="0.1.0",
              description="Student MVP for predictive testing and bug localization.")
DEFAULT_CORS_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173,https://test-pilot-ai-beta.vercel.app"
CORS_ORIGINS = [o.strip().rstrip("/") for o in os.getenv("CORS_ORIGINS", DEFAULT_CORS_ORIGINS).split(",") if o.strip()]
app.add_middleware(CORSMiddleware, allow_origins=CORS_ORIGINS,
                   allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

def connect():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with connect() as con:
        con.execute("""CREATE TABLE IF NOT EXISTS analyses (
            id TEXT PRIMARY KEY, created_at TEXT NOT NULL, status TEXT NOT NULL,
            project_name TEXT NOT NULL, result_json TEXT NOT NULL, user_id TEXT)""")
        columns = {row["name"] for row in con.execute("PRAGMA table_info(analyses)")}
        if "user_id" not in columns:
            con.execute("ALTER TABLE analyses ADD COLUMN user_id TEXT")
init_db()
init_auth_db()
app.include_router(auth_router)
app.include_router(code_assistant_router)
app.include_router(code_optimizer_router)

class DemoRequest(BaseModel):
    project_name: str = Field(default="Sample Java Project", min_length=1, max_length=120)
    changed_lines: int = Field(default=42, ge=0, le=100000)
    changed_methods: int = Field(default=5, ge=0, le=10000)
    complexity: int = Field(default=7, ge=0, le=10000)
    historical_failure_rate: float = Field(default=0.22, ge=0, le=1)
    dependency_impact: float = Field(default=0.45, ge=0, le=1)
    coverage_available: bool = True

def build_demo_result(req: DemoRequest):
    features = {
        "changed_lines": req.changed_lines, "changed_methods": req.changed_methods,
        "complexity": req.complexity, "historical_failure_rate": req.historical_failure_rate,
        "dependency_impact": req.dependency_impact,
    }
    risk, band, model_source = risk_features_to_score(features)
    tests = [
        {"test_name": "PaymentServiceTest.testRefund", "changed_code_coverage": 0.91, "historical_failures": 3, "duration_seconds": 2.4, "outcome": "FAIL"},
        {"test_name": "OrderServiceTest.testCreateOrder", "changed_code_coverage": 0.82, "historical_failures": 2, "duration_seconds": 1.8, "outcome": "PASS"},
        {"test_name": "InventoryServiceTest.testReserveStock", "changed_code_coverage": 0.73, "historical_failures": 1, "duration_seconds": 1.2, "outcome": "PASS"},
        {"test_name": "UserServiceTest.testProfile", "changed_code_coverage": 0.24, "historical_failures": 0, "duration_seconds": 0.8, "outcome": "PASS"},
        {"test_name": "NotificationServiceTest.testEmail", "changed_code_coverage": 0.12, "historical_failures": 0, "duration_seconds": 3.1, "outcome": "PASS"},
    ]
    ranked_tests = prioritize_tests(tests, req.coverage_available)
    locations = localize([
        {"location": "src/main/java/demo/PaymentService.java:42", "method": "calculateRefund", "ef": 3, "ep": 1, "nf": 2, "evidence": "Executed by failing and passing tests"},
        {"location": "src/main/java/demo/OrderService.java:27", "method": "createOrder", "ef": 2, "ep": 2, "nf": 1, "evidence": "Shared execution with failing tests"},
        {"location": "src/main/java/demo/InventoryService.java:19", "method": "reserveStock", "ef": 1, "ep": 3, "nf": 2, "evidence": "Limited failing-test coverage"},
        {"location": "src/main/java/demo/UserService.java:15", "method": "getProfile", "ef": 0, "ep": 4, "nf": 3, "evidence": "No failing tests executed this location"},
    ])
    passed = sum(1 for t in ranked_tests if t["outcome"] == "PASS")
    failed = sum(1 for t in ranked_tests if t["outcome"] == "FAIL")
    return {
        "project_name": req.project_name,
        "status": "completed",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "revision": "DEMO-REVISION-NOT-A-REAL-COMMIT",
        "demo_notice": "Demonstration data only. No repository was cloned and no real Java tests were executed.",
        "risk": {"score": risk, "band": band, "model": model_source, "features": features},
        "summary": {"changed_files": 4, "changed_methods": req.changed_methods,
                    "tests_recommended": len(ranked_tests), "tests_passed": passed, "tests_failed": failed,
                    "coverage_available": req.coverage_available,
                    "test_selection_mode": "coverage-aware" if req.coverage_available else "conservative full-suite fallback"},
        "tests": ranked_tests,
        "localization": locations,
        "next_steps": [
            "Connect a real Git repository and pin base/target commit SHAs.",
            "Collect actual JUnit outcomes and JaCoCo test-level coverage.",
            "Validate model quality on a held-out Defects4J subset."
        ]
    }

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "TestPilot AI API", "version": "0.1.0"}

@app.get("/api/dashboard")
def dashboard(user: dict[str, str] = Depends(get_current_user)):
    with connect() as con:
        rows = con.execute(
            """SELECT id, created_at, status, project_name FROM analyses
               WHERE user_id = ? ORDER BY created_at DESC LIMIT 10""",
            (user["id"],),
        ).fetchall()
    return {"service": "TestPilot AI", "recent_analyses": [dict(r) for r in rows],
            "supported_scope": "Java ZIP source comparison; tests are not executed",
            "primary_workflow": "java_zip_comparison",
            "demo_analysis_available": True}

@app.post("/api/analyze/demo")
def analyze_demo(req: DemoRequest, user: dict[str, str] = Depends(get_current_user)):
    result = build_demo_result(req)
    analysis_id = str(uuid.uuid4())
    result["analysis_id"] = analysis_id
    with connect() as con:
        con.execute(
            """INSERT INTO analyses (id, created_at, status, project_name, result_json, user_id)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (analysis_id, result["created_at"], result["status"], req.project_name, json.dumps(result), user["id"]),
        )
    return result

@app.get("/api/analyses")
def list_analyses(user: dict[str, str] = Depends(get_current_user)):
    with connect() as con:
        rows = con.execute(
            """SELECT id, created_at, status, project_name FROM analyses
               WHERE user_id = ? ORDER BY created_at DESC""",
            (user["id"],),
        ).fetchall()
    return {"items": [dict(r) for r in rows]}

@app.get("/api/analyses/{analysis_id}")
def get_analysis(analysis_id: str, user: dict[str, str] = Depends(get_current_user)):
    with connect() as con:
        row = con.execute(
            "SELECT result_json FROM analyses WHERE id = ? AND user_id = ?",
            (analysis_id, user["id"]),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return json.loads(row["result_json"])

@app.get("/api/analyses/{analysis_id}/report")
def get_report(analysis_id: str, user: dict[str, str] = Depends(get_current_user)):
    with connect() as con:
        row = con.execute(
            "SELECT result_json FROM analyses WHERE id = ? AND user_id = ?",
            (analysis_id, user["id"]),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return json.loads(row["result_json"])



MAX_ARCHIVE_BYTES = 25 * 1024 * 1024
MAX_ARCHIVE_FILES = 5000
MAX_SOURCE_BYTES = 2 * 1024 * 1024

def read_java_archive(upload: UploadFile, raw: bytes) -> dict[str, str]:
    """Read Java source files from an uploaded ZIP without extracting or executing it."""
    if len(raw) > MAX_ARCHIVE_BYTES:
        raise HTTPException(status_code=413, detail="Each ZIP must be 25 MB or smaller.")
    try:
        archive = zipfile.ZipFile(BytesIO(raw))
    except zipfile.BadZipFile:
        raise HTTPException(status_code=400, detail=f"{upload.filename or 'Upload'} is not a valid ZIP archive.")
    infos = archive.infolist()
    if len(infos) > MAX_ARCHIVE_FILES:
        raise HTTPException(status_code=413, detail="ZIP contains too many entries (maximum 5,000).")
    java_files = {}
    total = 0
    for info in infos:
        if info.is_dir():
            continue
        # Do not extract paths; only read Java source files from archive bytes.
        if info.file_size > MAX_SOURCE_BYTES:
            continue
        if info.filename.lower().endswith(".java") and not info.filename.startswith("/") and ".." not in Path(info.filename).parts:
            total += info.file_size
            if total > 30 * 1024 * 1024:
                raise HTTPException(status_code=413, detail="Combined Java source content exceeds 30 MB.")
            try:
                java_files[info.filename] = archive.read(info).decode("utf-8", errors="replace")
            except (RuntimeError, zipfile.BadZipFile):
                continue
    if not java_files:
        raise HTTPException(status_code=400, detail=f"No readable .java files found in {upload.filename or 'ZIP'}.")
    return java_files

def changed_method_names(diff_text: str) -> list[str]:
    """Best-effort Java method/constructor names near changed diff lines; not a full parser."""
    names = set()
    for line in diff_text.splitlines():
        if line.startswith(("+", "-")) and not line.startswith(("+++", "---")):
            match = re.search(r'\b([A-Za-z_$][\w$]*)\s*\([^;]*\)\s*(?:throws\s+[\w.,\s]+)?\s*\{?', line[1:])
            if match and match.group(1) not in {"if", "for", "while", "switch", "catch", "return", "new"}:
                names.add(match.group(1))
    return sorted(names)

@app.post("/api/analyze/compare")
async def analyze_compare(
    base_archive: UploadFile = File(...),
    target_archive: UploadFile = File(...),
    project_name: str = Form(default="Uploaded Java Project"),
    user: dict[str, str] = Depends(get_current_user),
):
    """Compare two Java project ZIP snapshots; never executes uploaded code."""
    base_bytes = await base_archive.read()
    target_bytes = await target_archive.read()
    before = read_java_archive(base_archive, base_bytes)
    after = read_java_archive(target_archive, target_bytes)
    changed_paths = sorted(path for path in set(before) | set(after) if before.get(path) != after.get(path))
    diff_chunks = []
    changed_lines = 0
    changed_method_set = set()
    changed_details = []
    for path in changed_paths:
        old = before.get(path, "")
        new = after.get(path, "")
        diff = list(unified_diff(old.splitlines(), new.splitlines(), fromfile=path, tofile=path, lineterm=""))
        diff_chunks.extend(diff)
        additions = sum(1 for line in diff if line.startswith("+") and not line.startswith("+++"))
        deletions = sum(1 for line in diff if line.startswith("-") and not line.startswith("---"))
        changed_lines += additions + deletions
        methods = changed_method_names("\n".join(diff))
        changed_method_set.update(methods)
        changed_details.append({"file": path, "change_type": "added" if path not in before else "deleted" if path not in after else "modified",
                                "added_lines": additions, "deleted_lines": deletions, "methods": methods})
    tests = []
    for path, source in after.items():
        if ("/test/" in path.replace("\\", "/").lower() or path.lower().endswith("test.java") or "test" in Path(path).name.lower()):
            class_match = re.search(r'\bclass\s+([A-Za-z_$][\w$]*)', source)
            tests.append({"test_name": class_match.group(1) if class_match else Path(path).stem,
                          "source_file": path, "changed_code_coverage": 0.0, "historical_failures": 0,
                          "duration_seconds": 1.0, "outcome": "NOT_RUN"})
    features = {"changed_lines": changed_lines, "changed_methods": len(changed_method_set),
                "complexity": min(100, len(changed_method_set) + len(changed_paths)),
                "historical_failure_rate": 0.0, "dependency_impact": min(1.0, len(changed_paths) / max(1, len(after)))}
    risk, band, model_source = risk_features_to_score(features)
    ranked_tests = prioritize_tests(tests, coverage_available=False)
    result = {
        "analysis_id": str(uuid.uuid4()), "project_name": (project_name or "Uploaded Java Project")[:120],
        "status": "completed", "created_at": datetime.now(timezone.utc).isoformat(),
        "revision": "ZIP-COMPARISON-NO-GIT-SHA",
        "demo_notice": "Real source diff from the two uploaded ZIP snapshots. No code was executed. Test outcomes and coverage were not collected; test list is a conservative recommendation, not an execution result.",
        "analysis_mode": "uploaded_java_zip_comparison",
        "risk": {"score": risk, "band": band, "model": model_source, "features": features},
        "summary": {"changed_files": len(changed_paths), "changed_methods": len(changed_method_set),
                    "tests_recommended": len(ranked_tests), "tests_passed": 0, "tests_failed": 0,
                    "tests_not_run": len(ranked_tests), "coverage_available": False,
                    "test_selection_mode": "conservative full-suite fallback"},
        "changed_files": changed_details, "diff_preview": "\n".join(diff_chunks)[:20000],
        "tests": ranked_tests, "localization": [],
        "next_steps": ["Run the project's tests in an isolated container to collect real outcomes.",
                       "Collect JaCoCo coverage before attempting spectrum-based fault localization.",
                       "Provide Git commit SHAs and historical data for reproducible risk evaluation."]
    }
    with connect() as con:
        con.execute(
            """INSERT INTO analyses (id, created_at, status, project_name, result_json, user_id)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (
                result["analysis_id"], result["created_at"], result["status"],
                result["project_name"], json.dumps(result), user["id"],
            ),
        )
    return result

frontend_dist = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if frontend_dist.exists():
    app.mount("/", StaticFiles(directory=frontend_dist, html=True), name="frontend")
