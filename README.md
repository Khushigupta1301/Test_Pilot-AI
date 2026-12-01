# TestPilot AI
**Predictive Software Testing & Automated Bug Localization** — academic mini-project prototype.

## Run the whole project on one localhost URL (Windows / VS Code)
You do **not** need `start.bat` or pytest to run the app. Use one VS Code terminal and run the commands below in order.

### 1. Build the frontend (first time, or after frontend changes)
Open the terminal in the `TestPilot_AI` project folder:

```powershell
cd frontend
npm install
npm run build
cd ..
```

### 2. Install and start the backend
Continue in the same terminal, still in the `TestPilot_AI` folder:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

If you get an error saying `.venv` already exists, that is okay; continue with the pip install command. The last command keeps the server running. Keep this terminal open.

### 3. Open the app
- App: http://127.0.0.1:8000
- API docs: http://127.0.0.1:8000/docs

The React frontend is built into `frontend/dist` and served by FastAPI, so both frontend and API use the **same URL**. You do not need to run Vite in a second terminal.

### If something fails
- `npm` not recognized: install Node.js 20.19+ and restart VS Code.
- `python` not recognized: install Python 3.10+ and enable “Add Python to PATH”.
- Port 8000 already in use: stop the other server or close the terminal running it.
- To stop the app: press `Ctrl+C` in the terminal.
- `pytest` is only for running automated tests; it is **not required** to launch the app.

## Implemented in this version
- React dashboard with risk overview, analysis history, test recommendations and JSON report export.
- FastAPI backend and SQLite persistence.
- Demo-analysis endpoint using a transparent baseline: a small Random Forest trained on synthetic teaching data when scikit-learn is available, with deterministic fallback. This is not a validated production model.
- ZIP-to-ZIP Java source comparison: upload a base and target project ZIP, calculate changed Java files/line counts, and create a best-effort changed-method summary.
- Conservative test-suite recommendation from Java test files discovered in the target archive when real coverage is not available.
- Ochiai suspiciousness calculation utilities and unit tests.
- Bundled Maven/JUnit sample project for future integration.

## Important scope notes
The ZIP comparison reads Java source files without extracting the archive and does not execute uploaded code. Method-name extraction is heuristic, not a full JavaParser AST analysis. Test recommendations are not test executions. The prototype does not collect real JUnit outcomes, test-level coverage, or evidence-backed suspicious locations. The built-in demo uses illustrative test outcomes and synthetic inputs. Risk scores are not calibrated probabilities. Git URL ingestion, base/target commit resolution, Docker isolation, PostgreSQL, authentication, Gemini explanations and Defects4J benchmarking remain future work.

## API endpoints
- `GET /api/health`
- `GET /api/dashboard`
- `POST /api/analyze/demo`
- `POST /api/analyze/compare` — multipart fields `base_archive`, `target_archive`, optional `project_name`
- `GET /api/analyses`
- `GET /api/analyses/{analysis_id}`
- `GET /api/analyses/{analysis_id}/report`
