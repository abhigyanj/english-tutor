# Tutor Website

<div align="center">
  <img src="web/public/og-image.png" alt="English Conversation Practice" width="520" />

  <p><strong>An end-to-end platform for running affordable online English tutoring.</strong></p>
  <p>Discover tutors, pay securely, schedule sessions, track progress, match waitlisted learners, and manage the service—all in one product.</p>

  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&amp;logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Flask-3-black?logo=flask" alt="Flask 3" />
  <img src="https://img.shields.io/badge/Stripe-Payments-635BFF?logo=stripe&amp;logoColor=white" alt="Stripe payments" />
</div>

## What I built

I set out to build more than a landing page for a tutoring service. Tutor Website models the complete journey around a real lesson: finding the right tutor, paying for a session, booking a time across time zones, receiving confirmations and reminders, completing the lesson, and leaving feedback.

Behind that learner experience is a second product for tutors and operators, with tutor applications, availability management, moderation, quality signals, waitlist matching, session history, and funnel analytics.

The result is a full-stack product with real business workflows—not just a collection of disconnected screens.

## The full journey

`Discover a tutor` → `Purchase with Stripe` → `Receive a booking code` → `Choose a time` → `Attend the lesson` → `Complete and review`

Every stage has its own UI, API, validation, persistence, and status tracking. A learner can return later with their purchase code to see where their session is in the journey.

## Highlights

| Area | What makes it interesting |
| --- | --- |
| **Tutor discovery** | Browse tutor profiles, filter by availability, and surface quality signals such as profile completeness, response rate, and completion history. |
| **Payments that lead somewhere** | Stripe Checkout is connected to webhook-based fulfilment, purchase-code delivery, redemption, and scheduling—not just a payment button. |
| **Time-zone-aware scheduling** | Tutor availability is converted into bookable UTC slots so learners and tutors can coordinate across regions reliably. |
| **Smart waitlist matching** | Learners are ranked against tutors using availability overlap first, then time-zone distance, with deterministic tie-breaking. |
| **Tutor onboarding and moderation** | Tutors submit structured profiles and availability, then move through pending, approved, or rejected moderation states. |
| **Session lifecycle** | Sessions progress through purchased, redeemed, scheduled, and completed states, with history views and feedback at the end. |
| **Operational visibility** | Funnel analytics reveal purchases, redemptions, completions, conversion rates, and where learners drop off. |
| **Automated communication** | Booking confirmations and reminders are queued asynchronously so email work does not block user requests. |

## Product surfaces

### For learners

- Tutor directory and availability discovery
- Secure session purchase through Stripe
- Purchase-code redemption and lesson scheduling
- Session status timeline and history
- Waitlist registration and tutor matches
- Free consultation, FAQ, contact, and feedback flows

### For tutors

- Tutor application and structured availability submission
- Profile quality and performance signals
- Booking notifications and session history
- Moderated onboarding before public listing

### For operators

- Tutor application moderation
- Conversion-funnel analytics
- Admin-key-protected management surfaces
- Reminder processing and asynchronous email delivery
- PostgreSQL persistence with Supabase-compatible connections

## Engineering I am proud of

- **A real domain model:** tutoring orders, bookings, feedback, availability, waitlist entries, and session timelines are represented as distinct concepts rather than one oversized data object.
- **Layered backend design:** Flask routes handle HTTP, domain modules hold business rules, repositories own database access, and integrations isolate Stripe and email services.
- **Reliable payment fulfilment:** Stripe webhooks finalize purchases server-side instead of trusting the browser redirect.
- **Consistent APIs:** success and error responses share a predictable envelope, with centralized validation and request IDs for easier debugging.
- **One deployable product:** the React SPA can run independently during development or be built and served by Flask in production.
- **Security-conscious defaults:** secrets stay in environment variables, admin credentials never travel in URLs, and the repository uses secret scanning and push protection.

## Built with

- **Frontend:** React 19, Vite, Tailwind CSS
- **Backend:** Python, Flask, Gunicorn
- **Data:** PostgreSQL / Supabase, psycopg
- **Payments:** Stripe Checkout and webhooks
- **Email:** Resend with asynchronous delivery jobs
- **Deployment:** Vercel or Render

## Current status

Tutor Website is an active open-source project and a substantial working prototype. The core tutor, purchase, redemption, scheduling, completion, history, analytics, waitlist, and moderation APIs are implemented.

Some of the broader admin-console screens are still being connected to their final backend endpoints. Use Stripe test credentials and a non-production database when exploring the project locally.

## Run it locally

### Backend

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env
python app.py
```

Add your development credentials to `.env`. At minimum, the full payment and persistence flows require `STRIPE_KEY`, `STRIPE_WEBHOOK_SECRET`, `PRICE_ID`, and `DATABASE_URL`.

### Frontend

```bash
cd web
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The API health endpoint is available at `/api/health`.

<details>
<summary><strong>Architecture and deployment notes</strong></summary>

### Project structure

- `app.py` — Flask application entry point
- `backend/routes/` — page and API routes
- `backend/domain/` — tutoring, session, availability, and matching rules
- `backend/repos/` — PostgreSQL persistence
- `backend/integrations/` — Stripe and email integrations
- `web/` — React single-page application
- `docs/` — feature, architecture, migration, and roadmap guides

### Production-style local build

```bash
cd web
npm run build
cd ..
python app.py
```

Flask serves the built SPA and keeps backend endpoints under `/api/*`.

### Deployment

The repository includes `vercel.json` for a Flask-served SPA on Vercel. It can also run on Render with:

```text
Build: pip install -r requirements.txt && cd web && npm ci && npm run build
Start: gunicorn app:app --bind 0.0.0.0:$PORT --workers 2 --threads 4 --timeout 120
```

For serverless deployments, use `SUPABASE_POOLER_URL` when available. Long-running reminder workers are disabled automatically on Vercel.

More detail is available in [`docs/CODEBASE_GUIDE.md`](docs/CODEBASE_GUIDE.md) and [`docs/NEW_FEATURES_GUIDE.md`](docs/NEW_FEATURES_GUIDE.md).

</details>

## Contributing

Ideas, fixes, and improvements are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Please report vulnerabilities privately using the process in [SECURITY.md](SECURITY.md).

## License

Built by Abhigyan Jaiswal and released under the [MIT License](LICENSE).
