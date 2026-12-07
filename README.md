# TestPilot AI

**Predictive Software Testing, Automated Bug Localization, AI Code Repair, and AI Code Optimization**

TestPilot AI is an academic software-engineering prototype that helps developers inspect code changes, identify potentially risky areas, understand source-code issues, and get AI-assisted suggestions for correcting and optimizing code.

> **Project scope:** TestPilot AI provides source-code comparison and AI-assisted analysis. It does not currently execute uploaded programs, run a real test suite, or measure runtime test coverage. Dashboard demo results are synthetic and are labelled as illustrative.

## Key Features

- **Code-change analysis:** Upload two Java project ZIP snapshots (a baseline version and an updated version) to compare source files and view detected changes.
- **Bug-localization evidence:** View ranked evidence and analysis views that help highlight areas that may need attention.
- **Test-priority dashboard:** Review test-priority information using search and outcome filters.
- **AI Code Assistant:** Ask questions about source code, request explanations, and receive AI-assisted code corrections and conversational follow-ups.
- **AI Code Optimizer:** Submit a complete source file for AI-suggested optimization, review the explanation and AI-estimated complexity, and perform supported syntax/compile checks.
- **User accounts and history:** Sign up or sign in and view the analysis history associated with the local account.
- **Reports and recommendations:** Review analysis results, risk information, recommendations, and reports through the integrated frontend.

## Technology Used

| Layer / Purpose | Technology |
|---|---|
| Frontend | React with Vite |
| Backend API | Python with FastAPI |
| AI assistance | Google Gemini API (`gemini-2.5-flash` by default) |
| Local account and analysis storage | SQLite |
| Password protection | scrypt password hashing |
| Session handling | HTTP-only session cookie |
| Optional Java validation | Java JDK / `javac` |
| Python validation | Python syntax parsing |

## Requirements

- Windows 10/11, macOS, or Linux
- Python 3.10 or later
- Node.js 20.19 or later (recommended) and npm
- A Gemini API key for the AI Code Assistant and AI Code Optimizer
- Java JDK only if you want to use the optional Java compile check

## Setup

### 1. Configure the Gemini API key

From the project root, copy `backend/.env.example` to `backend/.env`. Open `backend/.env` and replace the placeholder with your own key:

```env
GEMINI_API_KEY=your_real_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
```

Get an API key from [Google AI Studio](https://aistudio.google.com/app/apikey).

Keep the `.env` file private. Never commit, publish, or share your real API key. Do not paste it into chat messages, screenshots, or public repositories.

The dashboard and demo analysis can run without a Gemini key. AI features require a valid key and will report a configuration error if it is missing or invalid. After changing the key, restart the backend.

### 2. Run the complete application on Windows

From the project root, run:

```powershell
.\start_testpilot_windows.bat
```

The launcher installs the required dependencies, builds the frontend, and starts the FastAPI backend.

Keep the terminal open and visit:

- **Application:** http://127.0.0.1:8000
- **API documentation:** http://127.0.0.1:8000/docs
- **Backend health check:** http://127.0.0.1:8000/api/health

### 3. Build the frontend manually

If you do not want to use the launcher, open a terminal in the project root and run:

```powershell
cd frontend
npm ci
npm run build
cd ..
```

This creates the production frontend in `frontend/dist`. FastAPI serves the built frontend and API from the same local origin.

### 4. Install and run the backend manually

From the project root:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

The FastAPI implementation is located at `backend/app/main.py`. The `backend/main.py` file is a compatibility entry point, so `main:app` works when the terminal is inside the `backend` directory. You can alternatively run:

```powershell
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Do not use `uvicorn app:app`; `app` is a package directory, not the ASGI module.

If the `.venv` virtual environment already exists, do not create it again. Run the dependency-installation command and then start the backend. Keep the backend terminal open while using the application.

## How to Use TestPilot AI

### Account and workspace

1. Start the application and open it in your browser.
2. Create an account or sign in.
3. Use the workspace to access the dashboard, code-change analysis, AI Assistant, AI Optimizer, reports, and analysis history.
4. Analysis history is associated with the signed-in local account.

Local accounts use scrypt-hashed passwords and an HTTP-only session cookie. Account data is stored in the local SQLite database. This prototype does not provide email verification, password reset, or external identity-provider login.

### Compare code changes

1. Open the **Code changes** workflow.
2. Select the baseline Java project ZIP.
3. Select the updated Java project ZIP.
4. Optionally provide a project name.
5. Submit the comparison and review the reported source changes and analysis results.

The comparison reads Java files from ZIP data without extracting or executing the uploaded source. It reports source differences; it does not run the project or generate real test outcomes or coverage measurements.

### Use the AI Code Assistant

Open the AI Code Assistant and submit a code-related question or request. It can provide source analysis, explanations, suggested corrections, and conversational follow-up assistance using the configured Gemini API.

### Use the AI Code Optimizer

Open the AI Code Optimizer and submit the source file you want to review. It returns AI-suggested optimized code and an explanation. The feature may also provide AI-estimated complexity and supported local validation results.

Review the suggested code carefully and run your own tests before using it in another project.

## Frontend Development Mode (Optional)

For frontend development with Vite, run the backend in one terminal. In a second terminal, run:

```powershell
cd frontend
npm ci
npm run dev
```

Open the Vite development URL shown in the terminal (normally http://localhost:5173). Vite proxies `/api` requests to the backend on port 8000.

## Run Backend Tests

From the project root:

```powershell
cd backend
python -m pip install -r requirements-dev.txt
python -m pytest -q
```

The automated tests cover baseline algorithms, health/demo/code-comparison endpoints, AI endpoint configuration errors, code syntax validation, and a mocked optimizer response. The mocked AI test checks application integration without making a billable Gemini API request.

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Backend health check |
| POST | `/api/auth/signup` | Create a local account |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/logout` | Sign out |
| GET | `/api/auth/me` | Get current account information |
| GET | `/api/dashboard` | Retrieve dashboard data |
| POST | `/api/analyze/demo` | Load illustrative demo analysis |
| POST | `/api/analyze/compare` | Compare two Java ZIP snapshots |
| GET | `/api/analyses` | List the account's analyses |
| GET | `/api/analyses/{analysis_id}` | Retrieve one analysis |
| GET | `/api/analyses/{analysis_id}/report` | Retrieve an analysis report |
| POST | `/api/code-assistant/chat` | Send a message to the AI Code Assistant |
| POST | `/api/code-optimizer/analyze` | Analyze and optimize source code |

The code-comparison endpoint accepts multipart fields `base_archive` and `target_archive`, with an optional `project_name`.

## Important Limitations and Safety

- Uploaded source submitted to the AI features is sent to the configured Gemini API for analysis. Do not upload confidential, proprietary, or sensitive code unless you are authorized to share it with that service.
- The backend does **not** execute uploaded code.
- The code-change workflow compares Java project ZIP snapshots; it does not run automated tests or collect real test coverage.
- Overview/demo scores and test outcomes are synthetic examples, not measurements from the user's repository.
- Complexity values returned by the optimizer are AI estimates, not benchmark measurements.
- Runtime speed or memory improvements are not guaranteed or measured. Runtime benchmarking and output-equivalence testing are not implemented.
- Python validation checks syntax only. Java validation uses `javac` when a JDK is installed. Other languages may not receive local validation.
- Passing a syntax or compile check does not prove that the code is correct or that an optimization preserves the original behavior. Review AI suggestions and run appropriate tests before adopting them.

## Troubleshooting

- **`npm` is not recognized:** Install Node.js, then restart the terminal or VS Code.
- **`python` is not recognized:** Install Python and enable the option to add Python to PATH.
- **AI endpoint returns a configuration error or 503:** Check `backend/.env`, confirm that the Gemini API key is valid, and restart FastAPI after changing the file.
- **Port 8000 is already in use:** Stop the other process or configure a different backend port and update the Vite proxy to match.
- **The application opens to a blank page:** Confirm that the frontend build completed successfully and that `frontend/dist` exists before starting FastAPI.
- **Java validation is unavailable:** Install a Java JDK and make sure `javac` is available on PATH.

## Academic Project Note

TestPilot AI is an academic prototype demonstrating a combined workflow for source-code change analysis, bug-localization evidence, AI-assisted code correction, and AI-assisted code optimization. Its dashboard and AI outputs are intended to support developer review; they should not be treated as a replacement for executing software tests, reviewing code, or validating application behavior.
