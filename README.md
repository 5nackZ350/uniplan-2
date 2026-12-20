# UniPlan 2.0

UniPlan is a student productivity app for keeping subjects, assignments, deadlines, and study time in one personal workspace.

## Features

- Create an account, sign in, sign out, and edit account profile details.
- Keep subjects and assignments private to the signed-in student.
- Set weekly study availability and generate saved study plans.
- Review upcoming deadlines, assignment completion, and recent plans on the dashboard.
- Use the landing page, account screens, and workspace on mobile and desktop.

## Stack

- Frontend: React, Vite, React Router, Lucide React, CSS
- Backend: Python, Flask, Flask-SQLAlchemy, Flask-Migrate
- Database: SQLite locally; PostgreSQL in production
- Tests: pytest, ESLint, Vite production build

## Architecture

The React client calls the Flask JSON API through `/api`. Vite proxies this path to local Flask during development; Vercel forwards it to the deployed Flask API. Authentication uses an HTTP-only Flask session cookie and CSRF tokens for state-changing requests. The browser does not store authentication tokens in local storage.

Subjects, assignments, availability, and saved study plans are owned by a user ID. API queries include the authenticated user ID, and record lookups return 404 when another account owns the requested ID. Legacy records with no known owner remain unassigned and are not returned to student accounts.

The scheduler considers pending assignments, sorts them by the existing priority score, and allocates each task across available days before its deadline. Deadline dates are exclusive. Any remaining estimated hours are returned as unscheduled work. It is a greedy planner based on daily hour totals; it does not model class timetables or intraday time slots.

## Run locally

### Backend

```powershell
cd C:\Users\HP5CD\Downloads\uniplan2
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
$env:FLASK_CONFIG = "config.Config"
python -m flask --app wsgi db upgrade
python run.py
```

The API runs at `http://127.0.0.1:5000`.

### Frontend

In another terminal:

```powershell
cd C:\Users\HP5CD\Downloads\uniplan2\frontend
npm install
npm run dev
```

Vite prints the frontend URL (usually `http://localhost:5173`). Its `/api` proxy targets the Flask server on `127.0.0.1:5000`.

## Checks

Run backend tests from the project root:

```powershell
python -m pytest -q
```

Run frontend checks from `frontend`:

```powershell
npm run lint
npm run build
```

## Data and configuration

Local development uses SQLite by default. Production uses `DATABASE_URL`, `SECRET_KEY`, and `CORS_ORIGINS` from the deployment environment. Apply schema changes with Alembic migrations; do not use `db.create_all()` for production upgrades. Keep local databases, backups, environment files, virtual environments, dependency folders, and credentials out of Git.

See [DEPLOYMENT.md](DEPLOYMENT.md) for hosting configuration and production notes.
