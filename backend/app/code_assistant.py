"""Optional Gemini-powered code repair router for TestPilot AI."""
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
    prefix="/api/code-assistant",
    tags=["AI Code Assistant"],
    dependencies=[Depends(get_current_user)],
)
MAX_CODE_CHARS = 100_000
ALLOWED_EXTENSIONS = {".py", ".java", ".js", ".jsx", ".ts", ".tsx", ".c", ".cpp", ".h", ".hpp", ".cs", ".go", ".rs", ".php", ".rb", ".kt", ".swift", ".sql"}

class ChatRequest(BaseModel):
    filename: str = Field(default="uploaded_code.txt", max_length=255)
    language: str = Field(default="text", max_length=40)
    code: str = Field(min_length=1, max_length=MAX_CODE_CHARS)
    detected_errors: list[Any] = Field(default_factory=list, max_length=200)
    messages: list[dict[str, Any]] = Field(default_factory=list, max_length=30)
    message: str = Field(default="Fix all errors in my code", max_length=4000)


def _extract_json(text: str) -> dict:
    text = text.strip()
    text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text, flags=re.I)
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", text, flags=re.S)
        if not match:
            raise ValueError("The AI response was not valid JSON")
        return json.loads(match.group(0))


def _validate_source(filename: str, source: str) -> dict:
    ext = Path(filename).suffix.lower()
    result = {"checked": False, "passed": None, "method": "Not available", "details": "No compiler or validator was run."}
    if ext == ".py":
        try:
            ast.parse(source)
            return {"checked": True, "passed": True, "method": "Python AST syntax parse", "details": "Python syntax parsing passed. Runtime behavior and dependencies were not tested."}
        except SyntaxError as exc:
            return {"checked": True, "passed": False, "method": "Python AST syntax parse", "details": f"Line {exc.lineno}: {exc.msg}"}
    if ext == ".java" and shutil.which("javac"):
        with tempfile.TemporaryDirectory(prefix="testpilot-validate-") as temp:
            path = Path(temp) / Path(filename).name
            path.write_text(source, encoding="utf-8")
            proc = subprocess.run(["javac", "-proc:none", str(path)], capture_output=True, text=True, timeout=12, cwd=temp)
            return {"checked": True, "passed": proc.returncode == 0, "method": "javac compilation", "details": (proc.stderr or "Compilation passed. Runtime behavior was not tested.")[:3000]}
    if ext == ".java":
        return {**result, "details": "javac is not installed; Java compilation was not checked."}
    return {**result, "details": "No safe syntax validator is configured for this language; execution was not attempted."}


@router.post("/chat")
def code_assistant_chat(req: ChatRequest):
    ext = Path(req.filename).suffix.lower()
    if ext and ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=415, detail=f"Unsupported code file extension: {ext}")
    api_key = (os.getenv("GEMINI_API_KEY") or "").strip()
    if not api_key or api_key.lower().startswith("your_"):
        raise HTTPException(status_code=503, detail="AI assistant is not configured with a real GEMINI_API_KEY. Replace the placeholder in backend/.env and restart the server.")
    try:
        from google import genai
    except ImportError:
        raise HTTPException(status_code=503, detail="Gemini SDK is missing. Install backend requirements.txt and restart the server.")

    history = "\n".join(f"{m.get('role','user')}: {m.get('content','')[:3000]}" for m in req.messages[-12:])
    prompt = f'''You are TestPilot AI, a careful senior software debugging assistant.
Return ONLY one valid JSON object with keys: answer (string), corrected_code (string or null), summary (array of strings), issues (array of objects with line, title, explanation, severity), needs_clarification (boolean).
When asked to fix code, return the COMPLETE source file in corrected_code, including unchanged parts, imports, classes and functions. Never use placeholders or omit sections. Preserve intended behavior and make the smallest safe changes. Do not invent APIs, files, dependencies or requirements. If intended behavior is ambiguous and a major logic change is needed, set needs_clarification=true, explain the ambiguity in answer, and set corrected_code=null. Separate confirmed fixes from optional suggestions. If no code change is requested, corrected_code may be null. Do not claim runtime verification.

Filename: {req.filename}
Language: {req.language}
Existing TestPilot analysis findings (suspiciousness hints, not confirmed bugs; may be empty): {json.dumps(req.detected_errors, ensure_ascii=False)[:12000]}
Conversation so far:
{history}
Current user request: {req.message}

COMPLETE SOURCE CODE:
{req.code}'''
    try:
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(model=os.getenv("GEMINI_MODEL", "gemini-2.5-flash"), contents=prompt)
        data = _extract_json(response.text or "")
        corrected = data.get("corrected_code")
        validation = _validate_source(req.filename, corrected) if isinstance(corrected, str) and corrected.strip() else None
        return {
            "answer": str(data.get("answer", "Analysis complete.")),
            "corrected_code": corrected,
            "summary": data.get("summary", []),
            "issues": data.get("issues", []),
            "needs_clarification": bool(data.get("needs_clarification", False)),
            "validation": validation,
            "execution_tested": False,
            "notice": "Code execution was not performed. Syntax validation, when available, does not prove runtime correctness. Review changes before replacing your source file."
        }
    except HTTPException:
        raise
    except Exception as exc:
        error_message = str(exc)
        if "api_key_invalid" in error_message.lower() or "api key not valid" in error_message.lower():
            raise HTTPException(status_code=503, detail="Gemini rejected the configured API key. Add a valid key to backend/.env and restart FastAPI.") from exc
        raise HTTPException(status_code=502, detail=f"AI code assistant request failed: {str(exc)[:500]}") from exc
