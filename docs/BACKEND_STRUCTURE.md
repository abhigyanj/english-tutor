# Backend Package Structure

The backend now uses a package-based Flask architecture.

## Directory layout
- `backend/__init__.py`: Flask app factory (`create_app`) and blueprint registration.
- `backend/config.py`: environment-aware config classes (`development`, `testing`, `production`).
- `backend/api/*`: standardized API response envelope and API error handlers.
- `backend/api/validation.py`: shared JSON payload and required-field validation helpers.
- `backend/domain/*`: domain/business modules for orders, tutors, and sessions.
- `backend/integrations/*`: external service adapters (email/Gmail).
- `backend/routes/pages.py`: server-rendered page routes and legacy form redirects.
- `backend/routes/api_v2.py`: primary JSON API routes used by the React frontend.
- `backend/routes/api_v1.py`: legacy/compatibility API surface retained during migration.
- `backend/services/payments.py`: Stripe setup and checkout-session creation helper.
- `app.py`: lightweight entrypoint that imports `create_app()`.

## Why this is better
- Clear separation of concerns (routing vs. integrations).
- Easier testing and future module growth.
- Supports production app-factory patterns and environment-specific configuration.

## Run
- `python app.py`

## SPA rollout toggle
- Set `USE_SPA_FRONTEND=1` to serve React build (`web/dist`) from Flask for public routes.
- Set `USE_SPA_FRONTEND=0` to use legacy Jinja templates.
- This enables instant rollback without changing route URLs.

## Legacy cleanup toggle
- Set `CLEAN_LEGACY=1` to disable template-only legacy outcomes and redirect those flows to SPA routes.
- Keep `CLEAN_LEGACY=0` for conservative rollback compatibility.

## Next scalability upgrades
- Add repository layer abstraction (`backend/repos`) to isolate DB access from domain logic.
- Add request IDs and structured logging for API observability.
