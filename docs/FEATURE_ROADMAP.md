# Feature Roadmap (From Current Code)

This roadmap assumes the current implementation state and focuses on closing known product/engineering gaps.

## Product goals

- Improve end-to-end session conversion (purchase → redeem → complete).
- Reduce operational risk in admin/moderation tooling.
- Increase confidence in production behavior through tests and observability.

## P0 (must-have next)

1. Admin API parity for SPA admin console
   - Implement missing `/api/admin/reports`, `/api/admin/tutors`, `/api/admin/disputes` route set expected by frontend.
2. SPA route reliability in Flask deployment
   - Ensure deep links are consistently served (explicit routes or catch-all strategy).
3. Core test baseline
   - Add API integration tests for purchase/redeem/complete/session-status.
4. Reminder flow validation
   - Add tests/monitoring around 24h and 1h reminder send behavior.

## P1 (quality + maintainability)

1. API contract hardening
   - Keep `/api/*` request/response contracts documented and in sync with implementation.
2. Observability upgrades
   - Add structured error metrics dashboards and route-level failure alarms.
3. Data migration hygiene
   - Replace runtime schema patch patterns with explicit migrations where practical.
4. Frontend modularization
   - Split very large `web/src/App.jsx` into route-level modules/components.

## P2 (growth)

1. Admin auth model beyond shared key
   - Move from static `ADMIN_API_KEY` toward role-based auth/session model.
2. Booking intelligence improvements
   - Smarter waitlist matching and recommendation explanations.
3. Reporting expansion
   - Add trend charts and cohort-based completion metrics.
4. User communications
   - Expand transactional email templates and delivery tracking.

## Success metrics

- Purchase → redeem conversion rate.
- Redeem → complete conversion rate.
- Reminder delivery success rate.
- Admin task resolution time.
- API error rate by endpoint.
