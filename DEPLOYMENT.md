# Deployment notes

## Live deployment

- Frontend: https://uniplan-2.vercel.app (Vercel project `uniplan-2`, root directory `frontend`).
- Flask API: https://uniplan-2-api.vercel.app (Vercel project `uniplan-2-api`, repository root).
- Health check: `https://uniplan-2-api.vercel.app/api/health` returns `{"status":"ok"}`.
- PostgreSQL: Neon project `uniplan2-demo`, region `aws-ap-southeast-1`.
- Production migrations have been applied through Alembic head `c7d8e9f0a1b2`.
- Production variables are stored in Vercel project settings. Do not copy them into this file or Git.

The live deployment includes account registration and login, protected account data, and account scoped subjects, assignments, and study plans. A production smoke check confirmed that signup, session cookies through the same-origin API proxy, logout, and login work. The temporary smoke-test account was removed after verification. No legacy unowned subjects or assignments were present when the ownership migration was applied.

## Project setup

The frontend calls its same-origin `/api` path. In development, Vite proxies `/api` to Flask on `127.0.0.1:5000`. In production, `frontend/vercel.json` forwards `/api/*` requests to the Flask Vercel project and sends other routes to `index.html`. The same-origin proxy lets the browser keep the HTTP-only session cookie with the frontend origin. Vercel documents external rewrites as a way to proxy API requests [here](https://vercel.com/docs/routing/rewrites).

The API uses `config.ProductionConfig`, a generated `SECRET_KEY`, the Neon `DATABASE_URL`, and `CORS_ORIGINS=https://uniplan-2.vercel.app`. Vercel runs the Flask WSGI app from `wsgi.py`. `/api/health` checks that the API can query its database.

The live Neon database is at Alembic head `c7d8e9f0a1b2`. The migrations preserve legacy records without assigning them to a student. Use Alembic migrations for schema changes; do not use `db.create_all()` to update production.

## Future deployments

Both Vercel projects are currently deployed from the CLI and the code is pushed to GitHub. To enable automatic deployments on future pushes, connect GitHub under Vercel account settings, then connect the `uniplan-2` GitHub repository to each Vercel project. Keep `.env`, database, backup, and generated files out of Git.

For a manual production deploy, run `npx vercel deploy --prod --yes --project uniplan-2-api` from the repository root for the API, and `npx vercel deploy --prod --yes --project uniplan-2` for the frontend.

The `render.yaml` and `Procfile` remain as an optional Render configuration, but the live API is hosted on Vercel.
