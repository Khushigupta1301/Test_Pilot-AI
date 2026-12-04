"""Gemini-powered source-code optimization API for TestPilot AI.

Uploaded code is analyzed as text only. This module never executes user code.
"""
from __future__ import annotations

import ast
import json
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from .auth import get_current_user

try:
    from dotenv import load_dotenv
    load_dotenv(Path(__file__).resolve().parents[1] / ".env")
except ImportError:
    pass

router = APIRouter(
    prefix="/api/code-optimizer",
    tags=["AI Code Optimization"],
    dependencies=[Depends(get_current_user)],
)
MAX_CODE_CHARS = 100_000
ALLOWED_EXTENSIONS = {
    ".py", ".java", ".js", ".jsx", ".ts", ".tsx", ".c", ".cpp", ".h", ".hpp",
    ".cs", ".go", ".rs", ".php", ".rb", ".kt", ".swift", ".sql"
}


class OptimizeRequest(BaseModel):
    filename: str = Field(default="uploaded_code.txt", max_length=255)
    language: str = Field(default="text", max_length=40)
    code: str = Field(min_length=1, max_length=MAX_CODE_CHARS)
    goal: str = Field(default="balanced", max_length=40)
    messages: list[dict[str, Any]] = Field(default_factory=list, max_length=30)
    message: str = Field(default="Optimize this code while preserving its behavior.", max_length=4000)


def _extract_json(raw: str) -> dict[str, Any]:
    text = (raw or "").strip()
    text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text, flags=re.I)
    try:
        value = json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", text, flags=re.S)
        if not match:
            raise ValueError("The AI response was not valid JSON")
        value = json.loads(match.group(0))
    if not isinstance(value, dict):
        raise ValueError("The AI response must be a JSON object")
    return value


def _validate_source(filename: str, source: str) -> dict[str, Any]:
    ext = Path(filename).suffix.lower()
    if ext == ".py":
        try:
            ast.parse(source)
            return {"checked": True, "passed": True, "method": "Python AST syntax parse",
                    "details": "Syntax parsing passed. Runtime behavior and output equivalence were not tested."}
        except SyntaxError as exc:
            return {"checked": True, "passed": False, "method": "Python AST syntax parse",
                    "details": f"Line {exc.lineno}: {exc.msg}. Runtime behavior was not tested."}
    if ext == ".java":
        javac = shutil.which("javac")
        if not javac:
            return {"checked": False, "passed": None, "method": "javac unavailable",
                    "details": "Install a JDK to enable Java compilation checks. Code was not executed."}
        with tempfile.TemporaryDirectory(prefix="testpilot-opt-validate-") as temp:
            path = Path(temp) / Path(filename).name
            path.write_text(source, encoding="utf-8")
            try:
                proc = subprocess.run([javac, "-proc:none", str(path)], capture_output=True,
                                      text=True, timeout=12, cwd=temp, check=False)
            except subprocess.TimeoutExpired:
                return {"checked": True, "passed": False, "method": "javac compilation",
                        "details": "Compilation timed out after 12 seconds."}
            return {"checked": True, "passed": proc.returncode == 0, "method": "javac compilation",
                    "details": (proc.stderr or "Compilation passed. Runtime behavior was not tested.")[:3000]}
    return {"checked": False, "passed": None, "method": "No configured validator",
            "details": f"No local syntax validator is configured for {ext or 'this file type'}. Code was not executed."}


@router.post("/analyze")
def optimize_code(req: OptimizeRequest):
    ext = Path(req.filename).suffix.lower()
    if ext and ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=415, detail=f"Unsupported code file extension: {ext}")
    api_key = (os.getenv("GEMINI_API_KEY") or "").strip()
    if not api_key or api_key.lower().startswith("your_"):
        raise HTTPException(status_code=503, detail="AI optimization is not configured with a real GEMINI_API_KEY. Replace the placeholder in backend/.env and restart the server.")
    try:
        from google import genai
    except ImportError as exc:
        raise HTTPException(status_code=503, detail="Gemini SDK is missing. Install backend requirements.txt and restart the server.") from exc

    history = "\n".join(
        f"{m.get('role', 'user')}: {str(m.get('content', ''))[:2500]}"
        for m in req.messages[-10:] if isinstance(m, dict)
    )
    prompt = f'''You are TestPilot AI's senior performance engineer. Analyze and optimize the supplied source code.
Return ONLY a valid JSON object with exactly these keys:
answer (string), optimized_code (string or null), summary (array of strings),
original_time_complexity (string), optimized_time_complexity (string),
original_space_complexity (string), optimized_space_complexity (string),
optimizations (array of objects with title, explanation, impact),
behavior_preservation (string), needs_clarification (boolean).

Rules:
- For an optimization request, return the COMPLETE source file in optimized_code, not snippets.
- Preserve observable behavior, inputs, outputs, side effects, public APIs and error handling. Prefer minimal, evidence-based changes.
- Never claim complexity improved unless the algorithmic change justifies it. If unchanged, say so.
- Complexity values must be asymptotic estimates with assumptions stated in answer or explanation. Use "Unknown" rather than guessing.
- Do not claim a runtime speedup or memory reduction without an actual benchmark. This application does not execute uploaded code.
- Do not remove features, imports, classes, functions, comments needed for context, or required dependencies.
- If a safe optimization requires assumptions about input size, data constraints, or intended behavior, set needs_clarification=true and optimized_code=null.
- If no meaningful safe optimization exists, return the original source unchanged and say so.
- Do not invent missing source code. Do not include markdown fences around JSON or source code.
- User follow-up requests may ask for readability, time complexity, space complexity, or a balanced approach. Follow the latest request while retaining the complete file.

Filename: {req.filename}
Language: {req.language}
Optimization goal: {req.goal}
Conversation:
{history}
Current request: {req.message}

COMPLETE SOURCE CODE:
{req.code}'''
    try:
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model=os.getenv("GEMINI_MODEL", "gemini-2.5-flash"), contents=prompt
        )
        data = _extract_json(response.text or "")
        optimized = data.get("optimized_code")
        if optimized is not None and not isinstance(optimized, str):
            raise ValueError("AI returned an invalid optimized_code value")
        if isinstance(optimized, str) and not optimized.strip():
            optimized = None
        validation = _validate_source(req.filename, optimized) if optimized else None
        return {
            "answer": str(data.get("answer", "Optimization analysis complete.")),
            "optimized_code": optimized,
            "summary": data.get("summary", []) if isinstance(data.get("summary", []), list) else [],
            "original_time_complexity": str(data.get("original_time_complexity", "Unknown")),
            "optimized_time_complexity": str(data.get("optimized_time_complexity", "Unknown")),
            "original_space_complexity": str(data.get("original_space_complexity", "Unknown")),
            "optimized_space_complexity": str(data.get("optimized_space_complexity", "Unknown")),
            "optimizations": data.get("optimizations", []) if isinstance(data.get("optimizations", []), list) else [],
            "behavior_preservation": str(data.get("behavior_preservation", "Not independently verified.")),
            "needs_clarification": bool(data.get("needs_clarification", False)),
            "validation": validation,
            "runtime_benchmark": {"performed": False, "reason": "Uploaded code is not executed by this service; runtime and memory improvements have not been measured."},
            "notice": "Complexity is an AI-provided static estimate. Syntax checks do not prove equivalent behavior. No runtime benchmark or output-equivalence test was performed. Review and test the optimized code before use."
        }
    except HTTPException:
        raise
    except Exception as exc:
        error_message = str(exc)
        if "api_key_invalid" in error_message.lower() or "api key not valid" in error_message.lower():
            raise HTTPException(status_code=503, detail="Gemini rejected the configured API key. Add a valid key to backend/.env and restart FastAPI.") from exc
        raise HTTPException(status_code=502, detail=f"AI optimization request failed: {str(exc)[:500]}") from exc
