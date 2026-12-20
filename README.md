# UniPlan 2.0

UniPlan is a full-stack academic planning app for organizing university subjects and assignments, tracking deadlines, and fitting pending work into available study hours.

## Features

- Create, edit, search, filter, and delete assignments.
- Track pending, in-progress, and completed work with deadlines and priority weights.
- Organize courses as subjects and link assignments to them.
- Set availability for the next seven days and generate a study plan.
- Review scheduled sessions, daily capacity progress, and work that did not fit.
- View API-backed assignment and subject summaries on the dashboard.
- Save a default daily availability and preferred study period in browser storage.

## Stack

- Frontend: React, Vite, React Router, Lucide React, CSS
- Backend: Python, Flask, Flask-SQLAlchemy, Flask-Migrate
- Database: SQLite by default
- Tests: pytest

## Architecture

The React client calls the Flask JSON API in `frontend/src/services/api.js`. Flask routes validate input and read or write SQLAlchemy models. `Subject` has a one-to-many relationship with `Assignment`; an assignment may also retain its legacy subject text field for compatibility.

The scheduler considers pending assignments, sorts them by the existing priority score, then allocates each task across available days before its deadline. Deadline dates are exclusive. Any remaining estimated hours are returned as unscheduled work. It is a greedy planner based on daily hour totals; it does not model class timetables or intraday time slots.

## Run locally

### Backend

```powershell
cd C:\Users\HP5CD\Downloads\uniplan2
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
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

Vite prints the local frontend URL (usually `http://localhost:5173`). The frontend currently expects Flask at `http://127.0.0.1:5000/api`.

## Test and build

Run the backend tests from the project root:

```powershell
python -m pytest -v
```

Build the frontend from `frontend`:

```powershell
npm run build
```

## Data and configuration

The app uses SQLite by default in local development. `DATABASE_URL` can point to a hosted PostgreSQL database in production. Frontend API requests use `VITE_API_URL`; the development environment defaults to the local Flask API. Do not commit local database files, virtual environments, dependency folders, or secrets.

See [DEPLOYMENT.md](DEPLOYMENT.md) for production configuration, hosting notes, and the deployment sequence.

## Next improvements

- Add browser-level checks for CRUD, schedule generation, and mobile layouts.
- Add screenshot captures and deployment documentation after choosing hosting.
- Consider richer scheduling constraints such as class times and study sessions within the day.
