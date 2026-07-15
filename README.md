# Tutor Website

An open-source tutoring platform with tutor discovery, session booking, payments, waitlists, referrals, moderation, and operational tools. It uses a Flask API with a React and Tailwind single-page application.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> This project is under active development. Use test credentials and a non-production database when evaluating it locally.

## Features

- Public tutor directory with availability filtering
- Stripe-powered session checkout and redemption
- Tutor applications, moderation, and availability management
- Waitlist matching, referrals, consultations, and feedback
- Admin reporting and dispute management
- PostgreSQL persistence with Supabase-compatible setup
- Responsive React frontend served independently or through Flask

## Stack
- Backend: Flask, Stripe, PostgreSQL (Supabase)
- Frontend: React, Vite, Tailwind CSS
- Email: Resend

## Project Structure
- `app.py` — app entrypoint (`app = create_app()`)
- `backend/` — package-based backend (routes, domain, repos, services, api helpers)
- `web/` — React frontend
- `web/public/` — root public assets copied into the SPA build (`favicon.ico`, `icon.png`, `logo.svg`, `robots.txt`, `sitemap.xml`, `og-image.png`)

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
1. `python3 -m venv .venv`
2. `source .venv/bin/activate`
3. `python -m pip install -r requirements.txt`
4. `cp .env.example .env` and replace the placeholders with development/test values
5. `python app.py`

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

This repo now includes `vercel.json` for a Flask-served SPA deployment on Vercel:
- Vercel builds the React app with `cd web && npm ci && npm run build`
- Requests to `/api/*` and all public SPA routes are rewritten to `api/index.py`, which imports the root Flask app
- Flask serves `index.html`, `/assets/*`, and root public files from `web/dist`
- Root public assets still live in `web/public/` and are emitted into `web/dist`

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
- If the direct Supabase host in `DATABASE_URL` fails on Vercel with an IPv6 connection error, use the Supabase pooler connection string in `SUPABASE_POOLER_URL`.

## Frontend Serving
- Flask serves the built React SPA for public page routes and public assets.
- Backend APIs are under `/api/*`.

## Stripe Webhook
- Checkout completion is finalized by Stripe webhook event handling.
- Configure Stripe webhook endpoint: `POST /api/stripe/webhook`.
- Subscribe to at least `checkout.session.completed` (and optionally `checkout.session.async_payment_succeeded`).

## Notes
- Do not commit `.env`.
- Keep secrets in deployment environment variables for production.
- Initialize Supabase tables with `python create_db.py` only if you need to bootstrap a fresh database manually.
- Additional migration details are in `docs/MIGRATION_PLAN.md` and backend architecture notes are in `docs/BACKEND_STRUCTURE.md`.
- New SPA feature documentation is in `docs/NEW_FEATURES_GUIDE.md`.

## Admin Console
- URL: `/admin`
- Enter the configured `ADMIN_API_KEY` when prompted. It is kept in session storage for the current browser tab and is never placed in the URL.
- Admin APIs use header `X-Admin-Key: <ADMIN_API_KEY>`.
- Includes tutor management (`/api/admin/tutors`), reporting (`/api/admin/reports`), and disputes (`/api/admin/disputes`).
- Public dispute submission endpoint: `POST /api/disputes`.

## Contributing and security

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

Please report vulnerabilities privately as described in [SECURITY.md](SECURITY.md). Do not include credentials or production data in public issues.

## License

Tutor Website is available under the [MIT License](LICENSE).
