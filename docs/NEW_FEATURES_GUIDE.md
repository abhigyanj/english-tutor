# Feature Guide (As Implemented)

This document maps user-facing features to the exact frontend pages and backend APIs that currently exist.

## 1) Tutor discovery

Frontend:

- Route: `/tutors`
- File: `web/src/App.jsx` (`TutorsPage`)

Backend:

- `GET /api/tutors`
- `GET /api/tutors/<tutor_id>`

Notes:

- Tutor payload includes quality scoring (`score`, `completeness`, `response_rate`, `completion_history`).

## 2) Tutor onboarding

Frontend:

- Route: `/new-tutor`
- File: `web/src/App.jsx` (`NewTutorPage`)

Backend:

- `POST /api/tutors`
- v1 equivalent: `POST /api/v1/tutors`

Notes:

- Supports structured `availability_slots`; falls back to `schedule` when needed.
- New tutor records are created with `pending` moderation status.

## 3) Session purchase flow

Frontend:

- Route: `/purchase-session`
- File: `web/src/App.jsx` (`PurchaseSessionPage`)

Backend:

- `POST /api/create-checkout-session`
- v1 equivalent: `POST /api/v1/create-checkout-session`
- `POST /api/stripe/webhook` (finalizes checkout completion and purchase-code email delivery)

Flow:

- Stripe redirects back to `/purchase-session` with query status.
- Server-side fulfillment runs through Stripe webhook events.

## 4) Session redemption + scheduling

Frontend:

- Route: `/redeem-session`
- File: `web/src/App.jsx` (`RedeemSessionPage`)

Backend:

- `POST /api/redeem-session`
- v1 equivalent: `POST /api/v1/redeem-session`

Behavior:

- Validates purchase code and tutor ID.
- Persists booking with `session_start_utc`.
- Sends booking confirmation emails to learner and tutor.

## 5) Session completion + feedback

Frontend:

- Route: `/complete-session`
- File: `web/src/App.jsx` (`CompleteSessionPage`)

Backend:

- `POST /api/complete-session`
- v1 equivalent: `POST /api/v1/complete-session`

Behavior:

- Accepts rating (1–5) and optional note in `/api/*`.
- Marks order as completed and updates tutor hour metrics.

## 6) Session status timeline

Frontend:

- Route: `/session-status`
- File: `web/src/App.jsx` (`SessionStatusPage`)

Backend:

- `GET /api/session-status/<purchase_code>`
- v1 equivalent: `GET /api/v1/session-status/<purchase_code>`

Timeline states:

- purchased → redeemed → scheduled → completed

## 7) Session history dashboard

Frontend:

- Route: `/session-history`
- File: `web/src/App.jsx` (`SessionHistoryPage`)

Backend:

- `GET /api/session-history/student/<purchase_code>`
- `GET /api/session-history/tutor/<tutor_id>`

## 8) Analytics dashboard

Frontend:

- Route: `/analytics-dashboard`
- File: `web/src/App.jsx` (`AnalyticsDashboardPage`)

Backend:

- `GET /api/analytics/funnel`

Metrics:

- Purchased, redeemed, completed counts
- Conversion rates and drop-off totals

## 9) Waitlist matching

Frontend:

- Route: `/waitlist`
- File: `web/src/App.jsx` (`WaitlistPage`)

Backend:

- `POST /api/waitlist`
- `GET /api/waitlist/<entry_id>/matches`

Matching strategy:

- Availability overlap in UTC week minutes, then timezone distance, then tutor name.

## 10) Tutor moderation

Frontend:

- Route: `/moderate-tutors`
- File: `web/src/App.jsx` (`TutorModerationPage`)

Backend:

- `GET /api/admin/tutor-applications?status=pending|approved|rejected`
- `POST /api/admin/tutor-applications/<tutor_id>/approve`
- `POST /api/admin/tutor-applications/<tutor_id>/reject`

## 11) Admin console status

Frontend:

- Route: `/admin`
- File: `web/src/App.jsx` (`AdminConsolePage`)

Current backend state:

- Frontend expects routes like `/api/admin/reports`, `/api/admin/tutors`, `/api/admin/disputes`.
- Those specific `/api/*` admin endpoints are not currently implemented in `backend/routes/api_v2.py`.

Implication:

- Admin UI route exists in SPA, but complete data operations depend on endpoints that are not yet wired.

## 12) Feature verification checklist

1. Run backend (`python app.py`) and frontend (`cd web && npm run dev`).
2. Verify tutor list + onboarding.
3. Verify purchase → redeem → complete flow with valid purchase codes.
4. Verify session status and history views.
5. Verify analytics and waitlist pages.
6. Verify tutor moderation approve/reject actions.
