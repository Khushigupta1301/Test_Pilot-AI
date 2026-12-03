# TestPilot AI

**Predictive Software Testing, Bug Localization, AI Code Repair & AI Code Optimization** — an academic mini-project prototype.

## Requirements

- Python 3.10+
- Node.js and npm
- Gemini API key for AI features that require it
- Java JDK for optional Java compile checks

## Run the Project on One Localhost URL

### 1. Build the frontend

From the project root, run:

```powershell
cd frontend
npm ci
npm run build
cd ..
```

### 2. Install and start the backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

If the virtual environment already exists, continue with the installation command.

### 3. Open the application

- App: http://127.0.0.1:8000
- API documentation: http://127.0.0.1:8000/docs

Keep the backend terminal open while using the application.

## Configuration

Configure any required API keys locally using the environment variable names expected by the backend. Never commit real API keys or secrets to GitHub.

## Troubleshooting

- If `npm` is not recognized, install Node.js and restart the terminal.
- If Python is not recognized, install Python and enable it in PATH.
- If the frontend does not load, ensure the frontend build completed successfully.
