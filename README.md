# Tutor Website

Tutoring platform using a Flask backend and React + Tailwind frontend (SPA).

## Stack
- Backend: Flask, Stripe, PostgreSQL (Supabase)
- Frontend: React, Vite, Tailwind CSS
- Email: Gmail API integration

## Project Structure
- `app.py` — app entrypoint (`app = create_app()`)
- `backend/` — package-based backend (routes, domain, repos, services, api helpers)
- `web/` — React frontend
- `static/` — shared static assets (favicon, robots, sitemap)

## API
- Primary API is available at `/api/*`.

## Validation
- Backend request validation is implemented in `backend/api/validation.py`.

## Background Jobs
- Reminder polling runs in a background worker (`backend/services/reminders.py`) and processes due reminders.
- Email sending is queued through `backend/jobs.py` (thread pool), so API/request paths do not block on Gmail API latency.

## Environment Variables
Use a local `.env` file (already supported by the app). See `.env.example`.

Required:
- `STRIPE_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `PRICE_ID`
- `DATABASE_URL`

Recommended for serverless deployments such as Vercel:
- `SUPABASE_POOLER_URL` (preferred over `DATABASE_URL` when present)

Recommended:
- `APP_ENV=development|production|testing`
- `ADMIN_API_KEY` (required to access protected admin APIs)
- `REMINDER_POLL_SECONDS=60` (background reminder interval)

## Local Development

### 1) Backend + React dev server (recommended)
From project root:
1. `source .venv/bin/activate`
2. `python app.py`

In a second terminal:
1. `cd web`
2. `npm install`
3. `npm run dev`

Open: `http://localhost:5173`

### 2) Flask serving built SPA
1. `cd web && npm run build`
2. `cd .. && source .venv/bin/activate && python app.py`

Open: `http://127.0.0.1:5000`

## Deployment (Render)

### Build Command
`pip install -r requirements.txt && cd web && npm ci && npm run build`

### Start Command
`gunicorn app:app --bind 0.0.0.0:$PORT --workers 2 --threads 4 --timeout 120`

### Pre-Deploy Command
Leave empty (unless you later add migrations/jobs).

### Render Environment Variables
Set these in Render dashboard:
- `STRIPE_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `PRICE_ID`
- `DATABASE_URL`
- `APP_ENV=production`

## Deployment (Vercel)

This repo now includes `vercel.json` for a split deployment on Vercel:
- Vercel builds the React app with `cd web && npm ci && npm run build`
- Vercel serves the built SPA from `web/dist`
- Requests to `/api/*` are rewritten to `api/index.py`, which imports the root Flask app
- Public assets such as `favicon.ico`, `robots.txt`, and `sitemap.xml` are copied from `static/` into `web/public/`

### Vercel Project Settings
- Framework Preset: `Other`
- Root Directory: project root (`./`)

### Required Vercel Environment Variables
Set these in Project Settings -> Environment Variables:
- `APP_ENV=production`
- `STRIPE_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `PRICE_ID`
- `DATABASE_URL`

Recommended for Vercel:
- `SUPABASE_POOLER_URL`

Optional but recommended:
- `ADMIN_API_KEY`
- `REMINDER_POLL_SECONDS=60`

### Notes
- Vercel serverless runtime should not run long-lived background workers; the reminder worker is disabled automatically when running on Vercel.
- API health check endpoint: `/api/health`
- Do not add legacy `builds` to `vercel.json`; that causes Vercel to ignore dashboard build settings and can break deployment behavior.
- The dashboard Build Command and Output Directory can be left empty because `vercel.json` defines them.
- Keep `SQLITE_CLOUD_STRING` only until `migrate_sqlitecloud_to_supabase.py` has been run successfully.
- If the direct Supabase host in `DATABASE_URL` fails on Vercel with an IPv6 connection error, use the Supabase pooler connection string in `SUPABASE_POOLER_URL`.

## Frontend Serving
- Flask serves the built React SPA for public page routes.
- Backend APIs are under `/api/*`.

## Stripe Webhook
- Checkout completion is finalized by Stripe webhook event handling.
- Configure Stripe webhook endpoint: `POST /api/stripe/webhook`.
- Subscribe to at least `checkout.session.completed` (and optionally `checkout.session.async_payment_succeeded`).

## Notes
- Do not commit `.env`.
- Keep secrets in deployment environment variables for production.
- Initialize Supabase tables with `python create_db.py` and migrate existing SQLite Cloud data with `python migrate_sqlitecloud_to_supabase.py`. If the target already contains data, rerun with `RESET_TARGET_DB=true` only if you want the target tables truncated first.
- Additional migration details are in `docs/MIGRATION_PLAN.md` and backend architecture notes are in `docs/BACKEND_STRUCTURE.md`.
- New SPA feature documentation is in `docs/NEW_FEATURES_GUIDE.md`.

## Admin Console
- URL: `/admin?admin_key=<ADMIN_API_KEY>`
- Admin APIs use header `X-Admin-Key: <ADMIN_API_KEY>`.
- Includes tutor management (`/api/admin/tutors`), reporting (`/api/admin/reports`), and disputes (`/api/admin/disputes`).
- Public dispute submission endpoint: `POST /api/disputes`.
