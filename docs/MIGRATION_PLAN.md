# React + Tailwind Migration Plan

## Target Architecture
- Keep Flask as backend/API layer.
- Move UI from Jinja templates to React (`web/`) with Tailwind CSS.
- Expose backend capabilities through JSON endpoints under `/api/*`.
- In production, serve `web/dist` via Flask (phase 2/3).

## Why this approach
- Low-risk: existing Flask pages keep working during migration.
- Faster iteration: modern component-based frontend.
- Future-proof: API-first backend allows mobile app or admin panel reuse.

## Route Migration Map

| Current route | Current rendering | React route (new) | API needed |
|---|---|---|---|
| `/` | Jinja | `/` | Optional metrics/content API |
| `/about-us` | Jinja | `/about-us` | none |
| `/tutors` | Jinja | `/tutors` | `/api/tutors` ✅ |
| `/new-tutor` | Jinja form | `/new-tutor` | `/api/tutors` `POST` |
| `/purchase-session` | Jinja + Stripe redirect | `/purchase-session` | `/api/create-checkout-session` |
| `/redeem-session` | Jinja form | `/redeem-session` | `/api/redeem-session` |
| `/complete-session` | Jinja form | `/complete-session` | `/api/complete-session` |
| `/contact-us` | Jinja | `/contact-us` | Optional ticket API |
| `/disclosure` | Jinja | `/disclosure` | none |

## Recommended Migration Phases

### Phase 1: Foundation (now)
- ✅ Create React + Vite app in `web/`.
- ✅ Add Tailwind CSS.
- ✅ Add React Router route skeleton.
- ✅ Add API base endpoints (`/api/health`, `/api/tutors`).
- ✅ Move Flask app into package-based architecture (`backend/*`) with app factory.

### Phase 2: Core user flows
1. ✅ Implement purchase flow page with Stripe checkout trigger.
2. ✅ Implement redeem flow with form validation + success/error states.
3. ✅ Implement complete flow with validation + status updates.
4. ✅ Replace tutor onboarding form (`/new-tutor`) with React form and backend API.
5. ✅ Migrate `/about-us`, `/contact-us`, `/disclosure` from placeholders to React pages.

### Phase 3: Production integration
1. ✅ Build frontend (`npm run build` in `web/`).
2. ✅ Configure Flask to serve built assets and SPA fallback route.
3. ✅ Keep legacy Jinja routes behind a feature flag for rollback.
4. ✅ Add monitoring/error foundations (request IDs, structured request logs, API error envelope).

### Phase 4: Quality and scale
- [ ] Add tests (frontend unit + backend API integration).
- [ ] Add auth/admin moderation features.
- [x] Add analytics dashboard.
- ✅ Add repository layer (`backend/repos`) and separate DB access from domain logic.
- ✅ Add request payload validation helpers for API routes.

## Backend API checklist
- [x] `GET /api/health`
- [x] `GET /api/tutors`
- [x] `POST /api/tutors`
- [x] `POST /api/create-checkout-session`
- [x] `POST /api/redeem-session`
- [x] `POST /api/complete-session`
- [x] `GET /api/analytics/funnel`
- [x] unified success/error format (`ok`, `data`, `message`, `error.code`, `error.message`)
- [x] centralized API error handlers
- [x] request payload validation helpers
- [x] request ID propagation (`X-Request-ID`)

## Design system guidelines
- Use Tailwind utility classes only in React UI.
- Extract repeated patterns into shared components (`Button`, `Card`, `SectionHeader`, `FormField`).
- Define tokens in Tailwind theme for spacing, radius, typography scale, and brand colors.
- Keep responsive breakpoints mobile-first.

## Definition of Done for full migration
- All public pages are React routes.
- All forms submit to backend JSON APIs.
- Bootstrap/Jinja user flows can be toggled off via SPA feature flag (`USE_SPA_FRONTEND=1`).
- Lighthouse performance/accessibility targets are met.
- Legacy templates can be removed safely.

## Current rollout status
- Backend is fully package-based with route, domain, repo, service, API, and observability layers.
- React routes are implemented for home, tutors, tutor onboarding, purchase, redeem, complete, about, contact, and disclosure.
- API endpoints used by React are implemented and standardized.
- SPA rollout is now controlled by `USE_SPA_FRONTEND`:
	- default is SPA-first (`USE_SPA_FRONTEND=1`)
	- `USE_SPA_FRONTEND=0` → legacy Jinja pages
	- `USE_SPA_FRONTEND=1` → Flask serves React build (`web/dist`) for public routes
- Legacy template outcome routes can be phased out with `CLEAN_LEGACY=1`:
	- legacy template-only responses redirect to SPA routes
	- old form POST entrypoints redirect to SPA pages
