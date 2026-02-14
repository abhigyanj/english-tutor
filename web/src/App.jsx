import { useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'

const ADMIN_KEY_STORAGE_KEY = 'admin_api_key'

async function parseApiResponse(response) {
  const payload = await response.json()

  if (!response.ok || payload.ok === false) {
    const message = payload?.error?.message || 'Request failed'
    throw new Error(message)
  }

  return payload
}

const navSections = [
  {
    label: 'Explore',
    items: [
      { to: '/', label: 'Home' },
      { to: '/about-us', label: 'About' },
      { to: '/tutors', label: 'Tutors' },
      { to: '/contact-us', label: 'Contact' },
    ],
  },
  {
    label: 'Sessions',
    items: [
      { to: '/session-status', label: 'Status' },
      { to: '/session-history', label: 'History' },
      { to: '/purchase-session', label: 'Purchase' },
      { to: '/redeem-session', label: 'Redeem' },
      { to: '/complete-session', label: 'Complete' },
    ],
  },
  {
    label: 'Community',
    items: [
      { to: '/waitlist', label: 'Waitlist' },
      { to: '/new-tutor', label: 'Join as Tutor' },
      { to: '/analytics-dashboard', label: 'Analytics' },
    ],
  },
  {
    label: 'Admin',
    items: [
      { to: '/moderate-tutors', label: 'Moderate' },
      { to: '/admin', label: 'Admin' },
    ],
  },
]

const inputClassName =
  'w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100'

const primaryButtonClassName =
  'inline-flex items-center justify-center rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60'

const purchaseCodePattern = /^cs_(test|live)_[A-Za-z0-9]+$/
const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

function getStoredAdminKey() {
  try {
    return localStorage.getItem(ADMIN_KEY_STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

function setStoredAdminKey(value) {
  try {
    const cleaned = String(value || '').trim()
    if (!cleaned) {
      localStorage.removeItem(ADMIN_KEY_STORAGE_KEY)
      return
    }
    localStorage.setItem(ADMIN_KEY_STORAGE_KEY, cleaned)
  } catch {
    return
  }
}

function isValidPurchaseCode(value) {
  return purchaseCodePattern.test(String(value || '').trim())
}

function StatusMessage({ tone = 'success', children, className = '' }) {
  const toneClassName = {
    success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    warning: 'border-amber-200 bg-amber-50 text-amber-900',
    error: 'border-rose-200 bg-rose-50 text-rose-800',
    info: 'border-indigo-200 bg-indigo-50 text-indigo-900',
  }[tone]

  const ariaLive = tone === 'error' ? 'assertive' : 'polite'
  const role = tone === 'error' ? 'alert' : 'status'

  return (
    <div role={role} aria-live={ariaLive} className={`rounded-2xl border px-4 py-3 text-sm ${toneClassName} ${className}`}>
      {children}
    </div>
  )
}

function EmptyState({ title, description }) {
  return (
    <div role="status" aria-live="polite" className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 px-4 py-6 text-center">
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      <p className="mt-1 text-sm text-slate-600">{description}</p>
    </div>
  )
}

function PageIntro({ badge, title, description, actions }) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm backdrop-blur sm:p-8">
      {badge ? (
        <p className="mb-3 inline-flex rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          {badge}
        </p>
      ) : null}
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
      {description ? <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">{description}</p> : null}
      {actions ? <div className="mt-5 flex flex-wrap gap-3">{actions}</div> : null}
    </section>
  )
}

function Layout({ children }) {
  const location = useLocation()
  const [hasAdminAccess, setHasAdminAccess] = useState(false)
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false)

  useEffect(() => {
    const queryAdminKey = new URLSearchParams(location.search).get('admin_key') || ''
    const storedAdminKey = getStoredAdminKey()
    const activeAdminKey = String(queryAdminKey || storedAdminKey || '').trim()

    if (queryAdminKey.trim()) {
      setStoredAdminKey(queryAdminKey)
    }

    setHasAdminAccess(Boolean(activeAdminKey))
  }, [location.search])

  useEffect(() => {
    setIsMobileNavOpen(false)
  }, [location.pathname, location.search])

  const visibleNavSections = navSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => {
        if (item.to === '/admin' || item.to === '/moderate-tutors') {
          return hasAdminAccess
        }
        return true
      }),
    }))
    .filter((section) => section.items.length > 0)

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-50 text-slate-900">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-[-220px] h-[560px] w-[900px] -translate-x-1/2 rounded-full bg-indigo-100/50 blur-3xl" />
        <div className="absolute bottom-[-240px] right-[-180px] h-[420px] w-[420px] rounded-full bg-emerald-100/40 blur-3xl" />
      </div>

      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
            English Conversation Practice
          </Link>
          <button
            type="button"
            className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 focus-visible:ring-offset-2 lg:hidden"
            aria-expanded={isMobileNavOpen}
            aria-controls="site-mobile-nav"
            onClick={() => setIsMobileNavOpen((current) => !current)}
          >
            {isMobileNavOpen ? 'Close' : 'Menu'}
          </button>

          <nav className="hidden items-center gap-2 text-sm lg:flex">
            {visibleNavSections.map((section) => (
              <div key={section.label} className="flex items-center gap-1 rounded-2xl border border-slate-200 bg-white/75 px-2 py-1">
                <span className="px-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{section.label}</span>
                {section.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `rounded-full px-3 py-1.5 font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 focus-visible:ring-offset-2 ${
                        isActive
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
            ))}
          </nav>
        </div>

        {isMobileNavOpen ? (
          <nav id="site-mobile-nav" className="border-t border-slate-200/80 px-4 pb-4 pt-3 lg:hidden">
            <div className="mx-auto grid max-w-6xl gap-3">
              {visibleNavSections.map((section) => (
                <div key={section.label} className="rounded-2xl border border-slate-200 bg-white/85 p-3">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{section.label}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {section.items.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        className={({ isActive }) =>
                          `rounded-full px-3 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 focus-visible:ring-offset-2 ${
                            isActive
                              ? 'bg-slate-900 text-white shadow-sm'
                              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                          }`
                        }
                      >
                        {item.label}
                      </NavLink>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </nav>
        ) : null}
      </header>

      <main className="relative mx-auto max-w-6xl px-4 py-6 sm:py-10">{children}</main>
    </div>
  )
}

function SectionCard({ title, children }) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white/85 p-6 shadow-sm backdrop-blur sm:p-7">
      <h2 className="mb-3 text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">{title}</h2>
      <div className="text-slate-700">{children}</div>
    </section>
  )
}

function HomePage() {
  return (
    <div className="space-y-6">
      <PageIntro
        badge="Conversation platform"
        title="Practice English with confidence"
        description="A simple platform for learners and volunteer tutors to run affordable 1-on-1 English speaking sessions. Students can purchase quickly, get matched with a tutor, and track each step from checkout to completion."
        actions={[
          <Link key="purchase" className={primaryButtonClassName} to="/purchase-session">
            Start with a session
          </Link>,
          <Link
            key="learn"
            className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
            to="/about-us"
          >
            Learn more
          </Link>,
        ]}
      />

      <div className="grid gap-6 md:grid-cols-2">
        <SectionCard title="For Tutors">
          <p className="mb-4 text-sm leading-6 text-slate-600">
            Apply as a volunteer tutor, receive student requests, schedule sessions, and log completions in one place.
          </p>
          <Link className={primaryButtonClassName} to="/new-tutor">
            Become a Tutor
          </Link>
        </SectionCard>
        <SectionCard title="For Students">
          <p className="mb-4 text-sm leading-6 text-slate-600">
            Buy a session, redeem your code, connect with a tutor, and complete practical conversation practice at low cost.
          </p>
          <Link className={primaryButtonClassName} to="/purchase-session">
            Purchase Session
          </Link>
        </SectionCard>
      </div>

      <SectionCard title="How the website works">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Step 1</p>
            <h3 className="mt-2 text-base font-semibold text-slate-900">Purchase</h3>
            <p className="mt-1 text-sm text-slate-700">Students purchase a session and receive a secure session code.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Step 2</p>
            <h3 className="mt-2 text-base font-semibold text-slate-900">Redeem & connect</h3>
            <p className="mt-1 text-sm text-slate-700">Students redeem the code and get tutor details to arrange a time.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Step 3</p>
            <h3 className="mt-2 text-base font-semibold text-slate-900">Complete & track</h3>
            <p className="mt-1 text-sm text-slate-700">After the session, completion is recorded so progress is transparent.</p>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="CAS / IB information for tutors">
        <p className="text-sm leading-6 text-slate-600">
          Many tutors join through an IB mindset of service. If your school accepts tutoring as CAS service, you can use your completed tutoring records here to support reflections and supervisor discussions.
        </p>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
          <li>Log each completed conversation session through the platform flow.</li>
          <li>Use your session history as supporting evidence for consistency and impact.</li>
          <li>Confirm requirements with your own school CAS coordinator before submission.</li>
        </ul>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link className={primaryButtonClassName} to="/new-tutor">
            Join as a Tutor
          </Link>
          <Link
            className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
            to="/session-history"
          >
            View Session History
          </Link>
        </div>
      </SectionCard>
    </div>
  )
}

function TutorsPage() {
  const [tutors, setTutors] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [copiedTutorId, setCopiedTutorId] = useState('')

  useEffect(() => {
    fetch('/api/tutors')
      .then(parseApiResponse)
      .then((payload) => setTutors(payload.data?.tutors || []))
      .catch(() => setError('Unable to load tutors right now.'))
      .finally(() => setIsLoading(false))
  }, [])

  return (
    <div className="space-y-6">
      <PageIntro
        badge="Find your tutor"
        title="Tutor Directory"
        description="Browse active tutors, compare profile quality, and choose who you want to learn with."
      />

      <SectionCard title="Available Tutors">
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="h-11 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : null}

        {!isLoading && error ? <StatusMessage tone="error" className="mb-4">{error}</StatusMessage> : null}

        {!isLoading && copiedTutorId ? (
          <StatusMessage tone="info" className="mb-4">
            Copied Tutor ID: <span className="font-semibold">{copiedTutorId}</span>
          </StatusMessage>
        ) : null}

        {!isLoading && !error && tutors.length === 0 ? (
          <EmptyState title="No tutors listed yet" description="Check back shortly or join as a tutor to get started." />
        ) : null}

        {!isLoading && !error && tutors.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th scope="col" className="px-3 py-2.5 font-medium">Name</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Tutor ID</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Timezone</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Quality Score</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Completeness</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Response Rate</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Completion History</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tutors.map((tutor) => (
                  <tr key={tutor.id} className="border-b border-slate-100 hover:bg-slate-50/70">
                    <td className="px-3 py-3 font-medium text-slate-900">{tutor.name}</td>
                    <td className="px-3 py-3">{tutor.id}</td>
                    <td className="px-3 py-3">{tutor.timezone}</td>
                    <td className="px-3 py-3 font-semibold text-slate-900">{tutor.quality?.score ?? 0}/100</td>
                    <td className="px-3 py-3">{tutor.quality?.completeness ?? 0}%</td>
                    <td className="px-3 py-3">{tutor.quality?.response_rate ?? 0}%</td>
                    <td className="px-3 py-3">{tutor.quality?.completion_history ?? 0}%</td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        aria-label={`Copy Tutor ID for ${tutor.name}`}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                        onClick={async () => {
                          await navigator.clipboard.writeText(String(tutor.id))
                          setCopiedTutorId(String(tutor.id))
                          setTimeout(() => setCopiedTutorId(''), 1200)
                        }}
                      >
                        Copy ID
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </SectionCard>
    </div>
  )
}

function WaitlistPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    timezone: '',
    notes: '',
    availability_slots: [{ day: 'Monday', start: '09:00', end: '10:00' }],
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [waitlistId, setWaitlistId] = useState('')
  const [matches, setMatches] = useState([])

  const updateField = (name, value) => {
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  const updateSlotField = (index, name, value) => {
    setForm((previous) => {
      const nextSlots = [...previous.availability_slots]
      nextSlots[index] = { ...nextSlots[index], [name]: value }
      return { ...previous, availability_slots: nextSlots }
    })
  }

  const addSlot = () => {
    setForm((previous) => ({
      ...previous,
      availability_slots: [...previous.availability_slots, { day: 'Monday', start: '09:00', end: '10:00' }],
    }))
  }

  const removeSlot = (index) => {
    setForm((previous) => {
      if (previous.availability_slots.length <= 1) {
        return previous
      }
      return {
        ...previous,
        availability_slots: previous.availability_slots.filter((_, slotIndex) => slotIndex !== index),
      }
    })
  }

  const validateForm = () => {
    if (!form.name.trim() || !form.email.trim() || !form.timezone.trim()) {
      return 'Please fill in name, email, and timezone.'
    }

    if (!Array.isArray(form.availability_slots) || form.availability_slots.length === 0) {
      return 'Please add at least one availability slot.'
    }

    for (const slot of form.availability_slots) {
      if (!slot.day || !slot.start || !slot.end) {
        return 'All availability slots must include day, start, and end time.'
      }
      if (slot.start >= slot.end) {
        return 'Each availability slot must have start time before end time.'
      }
    }

    return ''
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccessMessage('')

    const validationError = validateForm()
    if (validationError) {
      setError(validationError)
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          timezone: form.timezone.trim(),
          notes: form.notes.trim(),
          availability_slots: form.availability_slots,
        }),
      })

      const payload = await parseApiResponse(response)
      const data = payload.data || {}
      const entry = data.waitlist_entry || {}

      setWaitlistId(entry.id ? String(entry.id) : '')
      setMatches(Array.isArray(data.matches) ? data.matches : [])
      setSuccessMessage(payload.message || 'You were added to the waitlist.')
    } catch (submitError) {
      setError(submitError.message || 'Unable to join the waitlist right now.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageIntro
        badge="Tutor Matching"
        title="Join the waitlist"
        description="Share your timezone and weekly availability, and we’ll show the best tutor matches by overlap."
      />

      <SectionCard title="Waitlist Form">
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="waitlist-name" className="mb-1 block text-sm font-medium text-slate-700">
                Name
              </label>
              <input
                id="waitlist-name"
                value={form.name}
                onChange={(event) => updateField('name', event.target.value)}
                className={inputClassName}
                placeholder="Your full name"
                required
              />
            </div>
            <div>
              <label htmlFor="waitlist-email" className="mb-1 block text-sm font-medium text-slate-700">
                Email
              </label>
              <input
                id="waitlist-email"
                type="email"
                value={form.email}
                onChange={(event) => updateField('email', event.target.value)}
                className={inputClassName}
                placeholder="you@example.com"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="waitlist-timezone" className="mb-1 block text-sm font-medium text-slate-700">
              Timezone
            </label>
            <input
              id="waitlist-timezone"
              value={form.timezone}
              onChange={(event) => updateField('timezone', event.target.value)}
              className={inputClassName}
              placeholder="e.g. UTC+5.5, -8, Asia/Tokyo"
              required
            />
            <p className="mt-1 text-xs text-slate-500">Use UTC offset or IANA timezone name.</p>
          </div>

          <div>
            <p className="mb-2 block text-sm font-medium text-slate-700">Availability Slots</p>
            <div className="space-y-3">
              {form.availability_slots.map((slot, index) => (
                <div key={`${slot.day}-${index}`} className="grid gap-2 sm:grid-cols-4">
                  <select
                    value={slot.day}
                    onChange={(event) => updateSlotField(index, 'day', event.target.value)}
                    className={inputClassName}
                  >
                    {weekDays.map((day) => (
                      <option key={day} value={day}>{day}</option>
                    ))}
                  </select>
                  <input
                    type="time"
                    value={slot.start}
                    onChange={(event) => updateSlotField(index, 'start', event.target.value)}
                    className={inputClassName}
                  />
                  <input
                    type="time"
                    value={slot.end}
                    onChange={(event) => updateSlotField(index, 'end', event.target.value)}
                    className={inputClassName}
                  />
                  <button
                    type="button"
                    onClick={() => removeSlot(index)}
                    disabled={form.availability_slots.length <= 1}
                    className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addSlot}
              className="mt-3 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Add Slot
            </button>
          </div>

          <div>
            <label htmlFor="waitlist-notes" className="mb-1 block text-sm font-medium text-slate-700">
              Notes (Optional)
            </label>
            <textarea
              id="waitlist-notes"
              rows="4"
              value={form.notes}
              onChange={(event) => updateField('notes', event.target.value)}
              className={inputClassName}
              placeholder="Any preferences for your tutor or session goals"
            />
          </div>

          <button type="submit" disabled={isSubmitting} className={primaryButtonClassName}>
            {isSubmitting ? 'Finding matches…' : 'Join Waitlist'}
          </button>
        </form>

        {error ? <StatusMessage tone="error" className="mt-4">{error}</StatusMessage> : null}
        {successMessage ? (
          <StatusMessage tone="success" className="mt-4">
            {successMessage}
            {waitlistId ? <span className="ml-1 font-semibold">Waitlist ID: {waitlistId}</span> : null}
          </StatusMessage>
        ) : null}
      </SectionCard>

      {(successMessage || matches.length > 0) ? (
        <SectionCard title="Matched Tutors">
          {matches.length === 0 ? (
            <EmptyState
              title="No overlap found yet"
              description="You are on the waitlist. We’ll match you when a tutor with overlapping availability is available."
            />
          ) : (
            <div className="space-y-3">
              {matches.map((match) => (
                <div key={match.tutor_id} className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">{match.name} (ID: {match.tutor_id})</p>
                    <p className="text-xs text-slate-600">{match.overlap_minutes} min overlap • {match.timezone_diff_hours}h timezone diff</p>
                  </div>
                  <p className="mt-1 text-sm text-slate-700">{match.email} • {match.timezone}</p>
                  {match.availability_text ? (
                    <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-white p-3 text-xs text-slate-600">{match.availability_text}</pre>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      ) : null}
    </div>
  )
}

function PurchaseSessionPage() {
  const location = useLocation()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [copyFeedback, setCopyFeedback] = useState('')

  const params = new URLSearchParams(location.search)
  const status = params.get('status')
  const sessionId = params.get('session_id')

  const handleCheckout = async () => {
    setError('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/create-checkout-session', {
        method: 'POST',
      })

      const payload = await parseApiResponse(response)
      const data = payload.data || {}

      if (!data.checkout_url) {
        throw new Error('Unable to start checkout')
      }

      window.location.assign(data.checkout_url)
    } catch (checkoutError) {
      setError(checkoutError.message || 'Unable to start checkout right now.')
      setIsLoading(false)
    }
  }

  const handleCopyPurchaseCode = async () => {
    if (!sessionId) {
      return
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(sessionId)
      } else {
        const tempInput = document.createElement('input')
        tempInput.value = sessionId
        document.body.appendChild(tempInput)
        tempInput.select()
        document.execCommand('copy')
        document.body.removeChild(tempInput)
      }
      setCopyFeedback('Purchase Code copied.')
      setTimeout(() => setCopyFeedback(''), 1500)
    } catch {
      setCopyFeedback('Copy failed. Please copy the code manually.')
    }
  }

  return (
    <div className="space-y-6">
      <PageIntro
        badge="Step 1"
        title="Purchase a session"
        description="One simple payment unlocks your session code. You can redeem with any listed tutor."
      />

      <SectionCard title="Order Status">
        {status === 'success' ? (
          <div className="mb-3 space-y-3">
            <StatusMessage tone="success">
              Payment completed successfully. Your purchase code is ready{sessionId ? ` (${sessionId})` : ''}.
            </StatusMessage>
            {sessionId ? (
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" className={primaryButtonClassName} onClick={handleCopyPurchaseCode}>
                  Copy Purchase Code
                </button>
                {copyFeedback ? <p aria-live="polite" className="text-sm text-slate-600">{copyFeedback}</p> : null}
              </div>
            ) : null}
          </div>
        ) : null}
        {status === 'cancel' ? (
          <StatusMessage tone="warning" className="mb-3">
            Checkout was canceled. You can start again anytime.
          </StatusMessage>
        ) : null}
        <p className="text-sm text-slate-600">Get started with affordable English conversation practice.</p>
        <StatusMessage tone="warning" className="mt-3">
          Important: The purchase email is used for support and for receiving your session code.
        </StatusMessage>
      </SectionCard>

      <SectionCard title="1 Hour Conversation Session">
        <div className="mb-4 flex items-end gap-2">
          <p className="text-4xl font-bold tracking-tight text-slate-900">¥100</p>
          <p className="pb-1 text-sm text-slate-500">≈ $0.67 USD</p>
        </div>

        <button
          type="button"
          className={primaryButtonClassName}
          onClick={handleCheckout}
          disabled={isLoading}
        >
          {isLoading ? 'Redirecting to Stripe…' : 'Proceed to checkout'}
        </button>

        {error ? <StatusMessage tone="error" className="mt-3">{error}</StatusMessage> : null}

        <p className="mt-4 text-sm text-slate-600">All purchases are securely processed through Stripe.</p>
        <p className="mt-2">
          <Link to="/disclosure" className="text-sm font-medium text-slate-900 underline decoration-slate-300 underline-offset-4 hover:decoration-slate-700">
            View Commerce Disclosure
          </Link>
        </p>
      </SectionCard>
    </div>
  )
}

function RedeemSessionPage() {
  const location = useLocation()
  const [form, setForm] = useState({
    id: '',
    tutor_id: '',
    notes: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(null)
  const [purchaseCodeTouched, setPurchaseCodeTouched] = useState(false)

  const params = new URLSearchParams(location.search)
  let status = params.get('status')
  if (!status && location.pathname === '/success-redeem') {
    status = 'success'
  }
  if (!status && location.pathname === '/invalid-redeem') {
    status = 'invalid'
  }
  const reason = params.get('reason')
  const legacyTutorEmail = params.get('tutor_email')

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess(null)

    const normalizedCode = String(form.id || '').trim()
    if (!isValidPurchaseCode(normalizedCode)) {
      setPurchaseCodeTouched(true)
      setError('Invalid Purchase Code format. Use the full code from your email.')
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch('/api/redeem-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ...form, id: normalizedCode }),
      })

      const payload = await parseApiResponse(response)
      const data = {
        ...(payload.data || {}),
        message: payload.message,
      }

      setSuccess(data)
      setForm({ id: '', tutor_id: '', notes: '' })
    } catch (redeemError) {
      setError(redeemError.message || 'Unable to redeem session right now.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageIntro
        badge="Step 2"
        title="Redeem your session"
        description="Enter your purchase code and tutor ID to send your booking request instantly."
      />

      <SectionCard title="Session Booking Form">
        {status === 'success' && legacyTutorEmail ? (
          <StatusMessage tone="success" className="mb-4">
            Successfully redeemed. Please contact tutor: <span className="font-semibold">{legacyTutorEmail}</span>
          </StatusMessage>
        ) : null}
        {status === 'invalid' && reason ? (
          <StatusMessage tone="error" className="mb-4">{reason}</StatusMessage>
        ) : null}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="id" className="mb-1 block text-sm font-medium text-slate-700">
              Purchase Code
            </label>
            <input
              id="id"
              name="id"
              type="text"
              required
              value={form.id}
              onChange={(event) => {
                const value = event.target.value.trim()
                setForm((previous) => ({ ...previous, id: value }))
              }}
              onBlur={() => setPurchaseCodeTouched(true)}
              placeholder="Enter code received via email"
              aria-describedby="redeem-code-help"
              aria-invalid={purchaseCodeTouched && !isValidPurchaseCode(form.id)}
              className={`${inputClassName} ${purchaseCodeTouched && !isValidPurchaseCode(form.id) ? 'border-rose-300 ring-2 ring-rose-100' : ''}`}
            />
            <p id="redeem-code-help" className="mt-1 text-xs text-slate-500">Format: cs_test_... or cs_live_...</p>
            {purchaseCodeTouched && !isValidPurchaseCode(form.id) ? (
              <p className="mt-1 text-xs text-rose-700">Invalid code format. Use the full Purchase Code from your email.</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="tutor_id" className="mb-1 block text-sm font-medium text-slate-700">
              Tutor ID
            </label>
            <input
              id="tutor_id"
              name="tutor_id"
              type="text"
              required
              value={form.tutor_id}
              onChange={handleChange}
              placeholder="Copy Tutor ID from Tutors page"
              className={inputClassName}
            />
            <p className="mt-1 text-xs text-slate-500">Tip: Use the Copy ID button in the tutor directory for accuracy.</p>
          </div>

          <div>
            <label htmlFor="notes" className="mb-1 block text-sm font-medium text-slate-700">
              Notes (Optional)
            </label>
            <textarea
              id="notes"
              name="notes"
              rows="4"
              value={form.notes}
              onChange={handleChange}
              placeholder="Topics or preferences for the session"
              className={inputClassName}
            />
          </div>

          <button type="submit" disabled={isSubmitting} className={primaryButtonClassName}>
            {isSubmitting ? 'Booking…' : 'Redeem & book'}
          </button>
        </form>

        {error ? <StatusMessage tone="error" className="mt-4">{error}</StatusMessage> : null}

        {success ? (
          <StatusMessage tone="success" className="mt-4">
            Session redeemed successfully. Please contact your tutor: <span className="font-semibold">{success.tutor_email}</span>
          </StatusMessage>
        ) : null}
      </SectionCard>
    </div>
  )
}

function CompleteSessionPage() {
  const location = useLocation()
  const [purchaseCode, setPurchaseCode] = useState('')
  const [rating, setRating] = useState('5')
  const [note, setNote] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [purchaseCodeTouched, setPurchaseCodeTouched] = useState(false)

  const params = new URLSearchParams(location.search)
  let status = params.get('status')
  if (!status && location.pathname === '/success-complete') {
    status = 'success'
  }
  if (!status && location.pathname === '/invalid-complete') {
    status = 'invalid'
  }
  const reason = params.get('reason')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccessMessage('')

    const normalizedCode = String(purchaseCode || '').trim()
    if (!isValidPurchaseCode(normalizedCode)) {
      setPurchaseCodeTouched(true)
      setError('Invalid Purchase Code format. Use the full code from your email.')
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch('/api/complete-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: normalizedCode,
          rating,
          note: note.trim(),
        }),
      })

      await parseApiResponse(response)

      setSuccessMessage('Session marked complete. Thanks for using the platform!')
      setPurchaseCode('')
      setRating('5')
      setNote('')
    } catch (completionError) {
      setError(completionError.message || 'Unable to complete session right now.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageIntro
        badge="Step 3"
        title="Complete your session"
        description="After your conversation ends, submit your purchase code to close the loop."
      />

      <SectionCard title="Completion Form">
        {status === 'success' ? (
          <StatusMessage tone="success" className="mb-4">
            Session marked complete. Thanks for using the platform!
          </StatusMessage>
        ) : null}
        {status === 'invalid' && reason ? (
          <StatusMessage tone="error" className="mb-4">{reason}</StatusMessage>
        ) : null}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="complete-id" className="mb-1 block text-sm font-medium text-slate-700">
              Purchase Code
            </label>
            <input
              id="complete-id"
              name="id"
              type="text"
              required
              value={purchaseCode}
              onChange={(event) => setPurchaseCode(event.target.value.trim())}
              onBlur={() => setPurchaseCodeTouched(true)}
              placeholder="Enter your purchase code"
              aria-describedby="complete-code-help"
              aria-invalid={purchaseCodeTouched && !isValidPurchaseCode(purchaseCode)}
              className={`${inputClassName} ${purchaseCodeTouched && !isValidPurchaseCode(purchaseCode) ? 'border-rose-300 ring-2 ring-rose-100' : ''}`}
            />
            <p id="complete-code-help" className="mt-1 text-xs text-slate-500">Format: cs_test_... or cs_live_...</p>
            {purchaseCodeTouched && !isValidPurchaseCode(purchaseCode) ? (
              <p className="mt-1 text-xs text-rose-700">Invalid code format. Use the full Purchase Code from your email.</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="complete-rating" className="mb-1 block text-sm font-medium text-slate-700">
              Session Rating
            </label>
            <select
              id="complete-rating"
              value={rating}
              onChange={(event) => setRating(event.target.value)}
              className={inputClassName}
            >
              <option value="5">5 - Excellent</option>
              <option value="4">4 - Good</option>
              <option value="3">3 - Okay</option>
              <option value="2">2 - Poor</option>
              <option value="1">1 - Very Poor</option>
            </select>
          </div>

          <div>
            <label htmlFor="complete-note" className="mb-1 block text-sm font-medium text-slate-700">
              Feedback Note (Optional)
            </label>
            <textarea
              id="complete-note"
              rows="3"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Share quick feedback about your session"
              className={inputClassName}
            />
          </div>

          <button type="submit" disabled={isSubmitting} className={primaryButtonClassName}>
            {isSubmitting ? 'Submitting…' : 'Mark session complete'}
          </button>
        </form>

        {error ? <StatusMessage tone="error" className="mt-4">{error}</StatusMessage> : null}
        {successMessage ? <StatusMessage tone="success" className="mt-4">{successMessage}</StatusMessage> : null}
      </SectionCard>
    </div>
  )
}

function NewTutorPage() {
  const location = useLocation()
  const [form, setForm] = useState({
    name: '',
    timezone: '',
    email: '',
    about: '',
    content: '',
    availability_slots: [{ day: 'Monday', start: '09:00', end: '10:00' }],
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(null)

  const params = new URLSearchParams(location.search)
  let status = params.get('status')
  if (!status && location.pathname === '/tutor-success') {
    status = 'success'
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  const updateSlotField = (index, name, value) => {
    setForm((previous) => {
      const nextSlots = [...previous.availability_slots]
      nextSlots[index] = { ...nextSlots[index], [name]: value }
      return { ...previous, availability_slots: nextSlots }
    })
  }

  const addSlot = () => {
    setForm((previous) => ({
      ...previous,
      availability_slots: [...previous.availability_slots, { day: 'Monday', start: '09:00', end: '10:00' }],
    }))
  }

  const removeSlot = (index) => {
    setForm((previous) => {
      if (previous.availability_slots.length <= 1) {
        return previous
      }

      return {
        ...previous,
        availability_slots: previous.availability_slots.filter((_, slotIndex) => slotIndex !== index),
      }
    })
  }

  const validateForm = () => {
    if (!Array.isArray(form.availability_slots) || form.availability_slots.length === 0) {
      return 'Please add at least one availability slot.'
    }

    for (const slot of form.availability_slots) {
      if (!slot.day || !slot.start || !slot.end) {
        return 'All availability slots must include day, start, and end time.'
      }

      if (slot.start >= slot.end) {
        return 'Each availability slot must have start time before end time.'
      }
    }

    return ''
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess(null)

    const validationError = validateForm()
    if (validationError) {
      setError(validationError)
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch('/api/tutors', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(form),
      })

      const payload = await parseApiResponse(response)
      const data = {
        ...(payload.data || {}),
        message: payload.message,
      }

      setSuccess(data)
      setForm({
        name: '',
        timezone: '',
        email: '',
        about: '',
        content: '',
        availability_slots: [{ day: 'Monday', start: '09:00', end: '10:00' }],
      })
    } catch (submitError) {
      setError(submitError.message || 'Unable to submit tutor profile right now.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageIntro
        badge="Tutor Application"
        title="Join our tutor team"
        description="Share your knowledge, gain real teaching experience, and support learners worldwide."
      />

      <SectionCard title="Tutor Application Form">
        {status === 'success' ? (
          <StatusMessage tone="success" className="mb-4">Tutor profile submitted successfully.</StatusMessage>
        ) : null}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="tutor-name" className="mb-1 block text-sm font-medium text-slate-700">
                Name
              </label>
              <input
                id="tutor-name"
                name="name"
                required
                value={form.name}
                onChange={handleChange}
                className={inputClassName}
                placeholder="Enter your full name"
              />
            </div>

            <div>
              <label htmlFor="tutor-timezone" className="mb-1 block text-sm font-medium text-slate-700">
                Timezone (UTC offset)
              </label>
              <input
                id="tutor-timezone"
                name="timezone"
                required
                value={form.timezone}
                onChange={handleChange}
                className={inputClassName}
                placeholder="e.g. 9, -5, +0"
              />
              <p className="mt-1 text-xs text-slate-500">Use numbers only, for example 9 for JST or -5 for EST.</p>
            </div>
          </div>

          <div>
            <label htmlFor="tutor-email" className="mb-1 block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              id="tutor-email"
              name="email"
              type="email"
              required
              value={form.email}
              onChange={handleChange}
              className={inputClassName}
              placeholder="your.email@example.com"
            />
          </div>

          <div>
            <label htmlFor="tutor-about" className="mb-1 block text-sm font-medium text-slate-700">
              About Yourself
            </label>
            <textarea
              id="tutor-about"
              name="about"
              rows="4"
              required
              value={form.about}
              onChange={handleChange}
              className={inputClassName}
              placeholder="Tell us about your background, experience, and interests"
            />
          </div>

          <div>
            <label htmlFor="tutor-content" className="mb-1 block text-sm font-medium text-slate-700">
              Message for Students
            </label>
            <textarea
              id="tutor-content"
              name="content"
              rows="4"
              required
              value={form.content}
              onChange={handleChange}
              className={inputClassName}
              placeholder="What would you like students to know?"
            />
          </div>

          <div>
            <p className="mb-2 block text-sm font-medium text-slate-700">Availability Slots</p>
            <div className="space-y-3">
              {form.availability_slots.map((slot, index) => (
                <div key={`${slot.day}-${index}`} className="grid gap-2 sm:grid-cols-4">
                  <select
                    value={slot.day}
                    onChange={(event) => updateSlotField(index, 'day', event.target.value)}
                    className={inputClassName}
                  >
                    {weekDays.map((day) => (
                      <option key={day} value={day}>{day}</option>
                    ))}
                  </select>
                  <input
                    type="time"
                    value={slot.start}
                    onChange={(event) => updateSlotField(index, 'start', event.target.value)}
                    className={inputClassName}
                  />
                  <input
                    type="time"
                    value={slot.end}
                    onChange={(event) => updateSlotField(index, 'end', event.target.value)}
                    className={inputClassName}
                  />
                  <button
                    type="button"
                    onClick={() => removeSlot(index)}
                    disabled={form.availability_slots.length <= 1}
                    className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addSlot}
              className="mt-3 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Add Slot
            </button>
          </div>

          <button type="submit" disabled={isSubmitting} className={primaryButtonClassName}>
            {isSubmitting ? 'Submitting…' : 'Send application'}
          </button>
        </form>

        {error ? <StatusMessage tone="error" className="mt-4">{error}</StatusMessage> : null}
        {success ? (
          <StatusMessage tone="success" className="mt-4">
            Application sent successfully. Your Tutor ID: <span className="font-semibold">{success.tutor_id}</span>
          </StatusMessage>
        ) : null}
      </SectionCard>
    </div>
  )
}

function SessionStatusPage() {
  const [purchaseCode, setPurchaseCode] = useState('')
  const [purchaseCodeTouched, setPurchaseCodeTouched] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setResult(null)

    const normalizedCode = String(purchaseCode || '').trim()
    if (!isValidPurchaseCode(normalizedCode)) {
      setPurchaseCodeTouched(true)
      setError('Invalid Purchase Code format. Use the full code from your email.')
      return
    }

    setIsLoading(true)
    try {
      const response = await fetch(`/api/session-status/${encodeURIComponent(normalizedCode)}`)
      const payload = await parseApiResponse(response)
      setResult(payload.data || null)
    } catch (statusError) {
      setError(statusError.message || 'Unable to load session status right now.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageIntro
        badge="Progress"
        title="Session status timeline"
        description="Track your session from purchased to redeemed, scheduled, and completed."
      />

      <SectionCard title="Check status">
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="status-id" className="mb-1 block text-sm font-medium text-slate-700">
              Purchase Code
            </label>
            <input
              id="status-id"
              type="text"
              value={purchaseCode}
              onChange={(event) => setPurchaseCode(event.target.value.trim())}
              onBlur={() => setPurchaseCodeTouched(true)}
              placeholder="Enter code received via email"
              aria-invalid={purchaseCodeTouched && !isValidPurchaseCode(purchaseCode)}
              className={`${inputClassName} ${purchaseCodeTouched && !isValidPurchaseCode(purchaseCode) ? 'border-rose-300 ring-2 ring-rose-100' : ''}`}
            />
            <p className="mt-1 text-xs text-slate-500">Format: cs_test_... or cs_live_...</p>
          </div>

          <button type="submit" disabled={isLoading} className={primaryButtonClassName}>
            {isLoading ? 'Checking…' : 'Check status'}
          </button>
        </form>

        {error ? <StatusMessage tone="error" className="mt-4">{error}</StatusMessage> : null}
      </SectionCard>

      {result ? (
        <SectionCard title="Timeline">
          <p className="mb-4 text-sm text-slate-600">
            Current status: <span className="font-semibold text-slate-900">{String(result.current_state || '').replace('_', ' ')}</span>
          </p>
          <div className="space-y-3">
            {(result.steps || []).map((step) => {
              const isCurrent = result.current_state === step.state
              const isComplete = Boolean(step.complete)
              return (
                <div
                  key={step.state}
                  className={`rounded-2xl border p-4 ${isCurrent ? 'border-indigo-300 bg-indigo-50/60' : isComplete ? 'border-emerald-200 bg-emerald-50/50' : 'border-slate-200 bg-white'}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900">{step.label}</p>
                    <span className={`text-xs font-medium ${isCurrent ? 'text-indigo-700' : isComplete ? 'text-emerald-700' : 'text-slate-500'}`}>
                      {isCurrent ? 'Current' : isComplete ? 'Complete' : 'Pending'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </SectionCard>
      ) : null}
    </div>
  )
}

function SessionHistoryPage() {
  const [studentCode, setStudentCode] = useState('')
  const [tutorId, setTutorId] = useState('')
  const [error, setError] = useState('')
  const [studentData, setStudentData] = useState(null)
  const [tutorData, setTutorData] = useState(null)
  const [loadingStudent, setLoadingStudent] = useState(false)
  const [loadingTutor, setLoadingTutor] = useState(false)

  const loadStudentHistory = async (event) => {
    event.preventDefault()
    setError('')
    setTutorData(null)

    const code = String(studentCode || '').trim()
    if (!code) {
      setError('Purchase Code is required.')
      return
    }

    setLoadingStudent(true)
    try {
      const response = await fetch(`/api/session-history/student/${encodeURIComponent(code)}`)
      const payload = await parseApiResponse(response)
      setStudentData(payload.data || null)
    } catch (historyError) {
      setStudentData(null)
      setError(historyError.message || 'Unable to load student history.')
    } finally {
      setLoadingStudent(false)
    }
  }

  const loadTutorHistory = async (event) => {
    event.preventDefault()
    setError('')
    setStudentData(null)

    const normalizedTutorId = String(tutorId || '').trim()
    if (!normalizedTutorId) {
      setError('Tutor ID is required.')
      return
    }

    setLoadingTutor(true)
    try {
      const response = await fetch(`/api/session-history/tutor/${encodeURIComponent(normalizedTutorId)}`)
      const payload = await parseApiResponse(response)
      setTutorData(payload.data || null)
    } catch (historyError) {
      setTutorData(null)
      setError(historyError.message || 'Unable to load tutor history.')
    } finally {
      setLoadingTutor(false)
    }
  }

  const badgeTone = (value) => (value ? 'text-emerald-700' : 'text-slate-500')
  const badgeLabel = (value) => (value ? 'Yes' : 'No')

  return (
    <div className="space-y-6">
      <PageIntro
        badge="History"
        title="Session history dashboard"
        description="Students can search by Purchase Code and tutors can search by Tutor ID."
      />

      {error ? <StatusMessage tone="error">{error}</StatusMessage> : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Student View">
          <form className="space-y-4" onSubmit={loadStudentHistory}>
            <div>
              <label htmlFor="student-code" className="mb-1 block text-sm font-medium text-slate-700">Purchase Code</label>
              <input
                id="student-code"
                value={studentCode}
                onChange={(event) => setStudentCode(event.target.value.trim())}
                className={inputClassName}
                placeholder="Enter purchase code"
              />
            </div>
            <button type="submit" disabled={loadingStudent} className={primaryButtonClassName}>
              {loadingStudent ? 'Loading…' : 'Get Student History'}
            </button>
          </form>
        </SectionCard>

        <SectionCard title="Tutor View">
          <form className="space-y-4" onSubmit={loadTutorHistory}>
            <div>
              <label htmlFor="tutor-history-id" className="mb-1 block text-sm font-medium text-slate-700">Tutor ID</label>
              <input
                id="tutor-history-id"
                value={tutorId}
                onChange={(event) => setTutorId(event.target.value.trim())}
                className={inputClassName}
                placeholder="Enter tutor ID"
              />
            </div>
            <button type="submit" disabled={loadingTutor} className={primaryButtonClassName}>
              {loadingTutor ? 'Loading…' : 'Get Tutor History'}
            </button>
          </form>
        </SectionCard>
      </div>

      {studentData ? (
        <SectionCard title="Student Session Summary">
          <div className="grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
            <p><span className="font-semibold">Purchase Code:</span> {studentData.purchase_code}</p>
            <p><span className="font-semibold">Tutor ID:</span> {studentData.tutor_id || '-'}</p>
            <p><span className="font-semibold">Tutor Name:</span> {studentData.tutor_name || '-'}</p>
            <p><span className="font-semibold">Tutor Email:</span> {studentData.tutor_email || '-'}</p>
            <p><span className="font-semibold">Session Start (UTC):</span> {studentData.session_start_utc || '-'}</p>
            <p><span className="font-semibold">Redeemed:</span> <span className={badgeTone(studentData.redeemed)}>{badgeLabel(studentData.redeemed)}</span></p>
            <p><span className="font-semibold">Scheduled:</span> <span className={badgeTone(studentData.scheduled)}>{badgeLabel(studentData.scheduled)}</span></p>
            <p><span className="font-semibold">Completed:</span> <span className={badgeTone(studentData.completed)}>{badgeLabel(studentData.completed)}</span></p>
          </div>
        </SectionCard>
      ) : null}

      {tutorData ? (
        <SectionCard title="Tutor Session Summary">
          <div className="mb-4 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
            <p><span className="font-semibold">Tutor:</span> {tutorData.tutor_name} ({tutorData.tutor_id})</p>
            <p><span className="font-semibold">Email:</span> {tutorData.tutor_email}</p>
            <p><span className="font-semibold">Total Sessions:</span> {tutorData.total_sessions}</p>
            <p><span className="font-semibold">Completed Sessions:</span> {tutorData.completed_sessions}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="px-3 py-2.5 font-medium">Purchase Code</th>
                  <th className="px-3 py-2.5 font-medium">Session Start (UTC)</th>
                  <th className="px-3 py-2.5 font-medium">Redeemed</th>
                  <th className="px-3 py-2.5 font-medium">Scheduled</th>
                  <th className="px-3 py-2.5 font-medium">Completed</th>
                </tr>
              </thead>
              <tbody>
                {(tutorData.sessions || []).length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-3 py-4 text-slate-500">No sessions found for this tutor.</td>
                  </tr>
                ) : (
                  (tutorData.sessions || []).map((session) => (
                    <tr key={session.purchase_code} className="border-b border-slate-100">
                      <td className="px-3 py-3">{session.purchase_code}</td>
                      <td className="px-3 py-3">{session.session_start_utc || '-'}</td>
                      <td className={`px-3 py-3 ${badgeTone(session.redeemed)}`}>{badgeLabel(session.redeemed)}</td>
                      <td className={`px-3 py-3 ${badgeTone(session.scheduled)}`}>{badgeLabel(session.scheduled)}</td>
                      <td className={`px-3 py-3 ${badgeTone(session.completed)}`}>{badgeLabel(session.completed)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </SectionCard>
      ) : null}
    </div>
  )
}

function AnalyticsDashboardPage() {
  const [metrics, setMetrics] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    fetch('/api/analytics/funnel')
      .then(parseApiResponse)
      .then((payload) => {
        if (isMounted) {
          setMetrics(payload.data || null)
        }
      })
      .catch((analyticsError) => {
        if (isMounted) {
          setError(analyticsError.message || 'Unable to load analytics dashboard.')
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false)
        }
      })

    return () => {
      isMounted = false
    }
  }, [])

  const counts = metrics?.counts || { purchased: 0, redeemed: 0, completed: 0 }
  const rates = metrics?.rates || { purchase_to_redeem: 0, redeem_to_complete: 0, purchase_to_complete: 0 }
  const dropOff = metrics?.drop_off || { purchase_to_redeem: 0, redeem_to_complete: 0 }

  const percent = (value) => Math.max(0, Math.min(100, Number(value || 0)))

  return (
    <div className="space-y-6">
      <PageIntro
        badge="Operations"
        title="Analytics dashboard"
        description="Purchase → Redeem → Complete funnel metrics."
      />

      {error ? <StatusMessage tone="error">{error}</StatusMessage> : null}

      <SectionCard title="Funnel Overview">
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-10 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : (
          <>
            <div className="mb-6 grid gap-3 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                <p className="text-xs text-slate-500">Purchased</p>
                <p className="text-2xl font-semibold text-slate-900">{counts.purchased}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                <p className="text-xs text-slate-500">Redeemed</p>
                <p className="text-2xl font-semibold text-slate-900">{counts.redeemed}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                <p className="text-xs text-slate-500">Completed</p>
                <p className="text-2xl font-semibold text-slate-900">{counts.completed}</p>
              </div>
            </div>

            <div className="space-y-4 text-sm">
              <div>
                <p className="mb-1 font-medium text-slate-700">Purchase → Redeem</p>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-slate-900" style={{ width: `${percent(rates.purchase_to_redeem)}%` }} />
                </div>
                <p className="mt-1 text-slate-600">{percent(rates.purchase_to_redeem)}% • Drop-off: {dropOff.purchase_to_redeem}</p>
              </div>

              <div>
                <p className="mb-1 font-medium text-slate-700">Redeem → Complete</p>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${percent(rates.redeem_to_complete)}%` }} />
                </div>
                <p className="mt-1 text-slate-600">{percent(rates.redeem_to_complete)}% • Drop-off: {dropOff.redeem_to_complete}</p>
              </div>

              <div>
                <p className="mb-1 font-medium text-slate-700">Purchase → Complete</p>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-indigo-500" style={{ width: `${percent(rates.purchase_to_complete)}%` }} />
                </div>
                <p className="mt-1 text-slate-600">{percent(rates.purchase_to_complete)}%</p>
              </div>
            </div>
          </>
        )}
      </SectionCard>
    </div>
  )
}

function TutorModerationPage() {
  const [pendingTutors, setPendingTutors] = useState([])
  const [approvedTutors, setApprovedTutors] = useState([])
  const [rejectedTutors, setRejectedTutors] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionMessage, setActionMessage] = useState('')

  const loadTutorApplications = async () => {
    setError('')
    setIsLoading(true)
    try {
      const [pendingPayload, approvedPayload, rejectedPayload] = await Promise.all([
        fetch('/api/admin/tutor-applications?status=pending').then(parseApiResponse),
        fetch('/api/admin/tutor-applications?status=approved').then(parseApiResponse),
        fetch('/api/admin/tutor-applications?status=rejected').then(parseApiResponse),
      ])

      setPendingTutors(pendingPayload.data?.tutors || [])
      setApprovedTutors(approvedPayload.data?.tutors || [])
      setRejectedTutors(rejectedPayload.data?.tutors || [])
    } catch (loadError) {
      setError(loadError.message || 'Unable to load tutor applications.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadTutorApplications()
  }, [])

  const moderateTutor = async (tutorId, action) => {
    setError('')
    setActionMessage('')

    try {
      const response = await fetch(`/api/admin/tutor-applications/${encodeURIComponent(tutorId)}/${action}`, {
        method: 'POST',
      })
      const payload = await parseApiResponse(response)
      setActionMessage(payload.message || `Tutor application ${action}.`)
      await loadTutorApplications()
    } catch (moderationError) {
      setError(moderationError.message || 'Unable to update tutor application.')
    }
  }

  return (
    <div className="space-y-6">
      <PageIntro
        badge="Moderation"
        title="Tutor moderation"
        description="Approve or reject pending tutor applications."
      />

      {actionMessage ? <StatusMessage tone="success">{actionMessage}</StatusMessage> : null}
      {error ? <StatusMessage tone="error">{error}</StatusMessage> : null}

      <SectionCard title={`Pending Applications (${pendingTutors.length})`}>
        {isLoading ? (
          <p className="text-sm text-slate-500">Loading pending applications…</p>
        ) : pendingTutors.length === 0 ? (
          <EmptyState title="No pending applications" description="All tutor applications are already reviewed." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="px-3 py-2.5 font-medium">Name</th>
                  <th className="px-3 py-2.5 font-medium">Tutor ID</th>
                  <th className="px-3 py-2.5 font-medium">Email</th>
                  <th className="px-3 py-2.5 font-medium">Timezone</th>
                  <th className="px-3 py-2.5 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingTutors.map((tutor) => (
                  <tr key={tutor.id} className="border-b border-slate-100">
                    <td className="px-3 py-3">{tutor.name}</td>
                    <td className="px-3 py-3">{tutor.id}</td>
                    <td className="px-3 py-3">{tutor.email}</td>
                    <td className="px-3 py-3">{tutor.timezone}</td>
                    <td className="px-3 py-3">
                      <div className="flex gap-2">
                        <button type="button" onClick={() => moderateTutor(tutor.id, 'approve')} className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100">
                          Approve
                        </button>
                        <button type="button" onClick={() => moderateTutor(tutor.id, 'reject')} className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100">
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title={`Approved Tutors (${approvedTutors.length})`}>
          {approvedTutors.length === 0 ? (
            <p className="text-sm text-slate-500">No approved tutors yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {approvedTutors.map((tutor) => (
                <li key={tutor.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2">
                  <span>{tutor.name}</span>
                  <span className="text-slate-500">{tutor.id}</span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title={`Rejected Applications (${rejectedTutors.length})`}>
          {rejectedTutors.length === 0 ? (
            <p className="text-sm text-slate-500">No rejected applications.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {rejectedTutors.map((tutor) => (
                <li key={tutor.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2">
                  <span>{tutor.name}</span>
                  <span className="text-slate-500">{tutor.id}</span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  )
}

function AdminConsolePage() {
  const location = useLocation()
  const [adminKey, setAdminKey] = useState(() => new URLSearchParams(location.search).get('admin_key') || getStoredAdminKey())
  const [reports, setReports] = useState(null)
  const [tutors, setTutors] = useState([])
  const [disputes, setDisputes] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const adminFetch = async (path, options = {}) => {
    const response = await fetch(path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Key': adminKey,
        ...(options.headers || {}),
      },
    })

    return parseApiResponse(response)
  }

  const loadAdminData = async () => {
    if (!adminKey.trim()) {
      setError('Enter Admin API Key to load admin data.')
      return
    }

    setStoredAdminKey(adminKey)

    setError('')
    setSuccessMessage('')
    setIsLoading(true)

    try {
      const [reportsPayload, tutorsPayload, disputesPayload] = await Promise.all([
        adminFetch('/api/admin/reports'),
        adminFetch('/api/admin/tutors'),
        adminFetch('/api/admin/disputes'),
      ])

      setReports(reportsPayload.data?.summary || null)
      setTutors(tutorsPayload.data?.tutors || [])
      setDisputes(disputesPayload.data?.disputes || [])
    } catch (adminError) {
      setError(adminError.message || 'Unable to load admin console data.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleAdminSignOut = () => {
    setStoredAdminKey('')
    setAdminKey('')
    setReports(null)
    setTutors([])
    setDisputes([])
    window.location.assign('/')
  }

  const updateTutorField = (tutorId, field, value) => {
    setTutors((previous) =>
      previous.map((tutor) =>
        String(tutor.id) === String(tutorId)
          ? {
              ...tutor,
              [field]: value,
            }
          : tutor
      )
    )
  }

  const saveTutor = async (tutorId) => {
    setError('')
    setSuccessMessage('')
    const tutor = tutors.find((item) => String(item.id) === String(tutorId))
    if (!tutor) {
      return
    }

    try {
      await adminFetch(`/api/admin/tutors/${encodeURIComponent(String(tutorId))}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: tutor.name,
          timezone: tutor.timezone,
          email: tutor.email,
          schedule: tutor.schedule,
          about: tutor.about,
          content: tutor.content,
        }),
      })
      setSuccessMessage(`Tutor ${tutorId} updated.`)
      await loadAdminData()
    } catch (saveError) {
      setError(saveError.message || 'Unable to update tutor.')
    }
  }

  const deleteTutor = async (tutorId) => {
    setError('')
    setSuccessMessage('')
    if (!window.confirm(`Delete tutor ${tutorId}?`)) {
      return
    }

    try {
      await adminFetch(`/api/admin/tutors/${encodeURIComponent(String(tutorId))}`, {
        method: 'DELETE',
      })
      setSuccessMessage(`Tutor ${tutorId} removed.`)
      await loadAdminData()
    } catch (deleteError) {
      setError(deleteError.message || 'Unable to delete tutor.')
    }
  }

  const updateDisputeField = (disputeId, field, value) => {
    setDisputes((previous) =>
      previous.map((dispute) =>
        Number(dispute.id) === Number(disputeId)
          ? {
              ...dispute,
              [field]: value,
            }
          : dispute
      )
    )
  }

  const saveDispute = async (disputeId) => {
    setError('')
    setSuccessMessage('')
    const dispute = disputes.find((item) => Number(item.id) === Number(disputeId))
    if (!dispute) {
      return
    }

    try {
      await adminFetch(`/api/admin/disputes/${disputeId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: dispute.status,
          resolution_notes: dispute.resolution_notes || '',
        }),
      })
      setSuccessMessage(`Dispute ${disputeId} updated.`)
      await loadAdminData()
    } catch (saveError) {
      setError(saveError.message || 'Unable to update dispute.')
    }
  }

  return (
    <div className="space-y-6">
      <PageIntro
        badge="Admin"
        title="Admin console"
        description="Manage tutors, review reports, and resolve disputes."
      />

      <SectionCard title="Access">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
          <input
            value={adminKey}
            onChange={(event) => setAdminKey(event.target.value.trim())}
            className={inputClassName}
            placeholder="Enter ADMIN_API_KEY"
          />
          <button type="button" onClick={loadAdminData} disabled={isLoading} className={primaryButtonClassName}>
            {isLoading ? 'Loading…' : 'Load Console'}
          </button>
          <button
            type="button"
            onClick={handleAdminSignOut}
            className="inline-flex items-center justify-center rounded-2xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100"
          >
            Sign out Admin
          </button>
        </div>
      </SectionCard>

      {error ? <StatusMessage tone="error">{error}</StatusMessage> : null}
      {successMessage ? <StatusMessage tone="success">{successMessage}</StatusMessage> : null}

      {reports ? (
        <SectionCard title="Reports">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3"><p className="text-xs text-slate-500">Tutors</p><p className="text-lg font-semibold text-slate-900">{reports.tutors_count || 0}</p></div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3"><p className="text-xs text-slate-500">Orders</p><p className="text-lg font-semibold text-slate-900">{reports.orders_total || 0}</p></div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3"><p className="text-xs text-slate-500">Redeemed</p><p className="text-lg font-semibold text-slate-900">{reports.orders_redeemed || 0}</p></div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3"><p className="text-xs text-slate-500">Completed</p><p className="text-lg font-semibold text-slate-900">{reports.orders_completed || 0}</p></div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3"><p className="text-xs text-slate-500">Bookings</p><p className="text-lg font-semibold text-slate-900">{reports.bookings_total || 0}</p></div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3"><p className="text-xs text-slate-500">Open Disputes</p><p className="text-lg font-semibold text-slate-900">{reports.disputes_open || 0}</p></div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3"><p className="text-xs text-slate-500">Total Disputes</p><p className="text-lg font-semibold text-slate-900">{reports.disputes_total || 0}</p></div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3"><p className="text-xs text-slate-500">Completion Rate</p><p className="text-lg font-semibold text-slate-900">{Math.round((reports.completion_rate || 0) * 100)}%</p></div>
          </div>
        </SectionCard>
      ) : null}

      {tutors.length > 0 ? (
        <SectionCard title="Tutors">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="px-3 py-2.5 font-medium">Tutor ID</th>
                  <th className="px-3 py-2.5 font-medium">Name</th>
                  <th className="px-3 py-2.5 font-medium">Timezone</th>
                  <th className="px-3 py-2.5 font-medium">Email</th>
                  <th className="px-3 py-2.5 font-medium">Schedule</th>
                  <th className="px-3 py-2.5 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tutors.map((tutor) => (
                  <tr key={tutor.id} className="border-b border-slate-100">
                    <td className="px-3 py-3">{tutor.id}</td>
                    <td className="px-3 py-3"><input className={inputClassName} value={tutor.name || ''} onChange={(event) => updateTutorField(tutor.id, 'name', event.target.value)} /></td>
                    <td className="px-3 py-3"><input className={inputClassName} value={tutor.timezone || ''} onChange={(event) => updateTutorField(tutor.id, 'timezone', event.target.value)} /></td>
                    <td className="px-3 py-3"><input className={inputClassName} value={tutor.email || ''} onChange={(event) => updateTutorField(tutor.id, 'email', event.target.value)} /></td>
                    <td className="px-3 py-3"><input className={inputClassName} value={tutor.schedule || ''} onChange={(event) => updateTutorField(tutor.id, 'schedule', event.target.value)} /></td>
                    <td className="px-3 py-3">
                      <div className="flex gap-2">
                        <button type="button" onClick={() => saveTutor(tutor.id)} className="rounded-xl border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100">Save</button>
                        <button type="button" onClick={() => deleteTutor(tutor.id)} className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      ) : null}

      {disputes.length > 0 ? (
        <SectionCard title="Disputes">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1120px] text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="px-3 py-2.5 font-medium">ID</th>
                  <th className="px-3 py-2.5 font-medium">Purchase Code</th>
                  <th className="px-3 py-2.5 font-medium">Reporter</th>
                  <th className="px-3 py-2.5 font-medium">Description</th>
                  <th className="px-3 py-2.5 font-medium">Status</th>
                  <th className="px-3 py-2.5 font-medium">Resolution Notes</th>
                  <th className="px-3 py-2.5 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {disputes.map((dispute) => (
                  <tr key={dispute.id} className="border-b border-slate-100">
                    <td className="px-3 py-3">{dispute.id}</td>
                    <td className="px-3 py-3">{dispute.purchase_code || ''}</td>
                    <td className="px-3 py-3">{dispute.reporter_email || ''}</td>
                    <td className="px-3 py-3">{dispute.description || ''}</td>
                    <td className="px-3 py-3">
                      <select className={inputClassName} value={dispute.status || 'open'} onChange={(event) => updateDisputeField(dispute.id, 'status', event.target.value)}>
                        <option value="open">open</option>
                        <option value="in_review">in_review</option>
                        <option value="resolved">resolved</option>
                        <option value="closed">closed</option>
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      <input className={inputClassName} value={dispute.resolution_notes || ''} onChange={(event) => updateDisputeField(dispute.id, 'resolution_notes', event.target.value)} />
                    </td>
                    <td className="px-3 py-3">
                      <button type="button" onClick={() => saveDispute(dispute.id)} className="rounded-xl border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100">Save</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      ) : null}
    </div>
  )
}

function AboutPage() {
  return (
    <div className="space-y-6">
      <PageIntro
        badge="About"
        title="Built for practical conversation"
        description="We help learners speak more naturally through simple, affordable, human conversation sessions."
      />

      <SectionCard title="Our Mission">
        <p className="text-sm leading-6 text-slate-600">
          We provide high-quality, accessible, and affordable English conversation practice to learners worldwide,
          helping build confidence and fluency.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <h3 className="mb-2 text-base font-semibold text-slate-900">Why Conversation Matters</h3>
            <p className="text-sm text-slate-700">
              Conversation develops practical fluency and confidence in real situations.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <h3 className="mb-2 text-base font-semibold text-slate-900">Our Approach</h3>
            <p className="text-sm text-slate-700">
              We connect learners with tutors for one-on-one sessions that are convenient and meaningful.
            </p>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="What We Offer">
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          <li>Practical focus on real conversation skills.</li>
          <li>Affordable sessions at ¥100 per lesson.</li>
        </ul>
      </SectionCard>

      <SectionCard title="Our Commitment">
        <p className="text-sm leading-6 text-slate-600">
          Session fees support platform sustainability, reliability, and spam prevention for a better learning experience.
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
          <li>Reliable hosting and ongoing development.</li>
          <li>Security and platform operations.</li>
          <li>Spam prevention and user trust.</li>
        </ul>
        <p className="mt-4 text-sm">
          <Link to="/disclosure" className="font-medium text-slate-900 underline decoration-slate-300 underline-offset-4 hover:decoration-slate-700">
            Commerce Disclosure
          </Link>
        </p>
      </SectionCard>
    </div>
  )
}

function ContactPage() {
  return (
    <div className="space-y-6">
      <PageIntro
        badge="Contact"
        title="We’re happy to help"
        description="Reach out for support with sessions, tutor onboarding, or platform questions."
      />

      <SectionCard title="Contact Us">
        <p className="mb-3 text-sm text-slate-600">For questions about sessions, payments, or tutoring support, contact us:</p>
        <p className="text-lg font-semibold text-slate-900">
          <a href="mailto:tokyowind420@gmail.com" className="text-slate-900 underline decoration-slate-300 underline-offset-4 hover:decoration-slate-700">
            tokyowind420@gmail.com
          </a>
        </p>
        <p className="mt-3 text-sm text-slate-600">
          We typically respond within 24 hours for platform, session, and tutor inquiries.
        </p>
      </SectionCard>
    </div>
  )
}

function DisclosurePage() {
  return (
    <div className="space-y-6">
      <PageIntro
        badge="Legal"
        title="Commerce Disclosure"
        description="Transparent legal and transaction details for the platform."
      />

      <SectionCard title="Commerce Disclosure">
        <div className="space-y-2 text-sm">
          <p><span className="font-semibold">Legal Name:</span> Vaibhav Kumar</p>
          <p><span className="font-semibold">Address:</span> We will disclose without delay if requested.</p>
          <p><span className="font-semibold">Phone Number:</span> We will disclose without delay if requested.</p>
          <p>
            <span className="font-semibold">Email Address:</span>{' '}
            <a href="mailto:tokyowind420@gmail.com" className="font-medium text-slate-900 underline decoration-slate-300 underline-offset-4 hover:decoration-slate-700">
              tokyowind420@gmail.com
            </a>
          </p>
          <p><span className="font-semibold">Head of Operations:</span> Vaibhav Kumar</p>
          <p><span className="font-semibold">Additional Fees:</span> None</p>
          <p><span className="font-semibold">Accepted Payment Methods:</span> Cards, Apple Pay, Stripe Link</p>
          <p><span className="font-semibold">Payment Period:</span> Processed immediately at order time</p>
          <p><span className="font-semibold">Price:</span> Listed on service pages (tax included)</p>
        </div>
      </SectionCard>

      <SectionCard title="Exchanges & Returns Policy">
        <p className="text-sm">
          We offer a one-month satisfaction guarantee. If unsatisfied, contact us within one month for a full refund
          or replacement session.
        </p>
        <p className="mt-3 text-sm">
          For defective service (for example, technical issues or tutor contact failure), we offer a full refund or a
          replacement session.
        </p>
      </SectionCard>

      <SectionCard title="Delivery Times">
        <p className="text-sm">
          After purchase, the customer can contact the tutor directly to arrange a session. If contact details are not
          received within 3 business days, the customer may request a full refund.
        </p>
      </SectionCard>
    </div>
  )
}

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/about-us" element={<AboutPage />} />
        <Route path="/tutors" element={<TutorsPage />} />
        <Route path="/session-status" element={<SessionStatusPage />} />
        <Route path="/session-history" element={<SessionHistoryPage />} />
        <Route path="/waitlist" element={<WaitlistPage />} />
        <Route path="/new-tutor" element={<NewTutorPage />} />
        <Route path="/tutor-success" element={<NewTutorPage />} />
        <Route path="/purchase-session" element={<PurchaseSessionPage />} />
        <Route path="/redeem-session" element={<RedeemSessionPage />} />
        <Route path="/success-redeem" element={<RedeemSessionPage />} />
        <Route path="/invalid-redeem" element={<RedeemSessionPage />} />
        <Route path="/complete-session" element={<CompleteSessionPage />} />
        <Route path="/success-complete" element={<CompleteSessionPage />} />
        <Route path="/invalid-complete" element={<CompleteSessionPage />} />
        <Route path="/analytics-dashboard" element={<AnalyticsDashboardPage />} />
        <Route path="/moderate-tutors" element={<TutorModerationPage />} />
        <Route path="/admin" element={<AdminConsolePage />} />
        <Route path="/contact-us" element={<ContactPage />} />
        <Route path="/disclosure" element={<DisclosurePage />} />
      </Routes>
    </Layout>
  )
}

export default App
