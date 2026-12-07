# VYORA

VYORA is an AI-powered company workspace for managing a team of AI employees. Create and assign work, interview and appoint employees, review approvals, and bring employees into a voice-enabled meeting room.

## What it includes

- **Company overview:** workforce, tasks, approvals, activity, and company settings.
- **AI employees:** create employees with a role, department, provider, model, and work instructions; open a private employee workspace.
- **Recruitment:** interview a candidate with Gemini or Groq, continue the conversation with multi-turn context, review an AI-generated assessment, and appoint the candidate.
- **Team meetings:** invite employees, address one by name or ask the team, type or use browser speech recognition, and hear replies through browser speech synthesis.
- **Tasks and approvals:** create tasks, delegate work, track progress, and review employee-submitted work.
- **Controlled integrations:** assign resource-specific permissions, review action requests, and inspect audit history.

The integration adapters are currently prepared or inactive. GitHub, local workspace, and banking operations are not connected or executed by this app.

## Technology

- Frontend: Angular, TypeScript, and RxJS
- Backend: FastAPI, Pydantic, and SQLAlchemy
- Database: PostgreSQL via psycopg
- AI providers: Google Gemini via its REST API and Groq via the official Groq Python SDK

## Requirements

- Node.js and npm
- Python 3.10 or later
- PostgreSQL
- A Gemini API key and/or Groq API key for AI features

## Run locally

### 1. Configure the backend

Create a PostgreSQL database, then create `backend/.env` with your local settings:

```dotenv
APP_ENV=development
DATABASE_URL=postgresql+psycopg://USER:PASSWORD@localhost:5432/vyora
CORS_ORIGINS=http://localhost:4200,http://127.0.0.1:4200
GEMINI_API_KEY=
GROQ_API_KEY=
```

Add the provider keys you plan to use. Keep this file private; keys are read by the backend and are not sent to the browser. URL-encode special characters in the database username or password if needed.

From the repository root, create and activate a virtual environment, then install the backend dependencies:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Start the API from the `backend` directory:

```powershell
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

For local development, the API creates missing database tables at startup and seeds the prepared integration records.

### 2. Start the frontend

In a second terminal, from the repository root:

```powershell
npm ci
npm start
```

Open [http://localhost:4200](http://localhost:4200). The frontend expects the API at `http://localhost:8000`.

## AI providers

Provider credentials are configured only in `backend/.env`:

- Google Gemini defaults to `gemini-2.5-flash`.
- Groq defaults to `openai/gpt-oss-120b` and uses the official async Groq SDK with a VYORA application User-Agent.

The Settings page shows whether a provider key is present on the backend. This reports configuration status, not whether the provider will accept the key or model. The API's provider endpoint is `GET /api/ai/providers`; chat and interview turns use `POST /api/ai/chat`.

## API and health checks

FastAPI's interactive API documentation is available at [http://localhost:8000/docs](http://localhost:8000/docs). The database health endpoint is `GET /health/db`.

Main API groups:

- `/api/employees`
- `/api/tasks`
- `/api/approvals`
- `/api/ai`
- `/api/integrations`
- `/api/permissions`
- `/api/actions`

## Tests and production build

Run the backend test suite from the `backend` directory:

```powershell
python -m unittest discover -s tests -v
```

Run Angular unit tests and create a production build from the repository root:

```powershell
npm test
npm run build
```
