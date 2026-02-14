# Tutor Website

Tutoring platform using a Flask backend and React + Tailwind frontend (SPA).

## Stack
- Backend: Flask, Stripe, SQLite Cloud
- Frontend: React, Vite, Tailwind CSS
- Email: Gmail API integration

## Project Structure
- `app.py` — app entrypoint (`app = create_app()`)
- `backend/` — package-based backend (routes, domain, repos, services, api helpers)
- `web/` — React frontend
- `openapi/v1.json` — OpenAPI contract for `/api/v1/*`
- `static/` — shared static assets (favicon, robots, sitemap)

## API Versioning + Contracts
- Legacy API remains at `/api/*`.
- Versioned API is available at `/api/v1/*`.
- Live OpenAPI endpoint: `/api/v1/openapi.json`
- Checked-in OpenAPI spec: `openapi/v1.json`

## Validation
- Backend schema validation for v1 API payloads is implemented in `backend/api/schemas.py`.

## Background Jobs
- Reminder polling runs in a background worker (`backend/services/reminders.py`) and processes due reminders.
- Email sending is queued through `backend/jobs.py` (thread pool), so API/request paths do not block on Gmail API latency.
- Manual reminder trigger endpoint: `POST /api/v1/jobs/reminders/run`
	- If `ADMIN_API_KEY` is set, provide `X-Admin-Key` header.

## Environment Variables
Use a local `.env` file (already supported by the app). See `.env.example`.

Required:
- `STRIPE_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `PRICE_ID`
- `SQLITE_CLOUD_STRING`

Recommended:
- `APP_ENV=development|production|testing`
- `ADMIN_API_KEY` (required to access admin console and admin APIs)
- `REMINDER_POLL_SECONDS=60` (background reminder interval)
- Optional `ADMIN_API_KEY=...` (protects manual jobs endpoint)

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
- `SQLITE_CLOUD_STRING`
- `APP_ENV=production`

## Frontend Serving
- Flask serves the built React SPA for public page routes.
- Backend APIs remain under `/api/*` and `/api/v1/*`.

## Stripe Webhook
- Checkout completion is finalized by Stripe webhook event handling.
- Configure Stripe webhook endpoint: `POST /api/stripe/webhook`.
- Subscribe to at least `checkout.session.completed` (and optionally `checkout.session.async_payment_succeeded`).

## Notes
- Do not commit `.env`.
- Keep secrets in deployment environment variables for production.
- Additional migration details are in `docs/MIGRATION_PLAN.md` and backend architecture notes are in `docs/BACKEND_STRUCTURE.md`.
- New SPA feature documentation is in `docs/NEW_FEATURES_GUIDE.md`.

## Admin Console
- URL: `/admin?admin_key=<ADMIN_API_KEY>`
- Admin APIs use header `X-Admin-Key: <ADMIN_API_KEY>`.
- Includes tutor management (`/api/admin/tutors`), reporting (`/api/admin/reports`), and disputes (`/api/admin/disputes`).
- Public dispute submission endpoint: `POST /api/disputes`.
