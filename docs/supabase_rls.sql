alter table public.orders enable row level security;
alter table public.bookings enable row level security;
alter table public.session_feedback enable row level security;
alter table public.disputes enable row level security;
alter table public.waitlist_entries enable row level security;
alter table public.tutors enable row level security;

revoke all on public.orders from anon, authenticated;
revoke all on public.bookings from anon, authenticated;
revoke all on public.session_feedback from anon, authenticated;
revoke all on public.disputes from anon, authenticated;
revoke all on public.waitlist_entries from anon, authenticated;
revoke all on public.tutors from anon, authenticated;
