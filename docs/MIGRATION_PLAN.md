# SPA Migration Plan (Current + Next)

This plan tracks migration from legacy template-first flows to SPA-first architecture as of the current codebase.

## 1) Current migration status

Completed:

- Flask backend is package-based (`backend/*`) with route/domain/repo layering.
- React SPA exists and is primary UI (`web/src/App.jsx`).
- Core APIs for tutor/session lifecycle are implemented under `/api/*`.
- Versioned API exists under `/api/v1/*` with OpenAPI output endpoint.
- SPA-only page serving is enabled from Flask routes.
- Legacy Jinja template files were removed.

Partially complete:

- Admin console page exists in SPA, but not all expected admin `/api/*` endpoints are implemented.

## 2) Route migration reality

Most public flows are implemented in React and/or API.

Still important:

- Checkout success is finalized by Stripe webhook processing (`/api/stripe/webhook`).
- Some page behavior depends on explicit Flask routes in `pages.py` when deployed behind Flask.

## 3) Frontend serving behavior

- Public page routes serve SPA `index.html`.
- Deep-link fallback is handled in `pages.py` for non-API paths.
- Stripe checkout redirects directly to SPA page query-state.

## 4) Remaining migration work (high priority)

1. Complete admin backend parity with SPA expectations:
	- implement/restore `/api/admin/reports`
	- implement/restore `/api/admin/tutors` (+ update/delete by ID)
	- implement/restore `/api/admin/disputes` (+ status update)
2. Decide final strategy for SPA deep-link handling:
	- keep catch-all fallback to SPA index for non-API paths.
3. Add test coverage for:
	- core API happy paths and validation errors
	- purchase/redeem/complete flow
	- reminder processing behavior
4. Finalize deprecation criteria for remaining template fallbacks.

## 5) Legacy cleanup milestones

Milestone A (stabilize):

- ensure every SPA route needed in production is reachable from Flask deployment.

Milestone B (parity):

- complete missing admin API surface.

Milestone C (deprecation):

- remove any remaining dead legacy POST-only routes/files (if no external callers rely on them).

## 6) Deployment checklist

1. Build SPA: `cd web && npm run build`
2. Run Flask with production env flags.
3. Verify `APP_ENV` and API/env credentials are configured.
4. Smoke-test routes:
	- public pages
	- tutor/session flows
	- admin/moderation pages
5. Verify API health:
	- `/api/health`
	- `/api/v1/health`
	- `/api/v1/openapi.json`
