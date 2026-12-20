# Deployment notes

## Current architecture

- Vercel static hosting for `frontend/` (Hobby is for personal, non-commercial use).
- Render Web Service for Flask, launched through `Procfile` with Gunicorn.
- PostgreSQL for shared application data. The API has no authentication today, so use this as a public demo dataset only. Anyone who can reach the API can read, add, change, or delete the shared subjects and assignments. Do not put private academic information in it.
- Student profile details remain in each browser's local storage and are not part of the database.

## Backend environment

Set these values in the backend host's environment settings. Never commit their real values:

| Variable | Value |
| --- | --- |
| `FLASK_CONFIG` | `config.ProductionConfig` |
| `SECRET_KEY` | A long random value generated for production |
| `DATABASE_URL` | Hosted PostgreSQL connection URL |
| `CORS_ORIGINS` | Exact frontend origin, such as `https://your-project.vercel.app` |

The start command in `Procfile` runs `flask --app wsgi db upgrade` before Gunicorn starts. `/api/health` checks that the API can query its database.

## Frontend environment

Set `VITE_API_URL` in Vercel to the backend API base URL, ending in `/api`, for example `https://your-api.onrender.com/api`. Vite variables are public browser configuration; never put credentials or private keys in a `VITE_` variable.

In Vercel, select the `frontend` root directory. The Vite build command is `npm run build` and the output directory is `dist`. `frontend/vercel.json` routes client-side paths back to `index.html` so routes also work on direct visits and refresh.

## Migration and data safety

The migration chain first creates the original assignments table, then applies the existing subjects and assignment relationship migration. A fresh SQLite migration was checked locally. Before using a hosted database, create an empty database and run the migration command in the production environment. Do not use `db.create_all()` to initialize or update production schema.

The inspected local database files contained no subject or assignment rows. Keep local database and backup files out of Git. For future data migration, create and verify a separate export/import before changing the production database URL.

## Hosting limits and cost snapshot

Provider terms and limits can change; recheck before selecting a paid plan.

- Vercel Hobby is listed at $0/month for personal, non-commercial use.
- Render Free Web Services sleep after 15 minutes without inbound activity and take about a minute to wake. Their filesystem is ephemeral.
- Render Free PostgreSQL expires after 30 days, so it is not the persistent database option for this deployment.
- Render currently lists a small paid Web Service at $7/month and PostgreSQL compute at $6/month, plus $0.30/GB-month storage. The small stack is about $13/month plus taxes or usage. A static frontend has no compute charge.
- Neon Free currently lists 1 GB per project, 100 compute-hours per month, and 5 GB of monthly public network transfer. It scales to zero after five minutes and has no uptime SLA. It can suit a prototype, but it has usage limits.

## Deployment sequence

1. Initialize Git after reviewing the staged file list; confirm no `.env`, database, backup, or generated files are staged.
2. Push to a GitHub repository and connect the repository to Vercel and Render.
3. Create PostgreSQL and set the backend environment values.
4. Deploy the API and verify `/api/health` returns `{"status":"ok"}`.
5. Deploy the frontend with `VITE_API_URL` set to the deployed API.
6. Set the backend `CORS_ORIGINS` to the exact frontend origin and redeploy the API.
7. Test frontend CRUD and schedule requests, direct route refreshes, HTTPS, and database persistence after a backend redeploy.

GitHub, Render, and Vercel accounts must be connected by the project owner. No access tokens or passwords should be shared in chat or committed to the repository.
