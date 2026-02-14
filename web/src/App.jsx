import { useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'

async function parseApiResponse(response) {
  const payload = await response.json()

  if (!response.ok || payload.ok === false) {
    const message = payload?.error?.message || 'Request failed'
    throw new Error(message)
  }

  return payload
}

const navItems = [
  { to: '/', label: 'Home' },
  { to: '/about-us', label: 'About' },
  { to: '/tutors', label: 'Tutors' },
  { to: '/new-tutor', label: 'Join as Tutor' },
  { to: '/purchase-session', label: 'Purchase' },
  { to: '/redeem-session', label: 'Redeem' },
  { to: '/complete-session', label: 'Complete' },
  { to: '/contact-us', label: 'Contact' },
]

function Layout({ children }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/" className="text-lg font-semibold text-indigo-600">
            English Conversation Practice
          </Link>
          <nav className="flex flex-wrap items-center gap-2 text-sm">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-md px-3 py-1.5 transition ${
                    isActive ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  )
}

function SectionCard({ title, children }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="mb-3 text-xl font-semibold">{title}</h2>
      <div className="text-slate-700">{children}</div>
    </section>
  )
}

function HomePage() {
  return (
    <div className="space-y-6">
      <SectionCard title="Modern React Frontend (Migration Start)">
        <p>This frontend is now React + Tailwind and mapped to your current platform flows.</p>
      </SectionCard>
      <div className="grid gap-6 md:grid-cols-2">
        <SectionCard title="For Tutors">
          <p className="mb-3">Join, receive booking requests, and log completed sessions.</p>
          <Link className="inline-flex rounded-md bg-indigo-600 px-4 py-2 font-medium text-white" to="/new-tutor">
            Become a Tutor
          </Link>
        </SectionCard>
        <SectionCard title="For Students">
          <p className="mb-3">Purchase, redeem, and complete low-cost speaking sessions.</p>
          <Link className="inline-flex rounded-md bg-indigo-600 px-4 py-2 font-medium text-white" to="/purchase-session">
            Purchase Session
          </Link>
        </SectionCard>
      </div>
    </div>
  )
}

function TutorsPage() {
  const [tutors, setTutors] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/tutors')
      .then(parseApiResponse)
      .then((payload) => setTutors(payload.data?.tutors || []))
      .catch(() => setError('Unable to load tutors right now.'))
  }, [])

  return (
    <SectionCard title="Tutors">
      {error ? <p className="mb-3 text-sm text-rose-600">{error}</p> : null}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-slate-500">
            <tr>
              <th className="px-2 py-2">Name</th>
              <th className="px-2 py-2">Tutor ID</th>
              <th className="px-2 py-2">Timezone</th>
              <th className="px-2 py-2">Email</th>
            </tr>
          </thead>
          <tbody>
            {tutors.map((tutor) => (
              <tr key={tutor.id} className="border-b border-slate-100">
                <td className="px-2 py-2 font-medium">{tutor.name}</td>
                <td className="px-2 py-2">{tutor.id}</td>
                <td className="px-2 py-2">{tutor.timezone}</td>
                <td className="px-2 py-2">{tutor.email}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SectionCard>
  )
}

function PurchaseSessionPage() {
  const location = useLocation()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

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

  return (
    <div className="space-y-6">
      <SectionCard title="Purchase Session">
        {status === 'success' ? (
          <p className="mb-3 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            Payment completed. Your purchase code has been processed{sessionId ? ` (${sessionId})` : ''}.
          </p>
        ) : null}
        {status === 'cancel' ? (
          <p className="mb-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            Checkout was canceled. You can start again anytime.
          </p>
        ) : null}
        <p className="mb-3">Get started with affordable English conversation practice.</p>
        <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Important: The purchase email is used for support and for receiving your session code.
        </p>
      </SectionCard>

      <SectionCard title="1 Hour Conversation Session">
        <p className="mb-1 text-3xl font-bold text-indigo-600">¥100</p>
        <p className="mb-4 text-sm text-slate-500">≈ $0.67 USD</p>

        <button
          type="button"
          className="inline-flex rounded-md bg-indigo-600 px-4 py-2 font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          onClick={handleCheckout}
          disabled={isLoading}
        >
          {isLoading ? 'Redirecting to Stripe…' : 'Purchase Session'}
        </button>

        {error ? <p className="mt-3 text-sm text-rose-600">{error}</p> : null}

        <p className="mt-4 text-sm text-slate-600">
          All purchases are securely processed through Stripe.
        </p>
        <p className="mt-2">
          <Link to="/disclosure" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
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

  const params = new URLSearchParams(location.search)
  const status = params.get('status')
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
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/redeem-session', {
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
      setForm({ id: '', tutor_id: '', notes: '' })
    } catch (redeemError) {
      setError(redeemError.message || 'Unable to redeem session right now.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <SectionCard title="Redeem Session">
        <p>Use your purchase code to book a session with your chosen tutor.</p>
      </SectionCard>

      <SectionCard title="Session Booking Form">
        {status === 'success' && legacyTutorEmail ? (
          <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            Successfully redeemed. Please contact tutor: <span className="font-semibold">{legacyTutorEmail}</span>
          </div>
        ) : null}
        {status === 'invalid' && reason ? (
          <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            {reason}
          </div>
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
              onChange={handleChange}
              placeholder="Enter code received via email"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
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
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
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
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex rounded-md bg-indigo-600 px-4 py-2 font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Booking…' : 'Book Session'}
          </button>
        </form>

        {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}

        {success ? (
          <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            Successfully redeemed. Please contact tutor: <span className="font-semibold">{success.tutor_email}</span>
          </div>
        ) : null}
      </SectionCard>
    </div>
  )
}

function CompleteSessionPage() {
  const location = useLocation()
  const [purchaseCode, setPurchaseCode] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const params = new URLSearchParams(location.search)
  const status = params.get('status')
  const reason = params.get('reason')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccessMessage('')
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/complete-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id: purchaseCode }),
      })

      await parseApiResponse(response)

      setSuccessMessage('Successfully completed session. Thanks for using the platform!')
      setPurchaseCode('')
    } catch (completionError) {
      setError(completionError.message || 'Unable to complete session right now.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <SectionCard title="Complete Session">
        <p>Use your purchase code to mark your tutoring session as complete.</p>
      </SectionCard>

      <SectionCard title="Completion Form">
        {status === 'success' ? (
          <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            Successfully completed session. Thanks for using the platform!
          </div>
        ) : null}
        {status === 'invalid' && reason ? (
          <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            {reason}
          </div>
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
              onChange={(event) => setPurchaseCode(event.target.value)}
              placeholder="Enter your purchase code"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex rounded-md bg-indigo-600 px-4 py-2 font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Submitting…' : 'Submit'}
          </button>
        </form>

        {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}
        {successMessage ? (
          <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            {successMessage}
          </div>
        ) : null}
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
    schedule: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(null)

  const params = new URLSearchParams(location.search)
  const status = params.get('status')

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess(null)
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
        schedule: '',
      })
    } catch (submitError) {
      setError(submitError.message || 'Unable to submit tutor profile right now.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <SectionCard title="Join Our Tutor Team">
        <p>Share your knowledge, earn CAS hours, and support students globally.</p>
      </SectionCard>

      <SectionCard title="Tutor Application Form">
        {status === 'success' ? (
          <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            Tutor profile submitted successfully.
          </div>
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
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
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
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                placeholder="e.g. 9, -5, +0"
              />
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
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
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
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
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
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              placeholder="What would you like students to know?"
            />
          </div>

          <div>
            <label htmlFor="tutor-schedule" className="mb-1 block text-sm font-medium text-slate-700">
              Schedule & Availability
            </label>
            <textarea
              id="tutor-schedule"
              name="schedule"
              rows="4"
              required
              value={form.schedule}
              onChange={handleChange}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              placeholder="What days/times can you teach?"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex rounded-md bg-indigo-600 px-4 py-2 font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Submitting…' : 'Submit Application'}
          </button>
        </form>

        {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}
        {success ? (
          <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            {success.message} Your Tutor ID: <span className="font-semibold">{success.tutor_id}</span>
          </div>
        ) : null}
      </SectionCard>
    </div>
  )
}

function AboutPage() {
  return (
    <div className="space-y-6">
      <SectionCard title="About Us">
        <p>Empowering global communication through English conversation.</p>
      </SectionCard>

      <SectionCard title="Our Mission">
        <p>
          We provide high-quality, accessible, and affordable English conversation practice to learners worldwide,
          helping build confidence and fluency.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200 p-4">
            <h3 className="mb-2 text-base font-semibold text-slate-900">Why Conversation Matters</h3>
            <p className="text-sm text-slate-700">
              Conversation develops practical fluency and confidence in real situations.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 p-4">
            <h3 className="mb-2 text-base font-semibold text-slate-900">Our Approach</h3>
            <p className="text-sm text-slate-700">
              We connect learners with tutors for one-on-one sessions that are convenient and meaningful.
            </p>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="What We Offer">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>Practical focus on real conversation skills.</li>
          <li>Affordable sessions at ¥100 per lesson.</li>
        </ul>
      </SectionCard>

      <SectionCard title="Our Commitment">
        <p>
          Session fees support platform sustainability, reliability, and spam prevention for a better learning experience.
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
          <li>Reliable hosting and ongoing development.</li>
          <li>Security and platform operations.</li>
          <li>Spam prevention and user trust.</li>
        </ul>
        <p className="mt-4 text-sm">
          <Link to="/disclosure" className="font-medium text-indigo-600 hover:text-indigo-700">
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
      <SectionCard title="Contact Us">
        <p className="mb-3">For any questions or support, contact us:</p>
        <p className="text-lg font-semibold text-slate-900">
          <a href="mailto:tokyowind420@gmail.com" className="text-indigo-600 hover:text-indigo-700">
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
      <SectionCard title="Commerce Disclosure">
        <div className="space-y-2 text-sm">
          <p><span className="font-semibold">Legal Name:</span> Vaibhav Kumar</p>
          <p><span className="font-semibold">Address:</span> We will disclose without delay if requested.</p>
          <p><span className="font-semibold">Phone Number:</span> We will disclose without delay if requested.</p>
          <p>
            <span className="font-semibold">Email Address:</span>{' '}
            <a href="mailto:tokyowind420@gmail.com" className="text-indigo-600 hover:text-indigo-700">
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
        <Route path="/new-tutor" element={<NewTutorPage />} />
        <Route path="/purchase-session" element={<PurchaseSessionPage />} />
        <Route path="/redeem-session" element={<RedeemSessionPage />} />
        <Route path="/complete-session" element={<CompleteSessionPage />} />
        <Route path="/contact-us" element={<ContactPage />} />
        <Route path="/disclosure" element={<DisclosurePage />} />
      </Routes>
    </Layout>
  )
}

export default App
