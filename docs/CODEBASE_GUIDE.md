# Codebase Guide (Current State)

This document explains the project exactly as it exists in code right now.

## 1) What this app is

Tutor Website is a Flask + React application for:

- tutor onboarding,
- session purchase and redemption,
- session completion tracking,
- tutor/session analytics,
- waitlist matching by timezone + availability,
- basic admin/moderation workflows.

## 2) High-level architecture

- Backend runtime: Flask app factory in `backend/__init__.py`.
- Frontend runtime: React SPA in `web/src/App.jsx` (Vite build output in `web/dist`).
- Data store: SQLite Cloud (through repo layer in `backend/repos/*`).
- Payments: Stripe checkout + checkout session retrieval.
- Email: Gmail integration, sent asynchronously via thread pool jobs.

### Request flow

1. Flask receives request.
2. `backend/observability.py` assigns request ID and logs request metadata.
3. Route layer handles HTTP concerns (`backend/routes/*`).
4. Domain layer handles business logic (`backend/domain/*`).
5. Repo layer reads/writes database (`backend/repos/*`).
6. Response returns with standardized API envelope for API routes.

## 3) Runtime entry points

- App start: `app.py` → `create_app()`.
- App factory: `backend/__init__.py`.
- Registered blueprints:
  - pages: `backend/routes/pages.py`
  - v2-style API: `backend/routes/api_v2.py` mounted at `/api/*`
  - versioned API: `backend/routes/api_v1.py` mounted at `/api/v1/*`

## 4) Configuration model

All config is centralized in `backend/config.py` and loaded from `.env`.

Key flags:

- `USE_SPA_FRONTEND` (default true): when true, many public routes return SPA `index.html`.
- `CLEAN_LEGACY` (default false): disables some legacy POST page handlers by redirecting to SPA routes.
- `ADMIN_API_KEY`: required for protected v1 job endpoint.
- `REMINDER_POLL_SECONDS`: reminder worker polling interval.
- `JOB_SCHEDULER_ENABLED`, `JOB_REMINDER_POLL_SECONDS`: scheduler controls for `backend/jobs.py` path.

## 5) Frontend map (React)

Main SPA file: `web/src/App.jsx`.

Implemented SPA routes include:

- `/`
- `/about-us`
- `/tutors`
- `/session-status`
- `/session-history`
- `/waitlist`
- `/new-tutor`
- `/purchase-session`
- `/redeem-session`
- `/complete-session`
- `/analytics-dashboard`
- `/moderate-tutors`
- `/admin`
- `/contact-us`
- `/disclosure`

Also includes legacy-success aliases (for transition UX), such as `/success-order`, `/cancel-order`, etc.

## 6) Server-rendered page routes (Flask pages blueprint)

Defined in `backend/routes/pages.py`.

Primary mapped routes:

- `/`, `/about-us`, `/disclosure`, `/contact-us`, `/analytics-dashboard`, `/purchase-session`, `/complete-session`, `/session-history`, `/redeem-session`, `/new-tutor` (render template or SPA depending on flag)
- `/session-status` and `/tutors` still render template directly when SPA mode is off
- `/assets/<path:filename>` serves built SPA assets when SPA mode is on
- `/success-order`, `/cancel-order`, `/create-checkout-session` preserve legacy checkout flow compatibility
- `/robots.txt`, `/sitemap.xml`

## 7) API inventory (actual implemented endpoints)

### `/api/*` (from `backend/routes/api_v2.py`)

- `GET /api/health`
- `GET /api/tutors`
- `GET /api/tutors/<tutor_id>`
- `POST /api/tutors`
- `POST /api/waitlist`
- `GET /api/waitlist/<entry_id>/matches`
- `GET /api/admin/tutor-applications?status=pending|approved|rejected`
- `POST /api/admin/tutor-applications/<tutor_id>/approve`
- `POST /api/admin/tutor-applications/<tutor_id>/reject`
- `POST /api/create-checkout-session`
- `POST /api/redeem-session`
- `POST /api/complete-session`
- `GET /api/session-status/<id_>`
- `GET /api/analytics/funnel`
- `GET /api/session-history/student/<purchase_code>`
- `GET /api/session-history/tutor/<tutor_id>`

### `/api/v1/*` (from `backend/routes/api_v1.py`)

- `GET /api/v1/health`
- `GET /api/v1/openapi.json`
- `GET /api/v1/tutors`
- `POST /api/v1/tutors`
- `POST /api/v1/create-checkout-session`
- `POST /api/v1/redeem-session`
- `POST /api/v1/complete-session`
- `GET /api/v1/session-status/<id_>`
- `POST /api/v1/jobs/reminders/run` (protected by `X-Admin-Key` when `ADMIN_API_KEY` is set)

## 8) API response format

Shared helpers in `backend/api/responses.py`:

- success: `{ ok: true, data: {...}, message?: string }`
- error: `{ ok: false, error: { code, message, details? } }`

Global error handling for blueprints is registered in `backend/api/errors.py`.

## 9) Domain layer responsibilities

- `backend/domain/order.py`: order entity + funnel metrics wrappers.
- `backend/domain/session.py`: booking, completion, reminders, history views.
- `backend/domain/tutor.py`: tutor model + quality scoring + moderation helpers.
- `backend/domain/waitlist.py`: waitlist creation + match scoring by overlap/timezone distance.
- `backend/domain/session_timeline.py`: purchased → redeemed → scheduled → completed timeline payload.
- `backend/domain/availability.py`: parse/serialize availability slots.

## 10) Repository layer responsibilities

- `backend/repos/order_repo.py`: `orders` table CRUD and funnel aggregation.
- `backend/repos/booking_repo.py`: `bookings` table CRUD and reminder flags.
- `backend/repos/tutor_repo.py`: tutor reads/writes and status migration safety.
- `backend/repos/feedback_repo.py`: session feedback upsert.
- `backend/repos/waitlist_repo.py`: waitlist persistence.
- `backend/repos/admin_repo.py`: dispute table + summary stats helpers.
- `backend/repos/db.py`: SQLite Cloud connection factory.

## 11) Email + jobs

- `backend/jobs.py`:
  - async email queue (`ThreadPoolExecutor`)
  - optional background reminder scheduler (`start_background_scheduler`) via config
- `backend/services/reminders.py`:
  - reminder polling worker started from app factory (`start_reminder_worker`)
- `backend/integrations/email_tools.py`:
  - Gmail API delivery implementation

## 12) Important current-state notes (for contributors)

1. Admin SPA uses endpoints such as `/api/admin/reports`, `/api/admin/tutors`, `/api/admin/disputes`, but these routes are not currently present in `api_v2.py`.
2. `backend/repos/admin_repo.py` contains dispute/report helper functions that are not currently wired to `/api/*` routes.
3. Legacy template files have been significantly reduced; current template set matches routes still referenced by `pages.py`.
4. Because SPA routing depends on Flask routes, adding a new frontend path should be paired with a server route strategy (explicit route or catch-all fallback).

## 13) How to run locally

Backend:

1. `source .venv/bin/activate`
2. `python app.py`

Frontend dev server:

1. `cd web`
2. `npm install`
3. `npm run dev`

Production-like local flow:

1. `cd web && npm run build`
2. `cd .. && python app.py`

## 14) If you want to understand code quickly

Read in this order:

1. `backend/__init__.py`
2. `backend/routes/pages.py`
3. `backend/routes/api_v2.py`
4. `backend/domain/session.py`
5. `backend/domain/tutor.py`
6. `backend/repos/*`
7. `web/src/App.jsx`

That sequence gives full end-to-end understanding with minimal context switching.
