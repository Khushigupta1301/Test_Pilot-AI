"""Compatibility entry point for running Uvicorn from the backend directory.

Run: python -m uvicorn main:app --reload
The application implementation lives in app/main.py.
"""
from app.main import app  # noqa: F401
