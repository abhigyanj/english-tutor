import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  EmptyState,
  PageIntro,
  SectionCard,
  StatusMessage,
  getStoredAdminKey,
  inputClassName,
  parseApiResponse,
  primaryButtonClassName,
  setStoredAdminKey,
} from '../shared'

export function AnalyticsDashboardPage() {
  const [metrics, setMetrics] = useState(null)
  const [adminSummary, setAdminSummary] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [funnelError, setFunnelError] = useState('')
  const [adminError, setAdminError] = useState('')

  useEffect(() => {
    let isMounted = true
    const adminKey = getStoredAdminKey().trim()

    const loadAnalytics = async () => {
      setFunnelError('')
      setAdminError('')
      setIsLoading(true)

      try {
        const funnelPayload = await fetch('/api/analytics/funnel').then(parseApiResponse)
        if (isMounted) {
          setMetrics(funnelPayload.data || null)
        }
      } catch (analyticsError) {
        if (isMounted) {
          setFunnelError(analyticsError.message || 'Unable to load funnel analytics.')
        }
      }

      if (adminKey) {
        try {
          const reportPayload = await fetch('/api/admin/reports', {
            headers: {
              'X-Admin-Key': adminKey,
            },
          }).then(parseApiResponse)

          if (isMounted) {
            setAdminSummary(reportPayload.data?.summary || null)
          }
        } catch (reportError) {
          if (isMounted) {
            setAdminSummary(null)
            setAdminError(reportError.message || 'Unable to load admin operational analytics.')
          }
        }
      } else if (isMounted) {
        setAdminSummary(null)
      }

      if (isMounted) {
        setIsLoading(false)
      }
    }

    loadAnalytics()

    return () => {
      isMounted = false
    }
  }, [])

  const counts = metrics?.counts || { purchased: 0, redeemed: 0, completed: 0 }
  const rates = metrics?.rates || { purchase_to_redeem: 0, redeem_to_complete: 0, purchase_to_complete: 0 }
  const dropOff = metrics?.drop_off || { purchase_to_redeem: 0, redeem_to_complete: 0 }

  const percent = (value) => Math.max(0, Math.min(100, Number(value || 0)))
  const purchased = Number(counts.purchased || 0)
  const redeemed = Number(counts.redeemed || 0)
  const completed = Number(counts.completed || 0)
  const overallDropOff = Math.max(0, purchased - completed)
  const topLeakStage = (dropOff.purchase_to_redeem || 0) >= (dropOff.redeem_to_complete || 0)
    ? 'Purchase → Redeem'
    : 'Redeem → Complete'

  return (
    <div className="space-y-6">
      <PageIntro
        badge="Admin Analytics"
        title="Operations analytics"
        description="Funnel performance, leakage diagnostics, and admin operations signals."
      />

      {funnelError ? <StatusMessage tone="error">{funnelError}</StatusMessage> : null}
      {adminError ? <StatusMessage tone="warning">{adminError}</StatusMessage> : null}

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

            <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-slate-500">End-to-end leakage</p>
                <p className="text-xl font-semibold text-slate-900">{overallDropOff}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Best retained stage</p>
                <p className="text-sm font-semibold text-slate-900">
                  {percent(rates.purchase_to_redeem) >= percent(rates.redeem_to_complete) ? 'Purchase → Redeem' : 'Redeem → Complete'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Highest leakage stage</p>
                <p className="text-sm font-semibold text-slate-900">{topLeakStage}</p>
              </div>
            </div>
          </>
        )}
      </SectionCard>

      <SectionCard title="Funnel Diagnostics">
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="h-10 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="px-3 py-2.5 font-medium">Stage</th>
                  <th className="px-3 py-2.5 font-medium">Input</th>
                  <th className="px-3 py-2.5 font-medium">Output</th>
                  <th className="px-3 py-2.5 font-medium">Conversion</th>
                  <th className="px-3 py-2.5 font-medium">Drop-off</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-slate-100">
                  <td className="px-3 py-3">Purchase → Redeem</td>
                  <td className="px-3 py-3">{purchased}</td>
                  <td className="px-3 py-3">{redeemed}</td>
                  <td className="px-3 py-3">{percent(rates.purchase_to_redeem)}%</td>
                  <td className="px-3 py-3">{dropOff.purchase_to_redeem}</td>
                </tr>
                <tr className="border-b border-slate-100">
                  <td className="px-3 py-3">Redeem → Complete</td>
                  <td className="px-3 py-3">{redeemed}</td>
                  <td className="px-3 py-3">{completed}</td>
                  <td className="px-3 py-3">{percent(rates.redeem_to_complete)}%</td>
                  <td className="px-3 py-3">{dropOff.redeem_to_complete}</td>
                </tr>
                <tr>
                  <td className="px-3 py-3">Purchase → Complete</td>
                  <td className="px-3 py-3">{purchased}</td>
                  <td className="px-3 py-3">{completed}</td>
                  <td className="px-3 py-3">{percent(rates.purchase_to_complete)}%</td>
                  <td className="px-3 py-3">{overallDropOff}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {adminSummary ? (
        <SectionCard title="Admin Operations Health">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <p className="text-xs text-slate-500">Total Orders</p>
              <p className="text-2xl font-semibold text-slate-900">{adminSummary.orders_total || 0}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <p className="text-xs text-slate-500">Redeem Rate</p>
              <p className="text-2xl font-semibold text-slate-900">{Math.round((adminSummary.redeem_rate || 0) * 100)}%</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <p className="text-xs text-slate-500">Completion Rate</p>
              <p className="text-2xl font-semibold text-slate-900">{Math.round((adminSummary.completion_rate || 0) * 100)}%</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <p className="text-xs text-slate-500">Active Tutors</p>
              <p className="text-2xl font-semibold text-slate-900">{adminSummary.tutors_count || 0}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <p className="text-xs text-slate-500">Bookings Logged</p>
              <p className="text-2xl font-semibold text-slate-900">{adminSummary.bookings_total || 0}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <p className="text-xs text-slate-500">Open Disputes</p>
              <p className="text-2xl font-semibold text-slate-900">{adminSummary.disputes_open || 0} / {adminSummary.disputes_total || 0}</p>
            </div>
          </div>
        </SectionCard>
      ) : null}
    </div>
  )
}

export function TutorModerationPage() {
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

export function AdminConsolePage() {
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
