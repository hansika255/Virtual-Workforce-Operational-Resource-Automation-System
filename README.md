# VYORA
### Virtual Workforce Operational Resource Automation System

**Your company. Your AI workforce. Your command.**

VYORA is an AI-powered virtual workforce management platform designed to help individuals and startups manage a company through intelligent AI employees.

Instead of managing every business operation manually, users can create AI employees, assign them roles, delegate tasks, conduct team meetings, manage approvals, and control access to connected resources through a centralized workspace.

VYORA aims to bring recruitment, task management, AI collaboration, and controlled automation together in one platform.

---

## Table of Contents

1. [Overview](#overview)
2. [Key Features](#key-features)
3. [How VYORA Works](#how-vyora-works)
4. [Technology Stack](#technology-stack)
5. [Project Architecture](#project-architecture)
6. [Project Structure](#project-structure)
7. [Installation and Setup](#installation-and-setup)
8. [Environment Configuration](#environment-configuration)
9. [Running the Application](#running-the-application)
10. [Backend API](#backend-api)
11. [AI Provider Integration](#ai-provider-integration)
12. [Controlled Integrations and Permissions](#controlled-integrations-and-permissions)
13. [Database and Migrations](#database-and-migrations)
14. [Testing](#testing)
15. [Security Considerations](#security-considerations)
16. [Future Scope](#future-scope)
17. [Author](#author)

---

## Overview

Starting and managing a company involves multiple responsibilities, including recruitment, employee management, task delegation, communication, resource management, and decision-making.

VYORA explores how AI agents can assist with these responsibilities by acting as virtual employees with configurable roles, instructions, AI providers, and permissions.

The platform allows a user to act as the company head and manage a virtual workforce from a single dashboard.

Each AI employee can be configured according to a specific business role, such as:

- Human Resources Manager
- Marketing Manager
- Finance Manager
- Software Engineer
- Project Manager
- Business Analyst
- Custom-defined roles

The system is designed around controlled automation: AI employees can assist with assigned responsibilities, while sensitive operations remain subject to permission checks and approval workflows.

## Key Features

### 1. Centralized Company Dashboard

A centralized workspace for monitoring company operations.

- Overview of AI employees and workforce activity.
- Task and approval tracking.
- Company activity monitoring.
- Navigation across different management modules.
- Centralized access to company operations.

### 2. AI Employee Management

Create and manage virtual employees with configurable responsibilities.

- Create AI employees with custom names and roles.
- Assign departments and employee instructions.
- Configure individual AI providers and models.
- Manage employee information and responsibilities.
- Organize employees according to business functions.

### 3. AI Recruitment and Interviews

A recruitment workflow for evaluating potential AI employees.

- Select a role for recruitment.
- Conduct AI-powered candidate interviews.
- Support multi-turn interview conversations.
- Generate candidate assessments.
- Review interview responses before appointing an employee.

Gemini and Groq are supported as AI provider options.

### 4. Team Meetings

VYORA includes a meeting workspace where the company head can bring selected AI employees into a shared discussion.

- Invite selected AI employees to a meeting.
- Interact with individual employees or address the team.
- Maintain meeting conversation context.
- Use browser speech recognition where supported.
- Listen to responses through browser speech synthesis where supported.
- Review the discussion and employee contributions.

The meeting interface provides a foundation for more advanced multi-agent collaboration.

### 5. Task Management and Delegation

Organize and manage work across the virtual workforce.

- Create and assign tasks.
- Delegate responsibilities to employees.
- Track task progress and status.
- Review submitted work.
- Manage task-related approvals.

### 6. Controlled Integrations

VYORA includes a structured integration architecture designed to connect AI employees with external resources under controlled permissions.

The integration architecture includes:

- Integration registry.
- Employee-specific permissions.
- Permission validation services.
- Action execution services.
- Approval workflows.
- Audit logging.

Dedicated adapter modules are provided for banking, GitHub, and workspace integrations. Actual access and execution depend on the configuration and implementation of the corresponding integration.

### 7. Permission and Approval Management

AI employees should only be able to perform actions authorized for them.

The permission system is designed to support:

- Resource-specific access.
- Employee-level permissions.
- Permission validation before execution.
- Approval-based sensitive actions.
- Controlled action execution.
- Audit records for relevant operations.

### 8. Audit and Activity Tracking

The backend includes a dedicated audit service to support traceability of controlled operations.

This provides a foundation for monitoring requested actions, approval decisions, and execution activity.

---

## How VYORA Works

The overall workflow follows this structure:

1. The company head creates AI employees.
2. Each employee receives a role, instructions, and AI provider configuration.
3. The company head assigns tasks or starts a team meeting.
4. AI employees assist with their assigned responsibilities.
5. When an operation requires access to an external resource, the system checks the relevant permissions.
6. Sensitive actions can be routed through an approval workflow.
7. Authorized operations are handled through the action execution architecture.
8. Relevant activity can be recorded through audit services.

The objective is to combine AI assistance with structured access control rather than allowing unrestricted AI-driven operations.

---

## Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| Angular | Frontend application framework |
| TypeScript | Application development |
| RxJS | Reactive programming |
| HTML | Application structure |
| SCSS | Styling and responsive interface |

### Backend

| Technology | Purpose |
|---|---|
| Python | Backend development |
| FastAPI | REST API framework |
| Pydantic | Data validation and schemas |
| SQLAlchemy | ORM and database interaction |
| Alembic | Database migrations |
| Groq SDK | Groq API integration |
| Gemini API | Google Gemini integration |

### Database and Tools

| Technology | Purpose |
|---|---|
| PostgreSQL | Relational database |
| psycopg | PostgreSQL connectivity |
| Git | Version control |
| GitHub | Source code hosting |
| npm | Frontend package management |
| Python venv | Backend environment isolation |

---

## Project Architecture

VYORA follows a modular architecture that separates frontend functionality, backend APIs, business logic, and external integrations.

### Frontend Architecture

The Angular application is organized into:

- `core/`: Shared application services and data/settings utilities.
- `features/`: Main application screens and feature components.
- `app.routes.ts`: Application routing.
- `app.config.ts`: Application configuration.

### Backend Architecture

The FastAPI backend separates responsibilities into:

- `routers/`: API endpoints.
- `services/`: Business logic for permissions, approvals, audit, and action execution.
- `integrations/`: External integration adapters and registry.
- `models.py`: Database models.
- `schemas.py`: Request and response validation.
- `database.py`: Database configuration and connectivity.
- `tests/`: Backend test cases.

### Controlled Action Workflow

The intended controlled-action flow is:

`AI Employee → Action Request → Permission Check → Approval (if required) → Action Execution → Audit Record`

The AI employee does not independently grant itself permissions. Authorization and execution decisions belong to the backend.

---

## Project Structure

The following is the current project directory structure:

```text
organiq/
│
├── README.md
├── package.json
├── package-lock.json
├── angular.json
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.spec.json
│
├── alembic.ini
├── alembic/
│   ├── env.py
│   ├── script.py.mako
│   └── versions/
│       └── 20261205_0001_controlled_integrations.py
│
├── public/
│   └── favicon.ico
│
├── src/
│   ├── index.html
│   ├── main.ts
│   ├── styles.scss
│   │
│   └── app/
│       ├── app.ts
│       ├── app.html
│       ├── app.scss
│       ├── app.config.ts
│       ├── app.routes.ts
│       ├── app.spec.ts
│       │
│       ├── core/
│       │   ├── api.service.ts
│       │   ├── data.ts
│       │   └── settings.ts
│       │
│       └── features/
│           ├── page.ts
│           ├── page.html
│           ├── page.scss
│           ├── meeting.ts
│           ├── meeting.html
│           ├── meeting.scss
│           ├── controls.ts
│           ├── controls.html
│           └── controls.scss
│
└── backend/
    ├── main.py
    ├── database.py
    ├── models.py
    ├── schemas.py
    ├── requirements.txt
    │
    ├── routers/
    │   ├── __init__.py
    │   ├── actions.py
    │   ├── ai.py
    │   ├── approvals.py
    │   ├── employees.py
    │   ├── integrations.py
    │   ├── permissions.py
    │   └── tasks.py
    │
    ├── services/
    │   ├── __init__.py
    │   ├── action_executor.py
    │   ├── approval_service.py
    │   ├── audit_service.py
    │   └── permission_service.py
    │
    ├── integrations/
    │   ├── __init__.py
    │   ├── base.py
    │   ├── registry.py
    │   │
    │   ├── banking/
    │   │   ├── __init__.py
    │   │   └── adapter.py
    │   │
    │   ├── github/
    │   │   ├── __init__.py
    │   │   └── adapter.py
    │   │
    │   └── workspace/
    │       └── adapter.py
    │
    └── tests/
        ├── test_ai_router.py
        └── test_controlled_actions.py
```

---

## Installation and Setup

### Prerequisites

Install the following before running the project:

- Node.js and npm.
- Python 3.10 or later.
- PostgreSQL.
- Git.
- A Gemini API key and/or Groq API key.

### 1. Clone the Repository

```bash
git clone https://github.com/hansika255/Virtual-Workforce-Operational-Resource-Automation-System.git
```

Navigate to the project directory:

```bash
cd Virtual-Workforce-Operational-Resource-Automation-System
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Configure the Backend Environment

Navigate to the backend:

```powershell
cd backend
```

Create a virtual environment:

```powershell
py -m venv .venv
```

Activate it:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
python -m pip install -r requirements.txt
```

### 4. Configure PostgreSQL

Create a PostgreSQL database for VYORA.

For example, the database can be named:

```text
vyora_db
```

Configure the database connection string in your backend environment file according to the variable expected by `backend/database.py`.

---

## Environment Configuration

Create a private `.env` file inside the `backend/` directory.

Example configuration:

```env
DATABASE_URL=postgresql+psycopg://username:password@localhost:5432/vyora_db

GEMINI_API_KEY=your_gemini_api_key
GROQ_API_KEY=your_groq_api_key
```

Replace the example values with your actual database credentials and API keys.

**Important:** The variable names in this example must match the names read by your backend configuration. Check `database.py` and `main.py` before using the example unchanged.

Never commit your actual `.env` file or expose API keys in frontend code, GitHub repositories, screenshots, or public documentation.

---

## Running the Application

VYORA requires the backend and frontend to run separately during local development.

### Start the Backend

Open a terminal:

```powershell
cd backend
```

Activate the virtual environment if it is not already active:

```powershell
.\.venv\Scripts\Activate.ps1
```

Start the FastAPI development server:

```powershell
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Backend API:

```text
http://127.0.0.1:8000
```

Interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

### Start the Frontend

Open a second terminal in the project root:

```powershell
npm start
```

If the project does not define a `start` script, use the Angular CLI:

```powershell
npx ng serve
```

The frontend development server will display its local URL in the terminal, commonly:

```text
http://localhost:4200
```

---

## Backend API

The backend exposes modular API routes for the main application operations.

| API Module | Endpoint | Responsibility |
|---|---|---|
| Employees | `/api/employees` | Employee management |
| Tasks | `/api/tasks` | Task management |
| Approvals | `/api/approvals` | Approval workflows |
| AI | `/api/ai` | AI-related operations |
| Integrations | `/api/integrations` | Integration management |
| Permissions | `/api/permissions` | Permission management |
| Actions | `/api/actions` | Controlled action requests and execution |

Database health endpoint:

```text
/health/db
```

The exact HTTP methods, request schemas, and supported operations can be explored through the FastAPI documentation at `/docs`.

---

## AI Provider Integration

VYORA supports external AI providers to power its virtual employees.

### Google Gemini

Gemini is integrated through its API and can be configured using a server-side API key.

### Groq

Groq is integrated using the official Python SDK.

The default configured model is:

```text
openai/gpt-oss-120b
```

The application uses a VYORA-specific application User-Agent rather than impersonating a browser.

### Provider Configuration

AI provider credentials are stored on the backend and should not be exposed to the Angular frontend.

Each AI employee can be configured with its own provider and model settings, subject to the available backend implementation and provider configuration.

---

## Controlled Integrations and Permissions

One of VYORA's core architectural goals is to allow AI employees to interact with external resources without giving them unrestricted access.

The backend contains dedicated modules for:

### Banking Integration

```text
backend/integrations/banking/adapter.py
```

Provides the integration point for future authorized banking-related operations.

Actual bank access, financial data retrieval, or transactions require a supported provider, valid authorization, and appropriate security controls. The presence of an adapter does not itself mean a bank account is connected.

### GitHub Integration

```text
backend/integrations/github/adapter.py
```

Provides the integration point for repository-related operations.

Possible future capabilities include repository inspection, issue management, code assistance, and pull request workflows, subject to configured API access and permissions.

### Workspace Integration

```text
backend/integrations/workspace/adapter.py
```

Provides the integration point for controlled workspace operations.

Access to local computer files requires an appropriately designed and authorized local execution mechanism; a cloud backend cannot automatically access arbitrary files on a user's laptop.

### Permission Services

```text
backend/services/permission_service.py
backend/services/approval_service.py
backend/services/action_executor.py
backend/services/audit_service.py
```

These services separate permission validation, approval handling, action execution, and audit responsibilities.

The intended design follows least-privilege access: employees should receive only the permissions needed for their assigned responsibilities.

---

## Database and Migrations

VYORA uses PostgreSQL for relational data storage and SQLAlchemy for database interaction.

Alembic is included for version-controlled database schema migrations.

Migration configuration:

```text
alembic.ini
```

Migration environment:

```text
alembic/env.py
```

Migration versions:

```text
alembic/versions/
```

To apply available migrations from the project root, activate the backend virtual environment and run:

```powershell
alembic upgrade head
```

To inspect the current migration revision:

```powershell
alembic current
```

To view migration history:

```powershell
alembic history
```

Ensure that the database connection configuration is available to Alembic before running migrations.

---

## Testing

VYORA includes backend tests for AI routing and controlled-action functionality.

Current test files:

```text
backend/tests/
├── test_ai_router.py
└── test_controlled_actions.py
```

Run backend tests from the project root with the backend virtual environment activated:

```powershell
python -m pytest backend/tests -v
```

If pytest is not installed in the environment, install it:

```powershell
python -m pip install pytest
```

### Frontend Build

To create a production build:

```powershell
npx ng build
```

Frontend test execution depends on the test runner configured in `package.json` and `angular.json`.

---

## Security Considerations

VYORA is designed around controlled AI automation and resource-specific permissions.

Important security principles include:

- API keys must remain on the backend.
- External resources should require explicit authorization.
- AI employees must not be able to grant themselves permissions.
- Sensitive operations should require appropriate approval.
- Actions should be validated by backend services before execution.
- Relevant operations should be traceable through audit logging.
- Banking credentials, passwords, and OTPs must never be requested or stored as ordinary AI employee instructions.

**Deployment note:** Before exposing VYORA publicly or using it with real business data, the complete authentication and authorization model, company-level data isolation, secret management, HTTPS, database security, and production safeguards must be implemented and verified.

---

## Future Scope

VYORA is designed to evolve into a more advanced AI-powered company operating environment.

Potential future improvements include:

1. Advanced multi-agent orchestration and collaboration.
2. AI employees communicating with and reviewing one another's work.
3. Centralized AI Manager for goal planning and task distribution.
4. Persistent meeting transcripts, decisions, and summaries.
5. Deeper GitHub and workspace automation.
6. Secure banking data integrations through authorized providers.
7. Advanced company analytics and reporting.
8. More granular permission policies and approval rules.
9. Multi-company support and secure SaaS deployment.
10. Expanded AI provider support.

---

## Author

**Hansika Mahajan**

B.Tech – Computer Science and Engineering

GitHub: [hansika255](https://github.com/hansika255)

Project Repository: [VYORA – Virtual Workforce Operational Resource Automation System](https://github.com/hansika255/Virtual-Workforce-Operational-Resource-Automation-System)

---

## License

No license has been specified for this repository yet. All rights are reserved by the author unless a license is added to the project.

---

*VYORA — Your company. Your AI workforce. Your command.*
