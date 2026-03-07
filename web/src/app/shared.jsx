import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'

const ADMIN_KEY_STORAGE_KEY = 'admin_api_key'

export async function parseApiResponse(response) {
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
      { to: '/free-consultation', label: 'Free Diagnostic' },
      { to: '/contact-us', label: 'Contact' },
      { to: '/blog', label: 'Blog' },
      { to: '/faq', label: 'FAQ' },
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
    ],
  },
  {
    label: 'Admin',
    items: [
      { to: '/analytics-dashboard', label: 'Analytics' },
      { to: '/moderate-tutors', label: 'Moderate' },
      { to: '/admin', label: 'Admin' },
    ],
  },
]

export const inputClassName =
  'w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100'

export const primaryButtonClassName =
  'inline-flex items-center justify-center rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60'

export const secondaryButtonClassName =
  'inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:border-slate-300 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60'

const availabilityToneClasses = {
  none: 'bg-slate-100',
  low: 'bg-indigo-100',
  medium: 'bg-indigo-300',
  high: 'bg-indigo-500',
}

const purchaseCodePattern = /^cs_(test|live)_[A-Za-z0-9]+$/
export const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export function getStoredAdminKey() {
  try {
    return localStorage.getItem(ADMIN_KEY_STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

export function setStoredAdminKey(value) {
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

export function isValidPurchaseCode(value) {
  return purchaseCodePattern.test(String(value || '').trim())
}

export function StatusMessage({ tone = 'success', children, className = '' }) {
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

export function EmptyState({ title, description }) {
  return (
    <div role="status" aria-live="polite" className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 px-4 py-6 text-center">
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      <p className="mt-1 text-sm text-slate-600">{description}</p>
    </div>
  )
}

export function SkeletonRows({ rows = 4 }) {
  return (
    <div className="space-y-2" aria-hidden="true">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="h-11 animate-pulse rounded-xl bg-slate-100" />
      ))}
    </div>
  )
}

export function SessionFlow({ currentStep = 1, onStepSelect }) {
  const steps = [
    { id: 1, label: 'Purchase' },
    { id: 2, label: 'Redeem' },
    { id: 3, label: 'Complete' },
  ]
  const isInteractive = typeof onStepSelect === 'function'

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
      <ol className="grid gap-2 sm:grid-cols-3">
        {steps.map((step) => {
          const isCurrent = step.id === currentStep
          const isComplete = step.id < currentStep
          const toneClassName = isCurrent
            ? 'border-indigo-300 bg-indigo-50 text-indigo-900'
            : isComplete
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-slate-200 bg-white text-slate-600'
          return (
            <li
              key={step.id}
              className={`rounded-xl border text-sm transition ${toneClassName}`}
            >
              {isInteractive ? (
                <button
                  type="button"
                  className="w-full rounded-xl px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200"
                  onClick={() => onStepSelect(step.id)}
                  aria-pressed={isCurrent}
                  aria-label={`View step ${step.id}: ${step.label}`}
                >
                  <span className="font-semibold">Step {step.id}</span>
                  <span className="ml-1">{step.label}</span>
                </button>
              ) : (
                <div className="px-3 py-2">
                  <span className="font-semibold">Step {step.id}</span>
                  <span className="ml-1">{step.label}</span>
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

const availabilityColumns = [
  { label: '00–02', start: 0, end: 120 },
  { label: '02–04', start: 120, end: 240 },
  { label: '04–06', start: 240, end: 360 },
  { label: '06–08', start: 360, end: 480 },
  { label: '08–10', start: 480, end: 600 },
  { label: '10–12', start: 600, end: 720 },
  { label: '12–14', start: 720, end: 840 },
  { label: '14–16', start: 840, end: 960 },
  { label: '16–18', start: 960, end: 1080 },
  { label: '18–20', start: 1080, end: 1200 },
  { label: '20–22', start: 1200, end: 1320 },
  { label: '22–24', start: 1320, end: 1440 },
]

const availabilityDayLabel = {
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri',
  Saturday: 'Sat',
  Sunday: 'Sun',
}

const timeToMinutes = (timeValue) => {
  const [hourRaw, minuteRaw] = String(timeValue || '').split(':')
  const hour = Number(hourRaw)
  const minute = Number(minuteRaw)
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) {
    return null
  }
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null
  }
  return (hour * 60) + minute
}

const parseAvailabilityTextToSlots = (value) => {
  const lines = String(value || '').split('\n').map((line) => line.trim()).filter(Boolean)
  const slots = []

  for (const line of lines) {
    const matched = line.match(/^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s+(\d{2}:\d{2})-(\d{2}:\d{2})$/)
    if (!matched) {
      continue
    }
    const [, day, start, end] = matched
    slots.push({ day, start, end })
  }

  return slots
}

const getCoverageMinutes = (slot, column) => {
  const start = timeToMinutes(slot.start)
  const end = timeToMinutes(slot.end)
  if (start == null || end == null || start >= end) {
    return 0
  }
  const overlapStart = Math.max(start, column.start)
  const overlapEnd = Math.min(end, column.end)
  return Math.max(0, overlapEnd - overlapStart)
}

export function AvailabilityHeatmap({ availabilitySlots = [], availabilityText = '', title = 'Weekly availability heatmap' }) {
  const normalizedSlots = Array.isArray(availabilitySlots) && availabilitySlots.length > 0
    ? availabilitySlots
    : parseAvailabilityTextToSlots(availabilityText)

  if (!normalizedSlots.length) {
    return null
  }

  const dayRows = weekDays.map((day) => {
    const slotsForDay = normalizedSlots.filter((slot) => slot.day === day)
    const cells = availabilityColumns.map((column) => {
      const totalCoverage = slotsForDay.reduce((sum, slot) => sum + getCoverageMinutes(slot, column), 0)
      if (totalCoverage <= 0) {
        return { tone: 'none', minutes: 0 }
      }
      if (totalCoverage < 60) {
        return { tone: 'low', minutes: totalCoverage }
      }
      if (totalCoverage < 120) {
        return { tone: 'medium', minutes: totalCoverage }
      }
      return { tone: 'high', minutes: totalCoverage }
    })
    return { day, cells }
  })

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
      <div className="mt-2 overflow-x-auto">
        <div className="min-w-[700px] space-y-1.5">
          <div className="grid grid-cols-[42px_repeat(12,minmax(0,1fr))] gap-1 text-[10px] text-slate-500">
            <div />
            {availabilityColumns.map((column) => (
              <div key={column.label} className="text-center">{column.label}</div>
            ))}
          </div>
          {dayRows.map((row) => (
            <div key={row.day} className="grid grid-cols-[42px_repeat(12,minmax(0,1fr))] gap-1">
              <div className="flex items-center text-[11px] font-medium text-slate-500">{availabilityDayLabel[row.day]}</div>
              {row.cells.map((cell, index) => (
                <div
                  key={`${row.day}-${index}`}
                  className={`h-4 rounded-sm ${availabilityToneClasses[cell.tone]}`}
                  title={`${row.day} ${availabilityColumns[index].label}: ${cell.minutes} min`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function PageIntro({ badge, title, description, actions }) {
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

export function Layout({ children }) {
  const location = useLocation()
  const [hasAdminAccess, setHasAdminAccess] = useState(false)
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false)
  const [useMobileNavLayout, setUseMobileNavLayout] = useState(true)
  const desktopNavViewportRef = useRef(null)
  const desktopNavMeasureRef = useRef(null)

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
        if (item.to === '/admin' || item.to === '/moderate-tutors' || item.to === '/analytics-dashboard') {
          return hasAdminAccess
        }
        return true
      }),
    }))
    .filter((section) => section.items.length > 0)

  const visibleNavSignature = visibleNavSections
    .map((section) => `${section.label}:${section.items.map((item) => item.to).join(',')}`)
    .join('|')

  useEffect(() => {
    const updateNavLayout = () => {
      if (window.innerWidth < 1024) {
        setUseMobileNavLayout(true)
        return
      }

      const requiredWidth = desktopNavMeasureRef.current?.scrollWidth || 0
      const availableWidth = desktopNavViewportRef.current?.clientWidth || 0

      if (!requiredWidth || !availableWidth) {
        setUseMobileNavLayout(true)
        return
      }

      setUseMobileNavLayout(requiredWidth > availableWidth)
    }

    updateNavLayout()
    window.addEventListener('resize', updateNavLayout)

    return () => {
      window.removeEventListener('resize', updateNavLayout)
    }
  }, [visibleNavSignature])

  useEffect(() => {
    if (!useMobileNavLayout) {
      setIsMobileNavOpen(false)
    }
  }, [useMobileNavLayout])

  return (
    <div className="relative min-h-screen bg-slate-50 text-slate-900">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-[-220px] h-[560px] w-[900px] -translate-x-1/2 rounded-full bg-indigo-100/50 blur-3xl" />
        <div className="absolute bottom-[-240px] right-[-180px] h-[420px] w-[420px] rounded-full bg-emerald-100/40 blur-3xl" />
      </div>

      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/80 backdrop-blur">
        <div className="relative mx-auto w-full max-w-[1400px] px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <Link to="/" className="shrink-0 text-base font-semibold tracking-tight text-slate-900 sm:text-lg lg:whitespace-nowrap">
              English Conversation Practice
            </Link>
            {useMobileNavLayout ? (
              <button
                type="button"
                className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 focus-visible:ring-offset-2"
                aria-expanded={isMobileNavOpen}
                aria-controls="site-mobile-nav"
                onClick={() => setIsMobileNavOpen((current) => !current)}
              >
                {isMobileNavOpen ? 'Close' : 'Menu'}
              </button>
            ) : null}
          </div>

          <div ref={desktopNavViewportRef} className={useMobileNavLayout ? 'w-full' : 'mt-3 w-full'}>
            {!useMobileNavLayout ? (
              <nav className="flex items-center gap-6 text-sm">
                {visibleNavSections.map((section) => (
                  <div key={section.label} className="group relative shrink-0">
                    <button
                      className="flex items-center gap-1.5 rounded-full px-4 py-2 font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
                      onClick={() => document.activeElement?.blur()}
                    >
                      {section.label}
                      <svg className="h-4 w-4 text-slate-400 transition group-hover:text-slate-600" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                        <path fillRule="evenodd" d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0l-4.25-4.25a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
                      </svg>
                    </button>
                    <div className="invisible absolute left-0 top-full pt-2 opacity-0 transition-all duration-200 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                      <div className="w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white/95 p-2 shadow-lg backdrop-blur">
                        {section.items.map((item) => (
                          <NavLink
                            key={item.to}
                            to={item.to}
                            onClick={() => document.activeElement?.blur()}
                            className={({ isActive }) =>
                              `block rounded-xl px-3 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 focus-visible:ring-offset-2 ${isActive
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
                  </div>
                ))}
              </nav>
            ) : null}
          </div>

          <div aria-hidden="true" className="pointer-events-none absolute left-[-9999px] top-0 h-0 overflow-hidden opacity-0">
            <div ref={desktopNavMeasureRef} className="inline-flex items-center gap-6 text-sm">
              {visibleNavSections.map((section) => (
                <div key={`measure-${section.label}`} className="shrink-0 flex items-center gap-1.5 px-4 py-2 font-medium">
                  {section.label}
                  <div className="h-4 w-4" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {useMobileNavLayout && isMobileNavOpen ? (
          <nav id="site-mobile-nav" className="border-t border-slate-200/80 px-4 pb-4 pt-3">
            <div className="mx-auto grid max-w-6xl gap-3">
              {visibleNavSections.map((section) => (
                <div key={section.label} className="rounded-2xl border border-slate-200 bg-white/85 p-3 shadow-sm">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{section.label}</p>
                  <div className="flex flex-col gap-1">
                    {section.items.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setIsMobileNavOpen(false)}
                        className={({ isActive }) =>
                          `block rounded-xl px-3 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 focus-visible:ring-offset-2 ${isActive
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

      <footer className="relative border-t border-slate-200/80 bg-slate-50 py-6 text-center text-sm text-slate-500">
        <div className="mx-auto max-w-6xl px-4 flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
          <p>&copy; {new Date().getFullYear()} English Conversation Practice</p>
          <div className="flex items-center gap-4">
            <Link to="/disclosure" className="font-medium text-slate-600 underline decoration-slate-300 underline-offset-4 hover:text-slate-900 hover:decoration-slate-700">
              Commerce Disclosure
            </Link>
            <Link to="/contact-us" className="font-medium text-slate-600 underline decoration-slate-300 underline-offset-4 hover:text-slate-900 hover:decoration-slate-700">
              Contact
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

export function SectionCard({ title, children }) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white/85 p-6 shadow-sm backdrop-blur transition hover:border-slate-300 hover:shadow-md sm:p-7">
      <h2 className="mb-3 text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">{title}</h2>
      <div className="text-slate-700">{children}</div>
    </section>
  )
}
