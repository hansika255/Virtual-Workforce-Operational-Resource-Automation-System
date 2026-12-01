# VYORA

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.0.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.


## Gemini and Groq setup

The backend can call Google Gemini and Groq for goal planning, candidate interviews, and employee workspace chat. Provider keys stay on the backend.

1. Create `backend/.env` and set `GEMINI_API_KEY` and/or `GROQ_API_KEY` there. Set `DATABASE_URL` as well if your database needs it.
2. Install backend dependencies with `pip install -r backend/requirements.txt`.
3. Start the API from the `backend` directory with `uvicorn main:app --reload`.

Supported models are `gemini-2.5-flash` and `llama-3.3-70b-versatile`. The API exposes `GET /api/ai/providers` for server-side configuration status and `POST /api/ai/chat` for model requests.
