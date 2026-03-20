import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './app/shared'
import { AboutPage, ContactPage, DisclosurePage, FreeConsultationPage, HomePage, NotFoundPage, TutorsPage, WaitlistPage } from './app/pages/publicPages'
import { clearAdminKeyFromCurrentUrl, getAdminKeyFromSearch, hasAdminAccess, setStoredAdminKey } from './app/sharedUtils'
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
  const location = useLocation()
  const queryAdminKey = String(getAdminKeyFromSearch(location.search) || '').trim()
  const canAccessAdmin = hasAdminAccess(location.search)

  useEffect(() => {
    if (queryAdminKey) {
      setStoredAdminKey(queryAdminKey)
      clearAdminKeyFromCurrentUrl()
    }
  }, [queryAdminKey])

  if (!canAccessAdmin) {
    return <Navigate to="/" replace />
  }

  return children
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
