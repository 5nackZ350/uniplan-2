# Deployment notes

## Live deployment

- Frontend: https://uniplan-2.vercel.app (Vercel project `uniplan-2`, root directory `frontend`).
- Flask API: https://uniplan-2-api.vercel.app (Vercel project `uniplan-2-api`, repository root).
- Health check: `https://uniplan-2-api.vercel.app/api/health` returns `{"status":"ok"}`.
- PostgreSQL: Neon project `uniplan2-demo`, region `aws-ap-southeast-1`.
- Production migrations have been applied through Alembic head `e46c74ea6748`.
- Production variables are stored in Vercel project settings. Do not copy them into this file or Git.

The API has no authentication today. Subjects and assignments are shared data that anyone can read, add, change, or delete. Use this as a public demo only; do not enter private academic information. Student profile details stay in each browser's local storage and are not part of the database.

## Project setup

The frontend uses `VITE_API_URL=https://uniplan-2-api.vercel.app/api`. Vite variables are public browser configuration; never put credentials or private keys in a `VITE_` variable. `frontend/vercel.json` routes client-side paths back to `index.html` so routes also work on direct visits and refresh.

The API uses `config.ProductionConfig`, a generated `SECRET_KEY`, the Neon `DATABASE_URL`, and `CORS_ORIGINS=https://uniplan-2.vercel.app`. Vercel runs the Flask WSGI app from `wsgi.py`. `/api/health` checks that the API can query its database.

The migration chain first creates the assignments table, then applies the subjects and assignment relationship migration. The production Neon database is at Alembic head `e46c74ea6748`. Use Alembic migrations for schema changes; do not use `db.create_all()` to update production.

## Future deployments

Both Vercel projects are currently deployed from the CLI. To enable automatic deployments on pushes, connect GitHub under Vercel account settings, then connect the `uniplan-2` GitHub repository to each Vercel project. Push code to GitHub after confirming no `.env`, database, backup, or generated files are included.

For a manual production deploy, run `npx vercel deploy --prod --yes --project uniplan-2-api` from the repository root for the API, and `npx vercel deploy --prod --yes --project uniplan-2` for the frontend.

The `render.yaml` and `Procfile` remain as an optional Render configuration, but the live API is hosted on Vercel.
