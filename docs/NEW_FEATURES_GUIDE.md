# New Features Guide

This guide documents the recently completed features in the SPA and how they work.

## 1) Session Status Timeline

### Route
- `/session-status`

### What it does
- Accepts a Purchase Code (`cs_test_...` or `cs_live_...`).
- Fetches timeline state from backend.
- Shows step-by-step status:
  - purchased
  - redeemed
  - scheduled
  - completed

### Backend API
- `GET /api/session-status/<purchase_code>`

---

## 2) Session History Dashboard

### Route
- `/session-history`

### What it does
- Student view: lookup by Purchase Code.
- Tutor view: lookup by Tutor ID.
- Displays session progress and schedule/completion details.

### Backend APIs
- `GET /api/session-history/student/<purchase_code>`
- `GET /api/session-history/tutor/<tutor_id>`

---

## 3) Analytics Dashboard

### Route
- `/analytics-dashboard`

### What it does
- Shows funnel metrics:
  - Purchased
  - Redeemed
  - Completed
- Shows conversion rates and drop-off:
  - Purchase → Redeem
  - Redeem → Complete
  - Purchase → Complete

### Backend API
- `GET /api/analytics/funnel`

---

## 4) Tutor Moderation Workflow

### Route
- `/moderate-tutors`

### What it does
- Lists pending tutor applications.
- Allows Approve/Reject actions.
- Shows approved and rejected lists.

### Backend APIs
- `GET /api/admin/tutor-applications?status=pending|approved|rejected`
- `POST /api/admin/tutor-applications/<tutor_id>/approve`
- `POST /api/admin/tutor-applications/<tutor_id>/reject`

---

## 5) Admin Console

### Route
- `/admin`

### What it does
- Loads reports summary.
- Lists tutors with inline edit/delete.
- Lists disputes with status/notes update.

### Backend APIs
- `GET /api/admin/reports`
- `GET /api/admin/tutors`
- `PATCH /api/admin/tutors/<tutor_id>`
- `DELETE /api/admin/tutors/<tutor_id>`
- `GET /api/admin/disputes`
- `PATCH /api/admin/disputes/<dispute_id>`

### Auth
- Requires `ADMIN_API_KEY`.
- Send key as header: `X-Admin-Key: <ADMIN_API_KEY>`.
- SPA supports using query param on first load:
  - `/admin?admin_key=<ADMIN_API_KEY>`

---

## 6) Access Guard for Admin/Moderation Nav

### Behavior
- `Admin` and `Moderate` navigation links are only shown when an admin key is present:
  - in URL query (`admin_key`) or
  - in browser local storage (stored from prior admin login).

### How it works
1. Open `/admin?admin_key=<ADMIN_API_KEY>` once.
2. SPA stores key in local storage.
3. Admin/Moderation links remain visible in nav for that browser.
4. Use **Sign out Admin** in `/admin` to clear local key and hide Admin/Moderation links.

---

## 7) Completed Partial Features

### Complete Session Feedback
- Route: `/complete-session`
- Added fields:
  - Rating (1-5)
  - Optional feedback note
- Sent to backend in completion request.

Backend API:
- `POST /api/complete-session`

### Structured Tutor Availability in Signup
- Route: `/new-tutor`
- Replaced free-text schedule with availability slots:
  - day, start, end
  - add/remove slots
  - client-side validation for valid ranges

Backend support:
- `POST /api/tutors` accepts `availability_slots`
- `POST /api/v1/tutors` now accepts `availability_slots` or `schedule`

---

## 8) Quick Test Checklist

1. Build frontend:
   - `cd web && npm run build`
2. Open routes and verify:
   - `/session-status`
   - `/session-history`
   - `/analytics-dashboard`
   - `/moderate-tutors`
   - `/admin`
3. For admin pages:
   - open with `/admin?admin_key=<ADMIN_API_KEY>`
   - verify reports/tutors/disputes load
4. Verify nav guard:
   - remove local storage key and reload
   - Admin/Moderate links should hide
