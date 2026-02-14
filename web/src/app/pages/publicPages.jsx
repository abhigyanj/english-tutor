import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AvailabilityHeatmap,
  EmptyState,
  PageIntro,
  SessionFlow,
  SectionCard,
  SkeletonRows,
  StatusMessage,
  inputClassName,
  parseApiResponse,
  primaryButtonClassName,
  secondaryButtonClassName,
  weekDays,
} from '../shared'
import aboutMissionImage from '../../assets/images/about-mission.jpg'
import communityImage from '../../assets/images/community.jpg'
import contactSupportImage from '../../assets/images/contact-support.jpg'
import conversationImage from '../../assets/images/conversation.jpg'
import homeHeroImage from '../../assets/images/home-hero.jpg'
import journeyStepsImage from '../../assets/images/journey-steps.jpg'
import tutorDirectoryImage from '../../assets/images/tutor-directory.jpg'
import waitlistMatchImage from '../../assets/images/waitlist-match.jpg'

const timezoneSuggestions = (() => {
  const utcOffsets = []
  for (let offset = -12; offset <= 14; offset += 0.5) {
    const rounded = Number(offset.toFixed(2))
    const sign = rounded >= 0 ? '+' : ''
    utcOffsets.push(`UTC${sign}${rounded}`)
  }

  const commonIana = [
    'UTC',
    'Asia/Tokyo',
    'Asia/Kolkata',
    'Asia/Shanghai',
    'Asia/Singapore',
    'Asia/Dubai',
    'Europe/London',
    'Europe/Paris',
    'Europe/Berlin',
    'America/New_York',
    'America/Chicago',
    'America/Denver',
    'America/Los_Angeles',
    'America/Toronto',
    'America/Sao_Paulo',
    'Africa/Johannesburg',
    'Australia/Sydney',
    'Australia/Melbourne',
    'Pacific/Auckland',
  ]

  return [...new Set([...utcOffsets, ...commonIana])]
})()

const formatTimeLabel = (timeValue) => {
  const [hourRaw, minuteRaw] = String(timeValue || '').split(':')
  const hour = Number(hourRaw)
  const minute = Number(minuteRaw)

  if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return String(timeValue || '')
  }

  const period = hour >= 12 ? 'PM' : 'AM'
  const hour12 = hour % 12 || 12
  return `${String(hour12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period}`
}

const quarterHourOptions = Array.from({ length: 96 }, (_, index) => {
  const hour = String(Math.floor(index / 4)).padStart(2, '0')
  const minute = String((index % 4) * 15).padStart(2, '0')
  const value = `${hour}:${minute}`
  return { value, label: formatTimeLabel(value) }
})

const timeValueToMinutes = (timeValue) => {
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

const parseScheduleTextToSlots = (value) => {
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

const tutorMatchesAvailability = (tutor, selectedDay, selectedTime) => {
  if (!selectedDay && !selectedTime) {
    return true
  }

  const targetMinutes = timeValueToMinutes(selectedTime)
  if (selectedTime && targetMinutes == null) {
    return true
  }

  const slots = Array.isArray(tutor.availability_slots) && tutor.availability_slots.length > 0
    ? tutor.availability_slots
    : parseScheduleTextToSlots(tutor.schedule)

  return slots.some((slot) => {
    const matchesDay = !selectedDay || slot.day === selectedDay
    if (!matchesDay) {
      return false
    }

    if (!selectedTime) {
      return true
    }

    const startMinutes = timeValueToMinutes(slot.start)
    const endMinutes = timeValueToMinutes(slot.end)

    if (startMinutes == null || endMinutes == null || startMinutes >= endMinutes) {
      return false
    }

    return targetMinutes >= startMinutes && targetMinutes < endMinutes
  })
}

const qualityLabel = (qualityValue) => {
  const value = Number(qualityValue)
  if (!Number.isFinite(value) || value <= 0) {
    return 'New tutor'
  }
  if (value >= 90) {
    return 'Top rated'
  }
  if (value >= 75) {
    return 'Highly rated'
  }
  return 'Well rated'
}

const homeJourneySteps = [
  {
    id: 1,
    label: 'Purchase',
    eyebrow: 'Fast booking',
    title: 'Buy a session in under a minute',
    description: 'No account required to get started. Purchase, receive your secure code, and move straight to redemption.',
    benefit: 'Quick start with no signup friction.',
    cta: { to: '/purchase-session', label: 'Start Booking' },
  },
  {
    id: 2,
    label: 'Redeem',
    eyebrow: 'Trusted tutors',
    title: 'Redeem and match with the right tutor',
    description: 'Use your session code to unlock tutor options with timezone and availability details for easier planning.',
    benefit: 'Choose with clarity before you schedule.',
    cta: { to: '/redeem-session', label: 'Redeem Code' },
  },
  {
    id: 3,
    label: 'Complete',
    eyebrow: 'Clear progress',
    title: 'Track every session through completion',
    description: 'Once the conversation is done, completion is recorded so both students and tutors can see consistent progress.',
    benefit: 'Transparent session history and outcomes.',
    cta: { to: '/session-history', label: 'View Session History' },
  },
]

const aboutFocusCards = [
  {
    id: 'conversation',
    title: 'Why Conversation Matters',
    summary: 'Conversation develops practical fluency and confidence in real situations.',
    detail: 'Speaking regularly with another person builds rhythm, listening speed, and confidence that textbook-only study often cannot provide.',
  },
  {
    id: 'approach',
    title: 'Our Approach',
    summary: 'We connect learners with tutors for one-on-one sessions that are convenient and meaningful.',
    detail: 'Sessions are designed to be simple: choose a tutor, book quickly, and practice with practical speaking goals tailored to your current level.',
  },
  {
    id: 'outcomes',
    title: 'Learner Outcomes',
    summary: 'Track speaking consistency and confidence over time.',
    detail: 'Our journey and session records make progress visible, so learners can stay motivated and tutors can guide next steps clearly.',
  },
]

const contactIntents = [
  {
    id: 'session',
    label: 'Session help',
    subject: 'Support request: Session help',
    detail: 'Use this for booking, redeeming, completion, or tutor matching questions.',
  },
  {
    id: 'payment',
    label: 'Payment issue',
    subject: 'Support request: Payment issue',
    detail: 'Use this for purchase confirmations, billing issues, refunds, or failed payments.',
  },
  {
    id: 'tutor',
    label: 'Tutor onboarding',
    subject: 'Support request: Tutor onboarding',
    detail: 'Use this for tutor applications, CAS/IB related questions, or profile updates.',
  },
]

export function HomePage() {
  const [activeJourneyStep, setActiveJourneyStep] = useState(1)
  const activeJourney = homeJourneySteps.find((step) => step.id === activeJourneyStep) || homeJourneySteps[0]

  return (
    <div className="space-y-6">
      <PageIntro
        badge="Conversation platform"
        title="Practice English with confidence"
        description="A simple platform for learners and volunteer tutors to run affordable 1-on-1 English speaking sessions. Students can purchase quickly, get matched with a tutor, and track each step from checkout to completion."
        actions={[
          <Link key="purchase" className={primaryButtonClassName} to="/purchase-session">
            Book a Session
          </Link>,
          <Link
            key="learn"
            className={secondaryButtonClassName}
            to="/about-us"
          >
            Learn more
          </Link>,
        ]}
      />

      <section className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <img
            src={homeHeroImage}
            alt="Student practicing spoken English with a tutor"
            className="h-56 w-full object-cover sm:h-72"
            loading="eager"
          />
          <div className="border-t border-slate-100 px-4 py-3">
            <p className="text-sm font-medium text-slate-700">Human conversation sessions designed for steady fluency growth.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-1">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <img
              src={journeyStepsImage}
              alt="Learning materials prepared for an English session"
              className="h-36 w-full object-cover"
              loading="lazy"
            />
            <p className="px-4 py-3 text-sm text-slate-600">Simple steps from purchase to session completion.</p>
          </div>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <img
              src={conversationImage}
              alt="Focused one-on-one conversation practice"
              className="h-36 w-full object-cover"
              loading="lazy"
            />
            <p className="px-4 py-3 text-sm text-slate-600">Consistent speaking practice builds real confidence.</p>
          </div>
        </div>
      </section>

      <SectionCard title="Session Journey">
        <SessionFlow currentStep={activeJourneyStep} onStepSelect={setActiveJourneyStep} />

        <div className="mt-4 grid gap-3 lg:grid-cols-[1.4fr_1fr]">
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 transition sm:p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">{activeJourney.eyebrow}</p>
            <h3 className="mt-2 text-lg font-semibold text-slate-900">{activeJourney.title}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-700">{activeJourney.description}</p>
            <p className="mt-3 rounded-xl border border-indigo-100 bg-white/80 px-3 py-2 text-sm text-slate-700">{activeJourney.benefit}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link className={primaryButtonClassName} to={activeJourney.cta.to}>
                {activeJourney.cta.label}
              </Link>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Step {activeJourney.id} of {homeJourneySteps.length}</p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            {homeJourneySteps.map((step) => {
              const isActive = step.id === activeJourneyStep
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setActiveJourneyStep(step.id)}
                  className={`rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200 ${
                    isActive
                      ? 'border-indigo-200 bg-indigo-50/70 shadow-sm'
                      : 'border-slate-200 bg-slate-50/80 hover:border-slate-300 hover:bg-white'
                  }`}
                  aria-pressed={isActive}
                  aria-label={`View step ${step.id}: ${step.label}`}
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Step {step.id}</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{step.label}</p>
                  <p className="mt-1 text-sm text-slate-700">{step.eyebrow}</p>
                </button>
              )
            })}
          </div>
        </div>
      </SectionCard>

      <div className="grid gap-6 md:grid-cols-2">
        <SectionCard title="For Tutors">
          <img
            src={communityImage}
            alt="Tutors collaborating and sharing guidance"
            className="mb-4 h-40 w-full rounded-xl object-cover"
            loading="lazy"
          />
          <p className="mb-4 text-sm leading-6 text-slate-600">
            Apply as a volunteer tutor, receive student requests, schedule sessions, and log completions in one place.
          </p>
          <Link className={primaryButtonClassName} to="/new-tutor">
            Become a Tutor
          </Link>
        </SectionCard>
        <SectionCard title="For Students">
          <img
            src={tutorDirectoryImage}
            alt="Student browsing tutor profiles and options"
            className="mb-4 h-40 w-full rounded-xl object-cover"
            loading="lazy"
          />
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
          <Link className={secondaryButtonClassName} to="/session-history">
            View Session History
          </Link>
        </div>
      </SectionCard>
    </div>
  )
}

export function TutorsPage() {
  const [tutors, setTutors] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [copiedTutorId, setCopiedTutorId] = useState('')
  const [availabilityDay, setAvailabilityDay] = useState('')
  const [availabilityTime, setAvailabilityTime] = useState('')

  useEffect(() => {
    fetch('/api/tutors')
      .then(parseApiResponse)
      .then((payload) => setTutors(payload.data?.tutors || []))
      .catch(() => setError('Unable to load tutors right now.'))
      .finally(() => setIsLoading(false))
  }, [])

  const filteredTutors = tutors.filter((tutor) => tutorMatchesAvailability(tutor, availabilityDay, availabilityTime))

  return (
    <div className="space-y-6">
      <PageIntro
        badge="Find your tutor"
        title="Tutor Directory"
        description="Browse active tutors, learn about them, and choose who you want to learn with."
        actions={[
          <Link key="book" className={primaryButtonClassName} to="/purchase-session">
            Book a Session
          </Link>,
          <Link key="waitlist" className={secondaryButtonClassName} to="/waitlist">
            Join Waitlist
          </Link>,
        ]}
      />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <img
          src={tutorDirectoryImage}
          alt="Tutor directory and matching in progress"
          className="h-52 w-full object-cover"
          loading="lazy"
        />
      </div>

      <SectionCard title="Available Tutors">
        {!isLoading && !error && tutors.length > 0 ? (
          <div className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
            <div className="min-w-[180px]">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="tutor-day-filter">
                Day
              </label>
              <select
                id="tutor-day-filter"
                className={`${inputClassName} mt-1`}
                value={availabilityDay}
                onChange={(event) => setAvailabilityDay(event.target.value)}
              >
                <option value="">Any day</option>
                {weekDays.map((day) => (
                  <option key={day} value={day}>{day}</option>
                ))}
              </select>
            </div>
            <div className="min-w-[240px] flex-1">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="tutor-time-filter">
                Available at
              </label>
              <select
                id="tutor-time-filter"
                className={`${inputClassName} mt-1`}
                value={availabilityTime}
                onChange={(event) => setAvailabilityTime(event.target.value)}
              >
                <option value="">Any time</option>
                {quarterHourOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
            <p className="pb-1 text-xs font-medium text-slate-500">
              Showing {filteredTutors.length} of {tutors.length} tutors
            </p>
          </div>
        ) : null}

        {isLoading ? <SkeletonRows rows={5} /> : null}

        {!isLoading && error ? <StatusMessage tone="error" className="mb-4">{error}</StatusMessage> : null}

        {!isLoading && copiedTutorId ? (
          <StatusMessage tone="info" className="mb-4">
            Copied Tutor ID: <span className="font-semibold">{copiedTutorId}</span>
          </StatusMessage>
        ) : null}

        {!isLoading && !error && tutors.length === 0 ? (
          <EmptyState title="No tutors listed yet" description="Check back shortly or join as a tutor to get started." />
        ) : null}

        {!isLoading && !error && tutors.length > 0 && filteredTutors.length === 0 ? (
          <EmptyState title="No tutors match this filter" description="Try another day or time to see more available tutors." />
        ) : null}

        {!isLoading && !error && filteredTutors.length > 0 ? (
          <div className="space-y-4">
            {filteredTutors.map((tutor) => (
              <div key={tutor.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-semibold text-slate-900">{tutor.name}</h3>
                      <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                        {qualityLabel(tutor.quality)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm text-slate-500">Timezone: {tutor.timezone} • Reply target: within 24h</p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Copy Tutor ID for ${tutor.name}`}
                    className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                    onClick={async () => {
                      await navigator.clipboard.writeText(String(tutor.id))
                      setCopiedTutorId(String(tutor.id))
                      setTimeout(() => setCopiedTutorId(''), 1200)
                    }}
                  >
                    Copy Tutor ID
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700">Tutor ID: {tutor.id}</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700">1:1 Conversation</span>
                </div>

                {tutor.about ? (
                  <div className="mt-3 rounded-xl p-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">About</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-700">{tutor.about}</p>
                  </div>
                ) : null}

                {tutor.content ? (
                  <div className="mt-3 rounded-xl p-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Message for Students</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-700">{tutor.content}</p>
                  </div>
                ) : null}

                <div className="mt-4 space-y-2 rounded-xl p-3">
                  <AvailabilityHeatmap
                    availabilitySlots={Array.isArray(tutor.availability_slots) ? tutor.availability_slots : []}
                    availabilityText={tutor.schedule}
                    title="Best windows this week"
                  />
                  {tutor.schedule && !(Array.isArray(tutor.availability_slots) && tutor.availability_slots.length > 0) ? (
                    <details className="rounded-xl border border-slate-200 bg-white px-3 py-2">
                      <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wide text-slate-500">Raw schedule text</summary>
                      <pre className="mt-2 whitespace-pre-wrap text-xs leading-5 text-slate-600">{tutor.schedule}</pre>
                    </details>
                  ) : null}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Link to="/purchase-session" className={primaryButtonClassName}>Book with this tutor</Link>
                  <Link to="/redeem-session" className={secondaryButtonClassName}>Redeem with Tutor ID</Link>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </SectionCard>
    </div>
  )
}

export function WaitlistPage() {
  const browserTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
  const timezoneOptions = browserTimezone && !timezoneSuggestions.includes(browserTimezone)
    ? [browserTimezone, ...timezoneSuggestions]
    : timezoneSuggestions
  const [form, setForm] = useState({
    name: '',
    email: '',
    timezone: browserTimezone,
    notes: '',
    availability_slots: [{ day: 'Monday', start: '09:00', end: '10:00' }],
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [waitlistId, setWaitlistId] = useState('')
  const [matches, setMatches] = useState([])
  const quarterHourValueSet = new Set(quarterHourOptions.map((option) => option.value))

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
        actions={[
          <Link key="tutors" className={secondaryButtonClassName} to="/tutors">
            Browse Tutors
          </Link>,
        ]}
      />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <img
          src={waitlistMatchImage}
          alt="Coordinating available times between students and tutors"
          className="h-52 w-full object-cover"
          loading="lazy"
        />
      </div>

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
              list="waitlist-timezone-options"
              value={form.timezone}
              onChange={(event) => updateField('timezone', event.target.value)}
              className={inputClassName}
              placeholder="Select or type timezone"
              required
            />
            <datalist id="waitlist-timezone-options">
              {timezoneOptions.map((timezone) => (
                <option key={timezone} value={timezone} />
              ))}
            </datalist>
            <p className="mt-1 text-xs text-slate-500">Search by IANA zone (e.g. Asia/Tokyo) or use UTC offset (e.g. UTC+5.5).</p>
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
                  <select
                    value={slot.start}
                    onChange={(event) => updateSlotField(index, 'start', event.target.value)}
                    className={inputClassName}
                    aria-label="Start time"
                  >
                    {!quarterHourValueSet.has(slot.start) && slot.start ? <option value={slot.start}>{formatTimeLabel(slot.start)}</option> : null}
                    {quarterHourOptions.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                  <select
                    value={slot.end}
                    onChange={(event) => updateSlotField(index, 'end', event.target.value)}
                    className={inputClassName}
                    aria-label="End time"
                  >
                    {!quarterHourValueSet.has(slot.end) && slot.end ? <option value={slot.end}>{formatTimeLabel(slot.end)}</option> : null}
                    {quarterHourOptions.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => removeSlot(index)}
                    disabled={form.availability_slots.length <= 1}
                    className={secondaryButtonClassName}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addSlot}
              className={`mt-3 ${secondaryButtonClassName}`}
            >
              Add Slot
            </button>
            <div className="mt-3">
              <AvailabilityHeatmap availabilitySlots={form.availability_slots} title="Your current availability" />
            </div>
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
                  <div className="mt-2">
                    <AvailabilityHeatmap availabilityText={match.availability_text} title="Tutor weekly availability" />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link to="/purchase-session" className={primaryButtonClassName}>Purchase Session</Link>
                    <Link to="/redeem-session" className={secondaryButtonClassName}>Redeem with Tutor ID</Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      ) : null}
    </div>
  )
}

export function AboutPage() {
  const [activeAboutFocus, setActiveAboutFocus] = useState('conversation')
  const selectedAboutFocus = aboutFocusCards.find((item) => item.id === activeAboutFocus) || aboutFocusCards[0]

  return (
    <div className="space-y-6">
      <PageIntro
        badge="About"
        title="Built for practical conversation"
        description="We help learners speak more naturally through simple, affordable, human conversation sessions."
      />

      <SectionCard title="Our Mission">
        <img
          src={aboutMissionImage}
          alt="Learning workspace set up for an English lesson"
          className="mb-4 h-52 w-full rounded-xl object-cover"
          loading="lazy"
        />
        <p className="text-sm leading-6 text-slate-600">
          We provide high-quality, accessible, and affordable English conversation practice to learners worldwide,
          helping build confidence and fluency.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {aboutFocusCards.map((item) => {
            const isActive = item.id === activeAboutFocus
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveAboutFocus(item.id)}
                aria-pressed={isActive}
                className={`rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200 ${
                  isActive
                    ? 'border-indigo-200 bg-indigo-50/70'
                    : 'border-slate-200 bg-slate-50/80 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-1 text-sm text-slate-700">{item.summary}</p>
              </button>
            )
          })}
        </div>
        <div className="mt-3 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">Now exploring</p>
          <h3 className="mt-1 text-base font-semibold text-slate-900">{selectedAboutFocus.title}</h3>
          <p className="mt-1 text-sm leading-6 text-slate-700">{selectedAboutFocus.detail}</p>
        </div>
      </SectionCard>

      <SectionCard title="What We Offer">
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          <li>Practical focus on real conversation skills.</li>
          <li>Affordable sessions at ¥100 per lesson.</li>
        </ul>
      </SectionCard>

      <SectionCard title="Our Commitment">
        <img
          src={conversationImage}
          alt="Conversation-focused study with clear speaking goals"
          className="mb-4 h-44 w-full rounded-xl object-cover"
          loading="lazy"
        />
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

export function ContactPage() {
  const [activeIntent, setActiveIntent] = useState('session')
  const [copiedEmail, setCopiedEmail] = useState(false)
  const selectedIntent = contactIntents.find((intent) => intent.id === activeIntent) || contactIntents[0]
  const intentEmailHref = `mailto:tokyowind420@gmail.com?subject=${encodeURIComponent(selectedIntent.subject)}`

  return (
    <div className="space-y-6">
      <PageIntro
        badge="Contact"
        title="We’re happy to help"
        description="Reach out for support with sessions, tutor onboarding, or platform questions."
      />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <img
          src={contactSupportImage}
          alt="Support desk helping learners and tutors"
          className="h-52 w-full object-cover"
          loading="lazy"
        />
      </div>

      <SectionCard title="Contact Us">
        <div className="mb-4 grid gap-2 sm:grid-cols-3">
          {contactIntents.map((intent) => {
            const isActive = intent.id === activeIntent
            return (
              <button
                key={intent.id}
                type="button"
                onClick={() => setActiveIntent(intent.id)}
                aria-pressed={isActive}
                className={`rounded-xl border px-3 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200 ${
                  isActive
                    ? 'border-indigo-200 bg-indigo-50 text-indigo-900'
                    : 'border-slate-200 bg-slate-50/80 text-slate-700 hover:border-slate-300 hover:bg-white'
                }`}
              >
                {intent.label}
              </button>
            )
          })}
        </div>
        <p className="mb-3 text-sm text-slate-600">For questions about sessions, payments, or tutoring support, contact us:</p>
        <p className="text-lg font-semibold text-slate-900">
          <a href={intentEmailHref} className="text-slate-900 underline decoration-slate-300 underline-offset-4 hover:decoration-slate-700">
            tokyowind420@gmail.com
          </a>
        </p>
        <p className="mt-2 rounded-xl border border-indigo-100 bg-indigo-50/50 px-3 py-2 text-sm text-slate-700">{selectedIntent.detail}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a href={intentEmailHref} className={primaryButtonClassName}>Email about {selectedIntent.label}</a>
          <button
            type="button"
            className={secondaryButtonClassName}
            onClick={async () => {
              await navigator.clipboard.writeText('tokyowind420@gmail.com')
              setCopiedEmail(true)
              setTimeout(() => setCopiedEmail(false), 1200)
            }}
          >
            {copiedEmail ? 'Email copied' : 'Copy email'}
          </button>
        </div>
        <p className="mt-3 text-sm text-slate-600">
          We typically respond within 24 hours for platform, session, and tutor inquiries.
        </p>
      </SectionCard>
    </div>
  )
}

export function DisclosurePage() {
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
