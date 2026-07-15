import { useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Layout } from './app/shared'
import { AboutPage, ContactPage, DisclosurePage, FreeConsultationPage, HomePage, NotFoundPage, TutorsPage, WaitlistPage } from './app/pages/publicPages'
import { getStoredAdminKey, inputClassName, primaryButtonClassName, setStoredAdminKey } from './app/sharedUtils'
import {
  CompleteSessionPage,
  NewTutorPage,
  PurchaseSessionPage,
  RedeemSessionPage,
  SessionHistoryPage,
  SessionStatusPage,
} from './app/pages/sessionPages'
import { AdminConsolePage, AnalyticsDashboardPage, TutorModerationPage } from './app/pages/adminPages'
import { BlogArticlePage, BlogListPage } from './app/pages/blogPages'
import { FAQPage } from './app/pages/faqPages'

function RequireAdminAccess({ children }) {
  const [adminKey, setAdminKey] = useState('')
  const [storedKey, setStoredKey] = useState(() => getStoredAdminKey().trim())

  if (storedKey) {
    return children
  }

  const submitAdminKey = (event) => {
    event.preventDefault()
    const cleaned = adminKey.trim()
    if (!cleaned) return
    setStoredAdminKey(cleaned)
    setStoredKey(cleaned)
  }

  return (
    <main className="mx-auto max-w-lg px-4 py-16">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold text-blue-700">Protected area</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">Admin access</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Enter the admin API key configured for this deployment. The key stays in this browser tab and is not added to the URL.
        </p>
        <form className="mt-6 space-y-4" onSubmit={submitAdminKey}>
          <label className="block text-sm font-medium text-slate-700" htmlFor="admin-api-key">Admin API key</label>
          <input
            id="admin-api-key"
            className={inputClassName}
            type="password"
            autoComplete="off"
            value={adminKey}
            onChange={(event) => setAdminKey(event.target.value)}
          />
          <div className="flex gap-3">
            <button className={primaryButtonClassName} type="submit">Continue</button>
            <button className="text-sm font-semibold text-slate-600" type="button" onClick={() => window.location.assign('/')}>Cancel</button>
          </div>
        </form>
      </section>
    </main>
  )
}

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/about-us" element={<AboutPage />} />
        <Route path="/tutors" element={<TutorsPage />} />
        <Route path="/free-consultation" element={<FreeConsultationPage />} />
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
        <Route
          path="/analytics-dashboard"
          element={(
            <RequireAdminAccess>
              <AnalyticsDashboardPage />
            </RequireAdminAccess>
          )}
        />
        <Route
          path="/moderate-tutors"
          element={(
            <RequireAdminAccess>
              <TutorModerationPage />
            </RequireAdminAccess>
          )}
        />
        <Route
          path="/admin"
          element={(
            <RequireAdminAccess>
              <AdminConsolePage />
            </RequireAdminAccess>
          )}
        />
        <Route path="/contact-us" element={<ContactPage />} />
        <Route path="/disclosure" element={<DisclosurePage />} />
        <Route path="/blog" element={<BlogListPage />} />
        <Route path="/blog/:slug" element={<BlogArticlePage />} />
        <Route path="/faq" element={<FAQPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Layout>
  )
}

export default App
