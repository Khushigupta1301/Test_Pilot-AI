# TestPilot AI

**Predictive Software Testing, Bug Localization, AI Code Repair & AI Code Optimization** — an academic prototype.

## Requirements

- Windows 10/11 or macOS/Linux
- Python 3.10+
- Node.js 20.19+ (recommended) and npm
- A Gemini API key for the AI Code Assistant and AI Code Optimizer
- Java JDK only if you want the optional `javac` syntax/compile check for Java files

## 1. Configure the Gemini API key

From the project root, copy `backend/.env.example` to `backend/.env` and replace the placeholder:

```env
GEMINI_API_KEY=your_real_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
```

Keep `.env` private. Do not commit or share your real API key. The non-AI dashboard and demo analysis can run without a Gemini key; AI endpoints return a clear configuration error until the key is set.

If an AI request reports `API_KEY_INVALID`, replace the example value with an active Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey), save `backend/.env`, and restart FastAPI. Do not paste the key into chat or screenshots.

## 2. Start the complete app (Windows)

From the project root, the one-click launcher installs dependencies, builds the integrated frontend, and starts FastAPI:

```powershell
.\start_testpilot_windows.bat
```

Keep the terminal open, then open http://127.0.0.1:8000. The rich analysis dashboard and the existing sign-in, demo, AI Assistant, and AI Optimizer features are all available from the integrated frontend.

## 3. Build the frontend manually

Open PowerShell in the project root:

```powershell
cd frontend
npm ci
npm run build
cd ..
```

The build creates `frontend/dist`. FastAPI serves this built frontend from the same local origin as the API.

## 4. Install and start the backend manually

From the project root, open PowerShell and run:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

**Important:** The FastAPI implementation is in `backend/app/main.py`. The `backend/main.py` file in this package is a small compatibility entry point, so `main:app` works when your terminal is inside `backend`. You can also run `python -m uvicorn app.main:app --reload` from inside `backend`. Do not use `uvicorn app:app`—`app` is a package folder, not the ASGI module.

If `.venv` already exists, do not recreate it; run the pip install command. Keep the terminal open.

Open:

- App: http://127.0.0.1:8000
- API documentation: http://127.0.0.1:8000/docs
- Health check: http://127.0.0.1:8000/api/health

## Accounts and analysis workflow

The main workflow is **Code changes**: sign up or sign in, then compare two Java project ZIP snapshots. Each account sees only its own analysis history. Local accounts use scrypt-hashed passwords and an HTTP-only session cookie; account data is stored in the local SQLite database. This prototype does not include email verification, password reset, or external identity providers.

The **Overview** page retains a clearly labeled synthetic demo. Its example scores and test outcomes are not measurements from your repository. ZIP comparison reports source diffs but does not execute uploaded code or collect real test outcomes or coverage.

### Frontend development mode (optional)

Use two terminals. Start the backend as above, then in a second terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Open the Vite URL shown in the terminal (normally http://localhost:5173). Vite proxies `/api` requests to the backend on port 8000.

## 5. Run automated backend tests

```powershell
cd backend
python -m pip install -r requirements-dev.txt
python -m pytest -q
```

The tests cover baseline algorithms, health/demo/ZIP comparison endpoints, AI endpoint configuration errors, code syntax validation, and a mocked optimizer response. The mocked AI test verifies application integration without making a billable external Gemini request.

## 6. Deploy on Render

Merge the deployment files to `main`, then create a Render Blueprint from this repository. Render uses the root `Dockerfile` to build the Vite frontend and run FastAPI; the health check is `/api/health`.

Set `GEMINI_API_KEY` in Render's environment settings to enable the AI Assistant and Optimizer. Never commit the key. The free service uses an ephemeral filesystem, so SQLite accounts and analysis data can be lost when the service restarts or redeploys. Use persistent storage or migrate to a managed database before relying on stored data.

## Included modules

- **Integrated frontend:** the rich dashboard, project comparison, results, risk analysis, recommendations, history, reports and settings are combined with the existing authenticated workspace, demo workflow, AI Code Assistant and AI Code Optimizer. The original workspace remains available from the navigation.

- **Analysis views:** Overview dashboard, dedicated test-priority table with search/outcome filters, and ranked bug-localization evidence. Demo findings are explicitly marked illustrative; source ZIP comparisons do not run tests or collect coverage.
- **Code changes:** compares two Java project ZIP snapshots and reports source changes. It reads Java files from ZIP bytes without extracting or executing uploaded source.
- **Code changes:** compares two Java project ZIP snapshots and reports source changes. It reads Java files from ZIP bytes without extracting or executing uploaded source.
- **AI Code Assistant:** Gemini-backed source analysis, correction, explanations and conversational follow-ups.
- **AI Code Optimizer:** Gemini-backed complete-file optimization, optimization explanations, AI-provided complexity estimates, Python syntax parsing and optional Java compilation when a JDK is installed.

## AI optimizer safety and limits

- Uploaded source is sent to the configured Gemini API for analysis.
- This backend does **not** execute uploaded code.
- Complexity values are static AI estimates, not benchmark measurements.
- No runtime speed or memory improvement is claimed; runtime benchmarking and output-equivalence testing are not implemented.
- Python validation checks syntax only. Java validation uses `javac` if available. Other languages are explicitly reported as not locally validated.
- Syntax validity does not prove that optimized code preserves behavior. Review changes and run your own tests before adopting them.

## API endpoints

- `GET /api/health`
- `POST /api/auth/signup`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/dashboard`
- `POST /api/analyze/demo`
- `POST /api/analyze/compare` — multipart fields `base_archive`, `target_archive`, optional `project_name`
- `GET /api/analyses`
- `GET /api/analyses/{analysis_id}`
- `GET /api/analyses/{analysis_id}/report`
- `POST /api/code-assistant/chat`
- `POST /api/code-optimizer/analyze`

## Troubleshooting

- `npm` not recognized: install Node.js and restart VS Code.
- `python` not recognized: install Python and enable “Add Python to PATH”.
- AI endpoint returns 503: check `backend/.env`, the API key, and that you restarted FastAPI after changing `.env`.
- Port 8000 is occupied: stop the other process or use another port and update the Vite proxy accordingly.
- If the app opens as a blank page, verify that `frontend/dist` exists and was built successfully before starting FastAPI.
