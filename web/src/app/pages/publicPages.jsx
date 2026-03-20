import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  AvailabilityHeatmap,
  EmptyState,
  PageIntro,
  SessionFlow,
  SectionCard,
  SkeletonRows,
  StatusMessage,
} from '../shared'
import { formatTimeLabel, quarterHourOptions, tutorMatchesAvailability } from '../availability'
import { inputClassName, parseApiResponse, primaryButtonClassName, secondaryButtonClassName, weekDays } from '../sharedUtils'
import { useDocumentMeta } from '../useDocumentMeta'
import { getMyReferralCode } from '../referral'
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
    description: 'Once the session is done, completion is recorded so both students and tutors can see consistent progress.',
    benefit: 'Transparent session history and outcomes.',
    cta: { to: '/session-history', label: 'View Session History' },
  },
]

const aboutFocusCards = [
  {
    id: 'practice',
    title: 'Why Practice Matters',
    summary: 'Regular practice develops practical fluency and confidence in real situations.',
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

const notFoundDestinations = [
  {
    to: '/',
    label: 'Go to homepage',
    eyebrow: 'Start here',
    description: 'See the main learning paths, testimonials, and the quickest way to book a session.',
  },
  {
    to: '/purchase-session',
    label: 'Book a session',
    eyebrow: 'Ready now',
    description: 'Jump straight into the paid booking flow if you already know what you need.',
  },
  {
    to: '/tutors',
    label: 'Browse tutors',
    eyebrow: 'Compare options',
    description: 'Explore tutor profiles, availability, and timezone fit before choosing your next step.',
  },
  {
    to: '/contact-us',
    label: 'Contact support',
    eyebrow: 'Need help?',
    description: 'Reach out if you were following an old link or expected something different here.',
  },
]

const learningPaths = [
  {
    id: 'paid-session',
    eyebrow: 'Fastest path',
    title: 'Book a live 1:1 session now',
    description: 'Best for students who already know they want speaking practice, exam support, or writing feedback this week.',
    bullets: ['Transparent starter price', 'Tutor directory with timezone fit', 'Track progress from booking to completion'],
    primaryCta: { to: '/purchase-session', label: 'Book a Session' },
    secondaryCta: { to: '/tutors', label: 'Browse Tutors' },
  },
  {
    id: 'free-diagnostic',
    eyebrow: 'Low-pressure start',
    title: 'Get a free diagnostic recommendation',
    description: 'Best for students who are unsure where to start and want help choosing the right tutor, focus area, or session plan.',
    bullets: ['Share your current level and goals', 'Tell us what feels hardest right now', 'Get a clearer recommendation before paying'],
    primaryCta: { to: '/free-consultation', label: 'Start Free Diagnostic' },
    secondaryCta: { to: '/waitlist', label: 'See Matching Options' },
  },
]

const trustPillars = [
  {
    title: 'Transparent pricing',
    description: 'Students see the entry price up front and can move from purchase to tutor contact without hidden steps.',
  },
  {
    title: 'Timezone-aware matching',
    description: 'Tutor selection and waitlist matching are built around real weekly availability, not generic profiles.',
  },
  {
    title: 'Trackable session flow',
    description: 'Every session moves through purchase, redemption, completion, and history so students can trust the process.',
  },
]

const tutorTrustSignals = [
  'Quality score based on profile strength and completed sessions',
  'Weekly availability visualization before booking',
  'Direct handoff into a real booking picker with tutor and slot preselected',
]

const defaultTestimonials = [
  {
    display_name: 'Sofia Martinez',
    quote: 'The sessions really helped me organise my ideas when analysing texts. I used to struggle explaining my thoughts clearly in class discussions, but practising responses out loud made a big difference before my English assessments.',
    rating: 5,
    tutor_name: null,
    tutor_timezone: null,
    is_sample: false,
  },
  {
    display_name: 'Daniel Kim',
    quote: 'I wanted to become more comfortable speaking English without freezing during sessions. The practice felt relaxed and natural, and getting small corrections while talking helped improve my pronunciation a lot.',
    rating: 5,
    tutor_name: null,
    tutor_timezone: null,
    is_sample: false,
  },
  {
    display_name: 'Emma Thompson',
    quote: 'I usually understand the material but had trouble turning my ideas into clear essays. The tutoring helped me structure paragraphs better and express my arguments more clearly in my assignments.',
    rating: 5,
    tutor_name: null,
    tutor_timezone: null,
    is_sample: false,
  },
]

export function HomePage() {
  useDocumentMeta(
    'Affordable Private English Tutoring Online',
    'Book affordable 1-on-1 English conversation practice sessions online. Qualified tutors, exam support, and free diagnostic available. Build real speaking confidence today.',
  )
  const [activeJourneyStep, setActiveJourneyStep] = useState(1)
  const activeJourney = homeJourneySteps.find((step) => step.id === activeJourneyStep) || homeJourneySteps[0]
  const [testimonials, setTestimonials] = useState([])
  const [testimonialsLoading, setTestimonialsLoading] = useState(true)
  const [hasLiveTestimonials, setHasLiveTestimonials] = useState(false)

  useEffect(() => {
    let isActive = true

    fetch('/api/testimonials?limit=4').then(parseApiResponse).catch(() => null).then((testimonialPayload) => {
      if (!isActive) {
        return
      }

      const liveTestimonials = testimonialPayload?.data?.testimonials || []
      setHasLiveTestimonials(liveTestimonials.length > 0)
      setTestimonials(liveTestimonials.length > 0 ? liveTestimonials : defaultTestimonials)
      setTestimonialsLoading(false)
    })

    return () => {
      isActive = false
    }
  }, [])

  return (
    <div className="space-y-6">
      <PageIntro
        badge="Live English support"
        title="Book a focused English session or start with a free diagnostic"
        description="For English learners, regular practice, and students who want clearer speaking or writing support fast. Choose the paid path if you are ready to book, or start with a free diagnostic if you want help deciding what to do next."
        actions={[
          <Link key="purchase" className={primaryButtonClassName} to="/purchase-session">
            Book a Session
          </Link>,
          <Link
            key="diagnostic"
            className={secondaryButtonClassName}
            to="/free-consultation"
          >
            Start Free Diagnostic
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
            <p className="text-sm font-medium text-slate-700">1-to-1 tutoring sessions designed for steady fluency growth.</p>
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
              alt="Focused one-on-one English practice"
              className="h-36 w-full object-cover"
              loading="lazy"
            />
            <p className="px-4 py-3 text-sm text-slate-600">Consistent speaking practice builds real confidence.</p>
          </div>
        </div>
      </section>

      <SectionCard title="Choose your starting point">
        <div className="grid gap-4 lg:grid-cols-2">
          {learningPaths.map((path) => (
            <div key={path.id} className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">{path.eyebrow}</p>
              <h3 className="mt-2 text-xl font-semibold text-slate-900">{path.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-700">{path.description}</p>
              <ul className="mt-4 space-y-2 text-sm text-slate-700">
                {path.bullets.map((bullet) => (
                  <li key={bullet} className="rounded-xl border border-slate-200 bg-white px-3 py-2">{bullet}</li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link className={primaryButtonClassName} to={path.primaryCta.to}>{path.primaryCta.label}</Link>
                <Link className={secondaryButtonClassName} to={path.secondaryCta.to}>{path.secondaryCta.label}</Link>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Why students can trust the flow">
        <div className="grid gap-4 md:grid-cols-3">
          {trustPillars.map((pillar) => (
            <div key={pillar.title} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h3 className="text-base font-semibold text-slate-900">{pillar.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{pillar.description}</p>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title={hasLiveTestimonials ? 'Student testimonials' : 'Common student use cases'}>
        {!hasLiveTestimonials ? (
          <p className="mb-4 text-sm leading-6 text-slate-600">
            These are example student scenarios, not submitted reviews. Real testimonials will appear here after completed sessions are shared publicly.
          </p>
        ) : null}
        {testimonialsLoading ? <SkeletonRows rows={3} /> : null}
        {!testimonialsLoading ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {testimonials.map((testimonial, index) => (
              <div key={`${testimonial.display_name}-${index}`} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm leading-7 text-slate-700">“{testimonial.quote}”</p>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{testimonial.display_name}</p>
                    <p className="text-xs text-slate-500">
                      {testimonial.tutor_name ? `Worked with ${testimonial.tutor_name}` : testimonial.is_sample ? 'Illustrative student scenario' : 'Published after a completed session'}
                    </p>
                  </div>
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                    {Number(testimonial.rating || 5)}/5
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </SectionCard>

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
                  className={`rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200 ${isActive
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
            Buy a session, redeem your code, connect with a tutor, and complete practical English practice at low cost.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link className={primaryButtonClassName} to="/purchase-session">
              Purchase Session
            </Link>
            <Link className={secondaryButtonClassName} to="/free-consultation">
              Free Diagnostic
            </Link>
          </div>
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

      <SectionCard title="Volunteer & Service Information for Tutors">
        <p className="text-sm leading-6 text-slate-600">
          Many tutors join with a mindset of service. If your school or university accepts tutoring as part of a service or volunteer programme, you can use your completed tutoring records here to support reflections and supervisor discussions.
        </p>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
          <li>Log each completed tutoring session through the platform flow.</li>
          <li>Use your session history as supporting evidence for consistency and impact.</li>
          <li>Confirm requirements with your own programme coordinator before submission.</li>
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

      <SectionCard title="Share with friends">
        <p className="mb-4 text-sm leading-6 text-slate-600">
          Know someone who could benefit from affordable English tutoring? Share your personal referral link — when friends visit through your link, you help them discover English practice.
        </p>
        <ReferralShareBox />
      </SectionCard>
    </div>
  )
}

function ReferralShareBox() {
  const [copied, setCopied] = useState(false)
  const referralCode = getMyReferralCode()
  const referralUrl = `https://englishtutoring.tech/?ref=${referralCode}`

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(referralUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Your referral link</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <code className="flex-1 min-w-0 truncate rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
          {referralUrl}
        </code>
        <button
          type="button"
          onClick={handleCopy}
          className={primaryButtonClassName}
        >
          {copied ? 'Copied!' : 'Copy Link'}
        </button>
      </div>
      <p className="mt-2 text-xs text-slate-500">Share this link on social media, messaging apps, or email.</p>
    </div>
  )
}

export function TutorsPage() {
  useDocumentMeta(
    'Browse English Tutors — Find Your Perfect Tutor',
    'Browse our directory of qualified English tutors. Filter by timezone and availability, view quality scores, and book affordable 1-on-1 practice sessions.',
  )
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
  const buildBookingSearch = (tutorId) => {
    const params = new URLSearchParams()
    params.set('tutor_id', String(tutorId))
    if (availabilityDay) {
      params.set('day', availabilityDay)
    }
    if (availabilityTime) {
      params.set('time', availabilityTime)
    }
    return `?${params.toString()}`
  }

  const buildRedeemSearch = (tutorId) => buildBookingSearch(tutorId)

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
        <div className="mb-4 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 md:grid-cols-3">
          {tutorTrustSignals.map((signal) => (
            <p key={signal} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">{signal}</p>
          ))}
        </div>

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
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700">1:1 Tutoring</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700">Completed sessions: {tutor.quality?.completed_sessions ?? 0}</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700">Response rate: {tutor.quality?.response_rate ?? 0}%</span>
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
                  <Link to={{ pathname: '/purchase-session', search: buildBookingSearch(tutor.id) }} className={primaryButtonClassName}>
                    Book with this tutor
                  </Link>
                  <Link to={{ pathname: '/redeem-session', search: buildRedeemSearch(tutor.id) }} className={secondaryButtonClassName}>
                    Choose this tutor
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </SectionCard>
    </div>
  )
}

export function FreeConsultationPage() {
  useDocumentMeta(
    'Free English Diagnostic — Get a Personalized Recommendation',
    'Take a free English diagnostic to discover your level and get a personalized tutor recommendation. No payment required — find out where to start your English learning journey.',
  )
  const browserTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
  const timezoneOptions = browserTimezone && !timezoneSuggestions.includes(browserTimezone)
    ? [browserTimezone, ...timezoneSuggestions]
    : timezoneSuggestions
  const [form, setForm] = useState({
    name: '',
    email: '',
    timezone: browserTimezone,
    current_level: '',
    goal: '',
    challenge: '',
    preferred_focus: '',
    notes: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const updateField = (name, value) => {
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccessMessage('')
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/consultations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      const payload = await parseApiResponse(response)
      const requestData = payload.data?.consultation_request || {}
      setSuccessMessage(
        `${payload.message || 'Request submitted.'} Request ID: ${requestData.id || 'pending'}`,
      )
      setForm({
        name: '',
        email: '',
        timezone: browserTimezone,
        current_level: '',
        goal: '',
        challenge: '',
        preferred_focus: '',
        notes: '',
      })
    } catch (submitError) {
      setError(submitError.message || 'Unable to submit your free diagnostic request right now.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageIntro
        badge="Free diagnostic"
        title="Tell us what feels hard and get a clearer next step"
        description="Use this if you are not ready to book yet. Share your current level, your goal, and the part of English that feels hardest. We use this to improve tutor matching and recommend the best starting point."
        actions={[
          <Link key="book" className={primaryButtonClassName} to="/purchase-session">
            I’m Ready to Book
          </Link>,
          <Link key="tutors" className={secondaryButtonClassName} to="/tutors">
            Browse Tutors First
          </Link>,
        ]}
      />

      <SectionCard title="Free diagnostic form">
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="consult-name" className="mb-1 block text-sm font-medium text-slate-700">Name</label>
              <input id="consult-name" value={form.name} onChange={(event) => updateField('name', event.target.value)} className={inputClassName} required />
            </div>
            <div>
              <label htmlFor="consult-email" className="mb-1 block text-sm font-medium text-slate-700">Email</label>
              <input id="consult-email" type="email" value={form.email} onChange={(event) => updateField('email', event.target.value)} className={inputClassName} required />
            </div>
          </div>

          <div>
            <label htmlFor="consult-timezone" className="mb-1 block text-sm font-medium text-slate-700">Timezone</label>
            <input
              id="consult-timezone"
              list="consult-timezone-options"
              value={form.timezone}
              onChange={(event) => updateField('timezone', event.target.value)}
              className={inputClassName}
              required
            />
            <datalist id="consult-timezone-options">
              {timezoneOptions.map((timezone) => <option key={timezone} value={timezone} />)}
            </datalist>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="consult-level" className="mb-1 block text-sm font-medium text-slate-700">Current level</label>
              <select id="consult-level" value={form.current_level} onChange={(event) => updateField('current_level', event.target.value)} className={inputClassName} required>
                <option value="">Select your current level</option>
                <option value="Beginner">Beginner</option>
                <option value="Elementary">Elementary</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Upper Intermediate">Upper Intermediate</option>
                <option value="Advanced">Advanced</option>
                <option value="Exam prep (IELTS/TOEFL)">Exam prep (IELTS/TOEFL)</option>
              </select>
            </div>
            <div>
              <label htmlFor="consult-focus" className="mb-1 block text-sm font-medium text-slate-700">Preferred focus</label>
              <select id="consult-focus" value={form.preferred_focus} onChange={(event) => updateField('preferred_focus', event.target.value)} className={inputClassName} required>
                <option value="">Choose a focus area</option>
                <option value="Speaking confidence">Speaking confidence</option>
                <option value="Essay feedback">Essay feedback</option>
                <option value="Reading and analysis">Reading and analysis</option>
                <option value="Grammar and accuracy">Grammar and accuracy</option>
                <option value="Exam preparation">Exam preparation</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="consult-goal" className="mb-1 block text-sm font-medium text-slate-700">Main goal</label>
            <textarea id="consult-goal" rows="3" value={form.goal} onChange={(event) => updateField('goal', event.target.value)} className={inputClassName} required placeholder="What would success look like for you over the next few weeks?" />
          </div>

          <div>
            <label htmlFor="consult-challenge" className="mb-1 block text-sm font-medium text-slate-700">Biggest challenge</label>
            <textarea id="consult-challenge" rows="3" value={form.challenge} onChange={(event) => updateField('challenge', event.target.value)} className={inputClassName} required placeholder="What currently feels hardest: speaking, confidence, essay structure, grammar, analysis, etc.?" />
          </div>

          <div>
            <label htmlFor="consult-notes" className="mb-1 block text-sm font-medium text-slate-700">Notes (optional)</label>
            <textarea id="consult-notes" rows="3" value={form.notes} onChange={(event) => updateField('notes', event.target.value)} className={inputClassName} placeholder="Anything else we should know about schedule, exam goals, or tutor preference?" />
          </div>

          <button type="submit" disabled={isSubmitting} className={primaryButtonClassName}>
            {isSubmitting ? 'Submitting…' : 'Submit free diagnostic'}
          </button>
        </form>

        {error ? <StatusMessage tone="error" className="mt-4">{error}</StatusMessage> : null}
        {successMessage ? <StatusMessage tone="success" className="mt-4">{successMessage}</StatusMessage> : null}
      </SectionCard>
    </div>
  )
}

export function WaitlistPage() {
  useDocumentMeta(
    'Join the Waitlist — Get Matched With a Tutor',
    'Join our English tutor waitlist and get matched with the right tutor based on your timezone, availability, and learning goals. Free to join.',
  )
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
                  <p className="mt-1 text-sm text-slate-700">{match.timezone}</p>
                  <div className="mt-2">
                    <AvailabilityHeatmap availabilityText={match.availability_text} title="Tutor weekly availability" />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link to={`/purchase-session?tutor_id=${encodeURIComponent(String(match.tutor_id))}`} className={primaryButtonClassName}>
                      Purchase Session
                    </Link>
                    <Link to={`/redeem-session?tutor_id=${encodeURIComponent(String(match.tutor_id))}`} className={secondaryButtonClassName}>
                      Choose This Tutor
                    </Link>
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
  useDocumentMeta(
    'About Us',
    'Learn about our mission to make English practice accessible and affordable. We connect learners with qualified tutors for meaningful 1-on-1 sessions.',
  )
  const [activeAboutFocus, setActiveAboutFocus] = useState('practice')
  const selectedAboutFocus = aboutFocusCards.find((item) => item.id === activeAboutFocus) || aboutFocusCards[0]

  return (
    <div className="space-y-6">
      <PageIntro
        badge="About"
        title="Built for practical English learning"
        description="We help learners speak more naturally through simple, affordable, human tutoring sessions."
      />

      <SectionCard title="Our Mission">
        <img
          src={aboutMissionImage}
          alt="Learning workspace set up for an English lesson"
          className="mb-4 h-52 w-full rounded-xl object-cover"
          loading="lazy"
        />
        <p className="text-sm leading-6 text-slate-600">
          We provide high-quality, accessible, and affordable English practice to learners worldwide,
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
                className={`rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200 ${isActive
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
          <li>Practical focus on real speaking skills.</li>
          <li>Affordable sessions at ¥100 per lesson.</li>
        </ul>
      </SectionCard>

      <SectionCard title="Our Commitment">
        <img
          src={conversationImage}
          alt="Practice-focused study with clear speaking goals"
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
  useDocumentMeta(
    'Contact Us — Get Help With Sessions & Tutoring',
    'Contact our English tutoring support team for help with sessions, payments, tutor onboarding, or any other questions.',
  )
  const [activeIntent, setActiveIntent] = useState('session')
  const selectedIntent = contactIntents.find((intent) => intent.id === activeIntent) || contactIntents[0]
  const intentEmailHref = `mailto:support@englishtutoring.tech?subject=${encodeURIComponent(selectedIntent.subject)}`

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
                className={`rounded-xl border px-3 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200 ${isActive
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
            support@englishtutoring.tech
          </a>
        </p>
        <p className="mt-2 rounded-xl border border-indigo-100 bg-indigo-50/50 px-3 py-2 text-sm text-slate-700">{selectedIntent.detail}</p>
        <p className="mt-3 text-sm text-slate-600">
          We typically respond within 24 hours for platform, session, and tutor inquiries.
        </p>
      </SectionCard>
    </div>
  )
}

export function DisclosurePage() {
  useDocumentMeta(
    'Commerce Disclosure',
    'Transparent legal and commerce disclosure details for the English tutoring platform.',
  )
  return (
    <div className="space-y-6">
      <PageIntro
        badge="Legal"
        title="Commerce Disclosure"
        description="Transparent legal and transaction details for the platform."
      />

      <SectionCard title="Commerce Disclosure">
        <div className="space-y-2 text-sm">
          <p><span className="font-semibold">Legal Name:</span> Abhigyan Jaiswal</p>
          <p><span className="font-semibold">Address:</span> We will disclose without delay if requested.</p>
          <p><span className="font-semibold">Phone Number:</span> We will disclose without delay if requested.</p>
          <p>
            <span className="font-semibold">Email Address:</span>{' '}
            <a href="mailto:support@englishtutoring.tech" className="font-medium text-slate-900 underline decoration-slate-300 underline-offset-4 hover:decoration-slate-700">
              support@englishtutoring.tech
            </a>
          </p>
          <p><span className="font-semibold">Head of Operations:</span> Abhigyan Jaiswal</p>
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

export function NotFoundPage() {
  useDocumentMeta(
    '404 Page Not Found',
    'The page you requested could not be found. Return to the homepage, browse tutors, or contact support.',
  )
  const location = useLocation()

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[2rem] border border-slate-200 bg-white/90 p-6 shadow-sm backdrop-blur sm:p-8">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute left-[-8%] top-[-18%] h-52 w-52 rounded-full bg-amber-100/70 blur-3xl" />
          <div className="absolute bottom-[-12%] right-[-6%] h-64 w-64 rounded-full bg-indigo-100/70 blur-3xl" />
        </div>

        <div className="relative grid gap-6 lg:grid-cols-[1.3fr_0.9fr] lg:items-start">
          <div>
            <p className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-amber-800">
              404 Error
            </p>
            <div className="mt-4 inline-flex rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-xs font-medium text-slate-500">
              Requested path: <span className="ml-1 font-semibold text-slate-700">{location.pathname}</span>
            </div>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              That page is not part of the tutoring map.
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
              The link may be outdated, mistyped, or no longer available. You can head back to the homepage,
              jump into booking, or pick a more useful path from the shortcuts here.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link className={primaryButtonClassName} to="/">
                Back to Homepage
              </Link>
              <Link className={secondaryButtonClassName} to="/purchase-session">
                Book a Session
              </Link>
              <Link className={secondaryButtonClassName} to="/contact-us">
                Contact Support
              </Link>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Helpful shortcuts</p>
            <div className="mt-4 space-y-3">
              {notFoundDestinations.map((destination) => (
                <Link
                  key={destination.to}
                  to={destination.to}
                  className="block rounded-2xl border border-slate-200 bg-slate-50/80 p-4 transition hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white"
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{destination.eyebrow}</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{destination.label}</p>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{destination.description}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <SectionCard title="Most common next steps">
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              to="/free-consultation"
              className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition hover:border-slate-300 hover:bg-white"
            >
              <p className="text-sm font-semibold text-slate-900">Start with a free diagnostic</p>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                Best if you want guidance before paying or are unsure which tutor or focus area fits.
              </p>
            </Link>
            <Link
              to="/faq"
              className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition hover:border-slate-300 hover:bg-white"
            >
              <p className="text-sm font-semibold text-slate-900">Read the FAQ</p>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                Find quick answers about sessions, payments, tutor matching, and how the platform works.
              </p>
            </Link>
          </div>
        </SectionCard>

        <SectionCard title="Think this is a mistake?">
          <p className="text-sm leading-6 text-slate-600">
            If you followed a saved link, a search result, or a message from us and expected a real page here,
            let us know so we can fix it.
          </p>
          <p className="mt-4 text-sm font-semibold text-slate-900">
            <a
              href="mailto:support@englishtutoring.tech?subject=Broken%20link%20report"
              className="underline decoration-slate-300 underline-offset-4 hover:decoration-slate-700"
            >
              support@englishtutoring.tech
            </a>
          </p>
        </SectionCard>
      </div>
    </div>
  )
}
