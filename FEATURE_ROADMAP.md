# Feature Roadmap (Post-Migration)

## Product goals
- Improve booking reliability.
- Increase tutor quality and response speed.
- Make operations measurable.

## Prioritized feature set

## P0 (High impact, build first)
1. Session status timeline
   - States: purchased → redeemed → scheduled → completed.
   - Users can track where their session is in real time.
2. Tutor availability slots
   - Structured availability instead of free-text schedule.
   - Reduces booking friction and back-and-forth email.
3. Booking confirmation + reminders
   - Email reminder 24h and 1h before session.
   - Improves completion rates.
4. Unified error/success UX
   - Consistent validation and error messages across forms.

## P1 (Retention + quality)
1. Tutor profile quality score
   - Profile completeness + response rate + session completion history.
2. Student feedback after session
   - 1–5 rating and optional note.
3. Redeem code helper
   - Code format validation and “copy ID” support.
4. Session history dashboard
   - Students and tutors can see past sessions.

## P2 (Scale + operations)
1. Admin console
   - Manage tutors, review reports, resolve disputes.
2. Tutor moderation workflow
   - Approve/reject new tutor applications.
3. Analytics dashboard
   - Funnel: purchase → redeem → complete.
4. Waitlist and tutor matching
   - Recommend best-fit tutor by timezone + availability.

## Suggested technical enablers
- API versioning (`/api/v1/*`).
- Event logging for key actions.
- Background jobs for async email/reminders.
- Form schema validation (frontend + backend).
- Typed API contracts (TypeScript or OpenAPI).

## Milestones
- Milestone 1 (2 weeks): Complete P0 core flows in React.
- Milestone 2 (2–3 weeks): Add P1 quality and retention.
- Milestone 3 (3+ weeks): Admin + analytics from P2.

## Success metrics
- Redeem completion rate.
- Session completion rate.
- Tutor response time.
- Repeat booking rate.
- Support ticket volume per 100 sessions.
