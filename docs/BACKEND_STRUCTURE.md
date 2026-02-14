# Backend Structure (Current)

This backend is organized as a layered Flask application.

## 1) Entry and app factory

- `app.py` creates the app through `create_app()`.
- `backend/__init__.py` configures Flask and registers three blueprints:
	- `pages_bp` (`backend/routes/pages.py`)
	- `api_bp` (`backend/routes/api_v2.py`) at `/api/*`
	- `api_v1_bp` (`backend/routes/api_v1.py`) at `/api/v1/*`

It also starts the reminder background worker (`backend/services/reminders.py`).

## 2) Configuration

`backend/config.py` reads environment variables and exposes:

- Stripe + DB settings (`STRIPE_KEY`, `PRICE_ID`, `SQLITE_CLOUD_STRING`)
- SPA serving controls (`USE_SPA_FRONTEND`, `SPA_DIST_DIR`, `SPA_ASSETS_DIR`)
- legacy control (`CLEAN_LEGACY`)
- job controls (`JOB_SCHEDULER_ENABLED`, `JOB_REMINDER_POLL_SECONDS`, `REMINDER_POLL_SECONDS`)
- admin key (`ADMIN_API_KEY`)

## 3) Layer responsibilities

### Route layer (`backend/routes/*`)

- HTTP parsing, validation orchestration, and response shaping.
- `pages.py` mixes legacy form endpoints and SPA index serving.
- `api_v2.py` is the main API consumed by React under `/api/*`.
- `api_v1.py` is versioned/contract-first API under `/api/v1/*`.

### API helpers (`backend/api/*`)

- `responses.py`: consistent success/error envelope.
- `errors.py`: blueprint-level exception handlers.
- `validation.py`: lightweight required-field validation.
- `schemas.py`: richer v1 payload schema validation.
- `openapi.py`: generated OpenAPI spec for v1.

### Domain layer (`backend/domain/*`)

- Business logic and cross-entity orchestration.
- `session.py`: booking, completion, reminder scheduling logic, session history.
- `tutor.py`: quality scoring, moderation helpers.
- `order.py`: order state and funnel metrics wrapper.
- `waitlist.py`: waitlist intake + tutor match ranking.
- `availability.py`: parsing/serializing structured slots.
- `session_timeline.py`: status timeline payloads.

### Repository layer (`backend/repos/*`)

- SQL access only (no HTTP concerns).
- One repo per table/concern (`order_repo`, `booking_repo`, `tutor_repo`, `feedback_repo`, `waitlist_repo`, `admin_repo`).
- Shared DB connector in `db.py`.

### Integrations + services

- `backend/integrations/email_tools.py`: Gmail API send implementation.
- `backend/services/payments.py`: Stripe checkout session helper.
- `backend/services/reminders.py`: polling worker started by app factory.
- `backend/jobs.py`: async email queue + optional scheduler path.

### Observability

- `backend/observability.py` injects `X-Request-ID`, logs request duration/status, and logs action events.

## 4) End-to-end request lifecycle

1. Flask receives request.
2. Observability hook assigns request ID and timer.
3. Route handler validates/parses input.
4. Domain functions execute business rules.
5. Repos persist/query SQLite Cloud.
6. Response helper formats JSON envelope.
7. After-request hook logs event and attaches `X-Request-ID`.

## 5) Legacy + SPA behavior

- `USE_SPA_FRONTEND=1`: many page routes return SPA `index.html`.
- `USE_SPA_FRONTEND=0`: corresponding routes render Jinja templates.
- `CLEAN_LEGACY=1`: legacy POST handlers redirect to SPA pages instead of old form processing.

## 6) Practical debugging map

- Route errors: start in `backend/routes/*`.
- Validation shape errors: `backend/api/validation.py` and `backend/api/schemas.py`.
- Business outcome bugs: `backend/domain/*`.
- Data inconsistencies: `backend/repos/*` and table schema.
- Email/payment issues: `backend/integrations/email_tools.py` + `backend/services/payments.py`.
