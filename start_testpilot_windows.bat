@echo off
setlocal
cd /d "%~dp0"

echo ==========================================
echo           TESTPILOT AI STARTUP
echo ==========================================

where python >nul 2>nul
if errorlevel 1 (
  echo Python was not found. Install Python 3.10+ and add it to PATH.
  pause
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo npm was not found. Install Node.js 20.19+ and restart this window.
  pause
  exit /b 1
)

if not exist "backend\.env" (
  copy "backend\.env.example" "backend\.env" >nul
  echo Created backend\.env. Add your Gemini API key there to enable AI features.
)

if not exist "backend\.venv\Scripts\python.exe" (
  echo Creating Python virtual environment...
  python -m venv backend\.venv
  if errorlevel 1 goto fail
)

echo Installing backend dependencies...
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
if errorlevel 1 goto fail

echo Installing frontend dependencies...
cd frontend
call npm ci
if errorlevel 1 goto fail

echo Building frontend...
call npm run build
if errorlevel 1 goto fail
cd ..

echo Starting TestPilot AI at http://127.0.0.1:8000 ...
backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
exit /b 0

:fail
echo.
echo Startup stopped because a dependency installation or build step failed.
echo Check the error above, internet connection, Python and Node.js versions.
pause
exit /b 1
