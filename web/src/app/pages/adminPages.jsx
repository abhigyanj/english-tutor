import { useCallback, useEffect, useRef, useState } from 'react'
import {
  EmptyState,
  PageIntro,
  SectionCard,
  StatusMessage,
} from '../shared'
import { getStoredAdminKey, inputClassName, parseApiResponse, primaryButtonClassName, setStoredAdminKey } from '../sharedUtils'

const secondaryButtonClassName = 'inline-flex items-center justify-center rounded-2xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60'
const actionButtonClassName = 'rounded-xl border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-60'
const destructiveButtonClassName = 'rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60'
const successButtonClassName = 'rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60'
const summaryCardBaseClassName = 'rounded-2xl border p-4 shadow-sm'

function formatPercent(value) {
  return `${Math.round((Number(value || 0)) * 100)}%`
}

function formatTimestamp(value) {
  if (!value) {
    return 'Not loaded yet'
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleString()
}

function normalizeText(value) {
  return String(value || '').trim().toLowerCase()
}

function matchesSearch(values, query) {
  if (!query) {
    return true
  }

  return values.some((value) => normalizeText(value).includes(query))
}

function buildTutorPayload(tutor) {
  return {
    name: tutor.name || '',
    timezone: tutor.timezone || '',
    email: tutor.email || '',
    about: tutor.about || '',
    content: tutor.content || '',
    schedule: tutor.schedule || '',
  }
}

function buildDisputePayload(dispute) {
  return {
    status: dispute.status || 'open',
    resolution_notes: dispute.resolution_notes || '',
  }
}

function statusTone(status) {
  switch (String(status || '').toLowerCase()) {
    case 'approved':
    case 'resolved':
      return 'emerald'
    case 'rejected':
    case 'closed':
      return 'rose'
    case 'pending':
    case 'in_review':
      return 'amber'
    default:
      return 'slate'
  }
}

function StatusPill({ value }) {
  const tone = statusTone(value)
  const toneClassName = {
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    rose: 'border-rose-200 bg-rose-50 text-rose-700',
    amber: 'border-amber-200 bg-amber-50 text-amber-700',
    slate: 'border-slate-200 bg-slate-100 text-slate-600',
  }[tone]

  return (
    <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${toneClassName}`}>
      {String(value || 'unknown').replace(/_/g, ' ')}
    </span>
  )
}

function SummaryCard({ label, value, hint, tone = 'slate' }) {
  const toneClassName = {
    slate: 'border-slate-200 bg-slate-50/80',
    indigo: 'border-indigo-200 bg-indigo-50/70',
    emerald: 'border-emerald-200 bg-emerald-50/70',
    amber: 'border-amber-200 bg-amber-50/70',
    rose: 'border-rose-200 bg-rose-50/70',
  }[tone]

  return (
    <div className={`${summaryCardBaseClassName} ${toneClassName}`}>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-slate-900">{value}</p>
      {hint ? <p className="mt-2 text-xs text-slate-600">{hint}</p> : null}
    </div>
  )
}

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

      if (!adminKey) {
        if (isMounted) {
          setMetrics(null)
          setAdminSummary(null)
          setAdminError('Admin API key is required to access analytics.')
          setIsLoading(false)
        }
        return
      }

      try {
        const funnelPayload = await fetch('/api/analytics/funnel', {
          headers: {
            'X-Admin-Key': adminKey,
          },
        }).then(parseApiResponse)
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
              <SummaryCard label="Purchased" value={counts.purchased} tone="slate" />
              <SummaryCard label="Redeemed" value={counts.redeemed} tone="indigo" />
              <SummaryCard label="Completed" value={counts.completed} tone="emerald" />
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
            <SummaryCard label="Total Orders" value={adminSummary.orders_total || 0} tone="slate" />
            <SummaryCard label="Redeem Rate" value={formatPercent(adminSummary.redeem_rate)} tone="indigo" />
            <SummaryCard label="Completion Rate" value={formatPercent(adminSummary.completion_rate)} tone="emerald" />
            <SummaryCard label="Active Tutors" value={adminSummary.tutors_count || 0} tone="slate" />
            <SummaryCard label="Bookings Logged" value={adminSummary.bookings_total || 0} tone="slate" />
            <SummaryCard label="Open Disputes" value={`${adminSummary.disputes_open || 0} / ${adminSummary.disputes_total || 0}`} tone="amber" />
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
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTutorId, setActiveTutorId] = useState('')

  const adminFetch = useCallback(async (path, options = {}) => {
    const adminKey = String(getStoredAdminKey()).trim()

    if (!adminKey) {
      throw new Error('Admin API key is required to access tutor moderation.')
    }

    return fetch(path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Key': adminKey,
        ...(options.headers || {}),
      },
    }).then(parseApiResponse)
  }, [])

  const loadTutorApplications = useCallback(async () => {
    setError('')
    setIsLoading(true)
    try {
      const [pendingPayload, approvedPayload, rejectedPayload] = await Promise.all([
        adminFetch('/api/admin/tutor-applications?status=pending'),
        adminFetch('/api/admin/tutor-applications?status=approved'),
        adminFetch('/api/admin/tutor-applications?status=rejected'),
      ])

      setPendingTutors(pendingPayload.data?.tutors || [])
      setApprovedTutors(approvedPayload.data?.tutors || [])
      setRejectedTutors(rejectedPayload.data?.tutors || [])
    } catch (loadError) {
      setError(loadError.message || 'Unable to load tutor applications.')
    } finally {
      setIsLoading(false)
    }
  }, [adminFetch])

  useEffect(() => {
    void loadTutorApplications()
  }, [loadTutorApplications])

  const moderateTutor = async (tutorId, action) => {
    setError('')
    setActionMessage('')
    setActiveTutorId(String(tutorId))

    try {
      const payload = await adminFetch(`/api/admin/tutor-applications/${encodeURIComponent(String(tutorId))}/${action}`, {
        method: 'POST',
      })
      setActionMessage(payload.message || `Tutor application ${action}.`)
      await loadTutorApplications()
    } catch (moderationError) {
      setError(moderationError.message || 'Unable to update tutor application.')
    } finally {
      setActiveTutorId('')
    }
  }

  const normalizedSearch = normalizeText(searchQuery)
  const filteredPendingTutors = pendingTutors.filter((tutor) =>
    matchesSearch([tutor.id, tutor.name, tutor.email, tutor.timezone], normalizedSearch)
  )
  const filteredApprovedTutors = approvedTutors.filter((tutor) =>
    matchesSearch([tutor.id, tutor.name, tutor.email, tutor.timezone], normalizedSearch)
  )
  const filteredRejectedTutors = rejectedTutors.filter((tutor) =>
    matchesSearch([tutor.id, tutor.name, tutor.email, tutor.timezone], normalizedSearch)
  )

  return (
    <div className="space-y-6">
      <PageIntro
        badge="Moderation"
        title="Tutor moderation"
        description="Review applications quickly, search across candidates, and resolve pending approvals without losing context."
      />

      {actionMessage ? <StatusMessage tone="success">{actionMessage}</StatusMessage> : null}
      {error ? <StatusMessage tone="error">{error}</StatusMessage> : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard label="Pending" value={pendingTutors.length} hint="Needs a decision" tone="amber" />
        <SummaryCard label="Approved" value={approvedTutors.length} hint="Visible in the tutor list" tone="emerald" />
        <SummaryCard label="Rejected" value={rejectedTutors.length} hint="Application declined" tone="rose" />
      </div>

      <SectionCard title="Queue Controls">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
          <input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            className={inputClassName}
            placeholder="Search by tutor name, email, timezone, or ID"
          />
          <button type="button" onClick={loadTutorApplications} disabled={isLoading} className={secondaryButtonClassName}>
            {isLoading ? 'Refreshing…' : 'Refresh Queue'}
          </button>
        </div>
      </SectionCard>

      <SectionCard title={`Pending Applications (${filteredPendingTutors.length})`}>
        {isLoading ? (
          <p className="text-sm text-slate-500">Loading pending applications…</p>
        ) : filteredPendingTutors.length === 0 ? (
          <EmptyState
            title={pendingTutors.length === 0 ? 'No pending applications' : 'No pending tutors match your search'}
            description={pendingTutors.length === 0 ? 'All tutor applications are already reviewed.' : 'Try a different name, timezone, email, or tutor ID.'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="px-3 py-2.5 font-medium">Tutor</th>
                  <th className="px-3 py-2.5 font-medium">ID</th>
                  <th className="px-3 py-2.5 font-medium">Email</th>
                  <th className="px-3 py-2.5 font-medium">Timezone</th>
                  <th className="px-3 py-2.5 font-medium">About</th>
                  <th className="px-3 py-2.5 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPendingTutors.map((tutor) => {
                  const isBusy = activeTutorId === String(tutor.id)

                  return (
                    <tr key={tutor.id} className="border-b border-slate-100 align-top">
                      <td className="px-3 py-3 font-medium text-slate-900">{tutor.name}</td>
                      <td className="px-3 py-3 text-slate-600">{tutor.id}</td>
                      <td className="px-3 py-3 text-slate-700">{tutor.email}</td>
                      <td className="px-3 py-3 text-slate-700">{tutor.timezone}</td>
                      <td className="max-w-sm px-3 py-3 text-slate-600">{tutor.about || 'No bio provided.'}</td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-2">
                          <button type="button" onClick={() => moderateTutor(tutor.id, 'approve')} disabled={isBusy} className={successButtonClassName}>
                            {isBusy ? 'Saving…' : 'Approve'}
                          </button>
                          <button type="button" onClick={() => moderateTutor(tutor.id, 'reject')} disabled={isBusy} className={destructiveButtonClassName}>
                            {isBusy ? 'Saving…' : 'Reject'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title={`Approved Tutors (${filteredApprovedTutors.length})`}>
          {filteredApprovedTutors.length === 0 ? (
            <EmptyState
              title={approvedTutors.length === 0 ? 'No approved tutors yet' : 'No approved tutors match your search'}
              description="Adjust the search to see approved applications."
            />
          ) : (
            <ul className="space-y-2 text-sm">
              {filteredApprovedTutors.map((tutor) => (
                <li key={tutor.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2">
                  <div>
                    <p className="font-medium text-slate-900">{tutor.name}</p>
                    <p className="text-xs text-slate-500">{tutor.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill value="approved" />
                    <span className="text-slate-500">{tutor.id}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title={`Rejected Applications (${filteredRejectedTutors.length})`}>
          {filteredRejectedTutors.length === 0 ? (
            <EmptyState
              title={rejectedTutors.length === 0 ? 'No rejected applications' : 'No rejected tutors match your search'}
              description="Adjust the search to see rejected applications."
            />
          ) : (
            <ul className="space-y-2 text-sm">
              {filteredRejectedTutors.map((tutor) => (
                <li key={tutor.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2">
                  <div>
                    <p className="font-medium text-slate-900">{tutor.name}</p>
                    <p className="text-xs text-slate-500">{tutor.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill value="rejected" />
                    <span className="text-slate-500">{tutor.id}</span>
                  </div>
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
  const initialAdminKeyRef = useRef(getStoredAdminKey())
  const hasAutoLoadedRef = useRef(false)
  const [adminKey, setAdminKey] = useState(initialAdminKeyRef.current)
  const [reports, setReports] = useState(null)
  const [tutors, setTutors] = useState([])
  const [originalTutors, setOriginalTutors] = useState([])
  const [disputes, setDisputes] = useState([])
  const [originalDisputes, setOriginalDisputes] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [tutorSearch, setTutorSearch] = useState('')
  const [disputeSearch, setDisputeSearch] = useState('')
  const [disputeStatusFilter, setDisputeStatusFilter] = useState('all')
  const [activeTutorId, setActiveTutorId] = useState('')
  const [deleteTutorId, setDeleteTutorId] = useState('')
  const [activeDisputeId, setActiveDisputeId] = useState('')
  const [lastLoadedAt, setLastLoadedAt] = useState('')

  const adminFetch = useCallback(async (path, options = {}) => {
    const response = await fetch(path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Key': adminKey,
        ...(options.headers || {}),
      },
    })

    return parseApiResponse(response)
  }, [adminKey])

  const loadAdminData = useCallback(async () => {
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

      const nextTutors = tutorsPayload.data?.tutors || []
      const nextDisputes = disputesPayload.data?.disputes || []

      setReports(reportsPayload.data?.summary || null)
      setTutors(nextTutors)
      setOriginalTutors(nextTutors)
      setDisputes(nextDisputes)
      setOriginalDisputes(nextDisputes)
      setLastLoadedAt(new Date().toISOString())
    } catch (adminError) {
      setError(adminError.message || 'Unable to load admin console data.')
    } finally {
      setIsLoading(false)
    }
  }, [adminFetch, adminKey])

  useEffect(() => {
    if (hasAutoLoadedRef.current) {
      return
    }

    hasAutoLoadedRef.current = true

    if (initialAdminKeyRef.current.trim()) {
      void loadAdminData()
    }
  }, [loadAdminData])

  const handleAdminSignOut = () => {
    setStoredAdminKey('')
    setAdminKey('')
    setReports(null)
    setTutors([])
    setOriginalTutors([])
    setDisputes([])
    setOriginalDisputes([])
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

  const originalTutorMap = Object.fromEntries(originalTutors.map((tutor) => [String(tutor.id), buildTutorPayload(tutor)]))
  const originalDisputeMap = Object.fromEntries(originalDisputes.map((dispute) => [String(dispute.id), buildDisputePayload(dispute)]))

  const tutorHasChanges = (tutor) => {
    const originalTutor = originalTutorMap[String(tutor.id)]
    return JSON.stringify(buildTutorPayload(tutor)) !== JSON.stringify(originalTutor)
  }

  const disputeHasChanges = (dispute) => {
    const originalDispute = originalDisputeMap[String(dispute.id)]
    return JSON.stringify(buildDisputePayload(dispute)) !== JSON.stringify(originalDispute)
  }

  const saveTutor = async (tutorId) => {
    setError('')
    setSuccessMessage('')
    const tutor = tutors.find((item) => String(item.id) === String(tutorId))
    if (!tutor) {
      return
    }

    setActiveTutorId(String(tutorId))

    try {
      await adminFetch(`/api/admin/tutors/${encodeURIComponent(String(tutorId))}`, {
        method: 'PATCH',
        body: JSON.stringify(buildTutorPayload(tutor)),
      })
      setSuccessMessage(`Tutor ${tutorId} updated.`)
      await loadAdminData()
    } catch (saveError) {
      setError(saveError.message || 'Unable to update tutor.')
    } finally {
      setActiveTutorId('')
    }
  }

  const deleteTutor = async (tutorId) => {
    setError('')
    setSuccessMessage('')
    if (!window.confirm(`Delete tutor ${tutorId}?`)) {
      return
    }

    setDeleteTutorId(String(tutorId))

    try {
      await adminFetch(`/api/admin/tutors/${encodeURIComponent(String(tutorId))}`, {
        method: 'DELETE',
      })
      setSuccessMessage(`Tutor ${tutorId} removed.`)
      await loadAdminData()
    } catch (deleteError) {
      setError(deleteError.message || 'Unable to delete tutor.')
    } finally {
      setDeleteTutorId('')
    }
  }

  const saveDispute = async (disputeId) => {
    setError('')
    setSuccessMessage('')
    const dispute = disputes.find((item) => Number(item.id) === Number(disputeId))
    if (!dispute) {
      return
    }

    setActiveDisputeId(String(disputeId))

    try {
      await adminFetch(`/api/admin/disputes/${disputeId}`, {
        method: 'PATCH',
        body: JSON.stringify(buildDisputePayload(dispute)),
      })
      setSuccessMessage(`Dispute ${disputeId} updated.`)
      await loadAdminData()
    } catch (saveError) {
      setError(saveError.message || 'Unable to update dispute.')
    } finally {
      setActiveDisputeId('')
    }
  }

  const normalizedTutorSearch = normalizeText(tutorSearch)
  const normalizedDisputeSearch = normalizeText(disputeSearch)

  const filteredTutors = tutors.filter((tutor) =>
    matchesSearch([tutor.id, tutor.name, tutor.email, tutor.timezone, tutor.schedule], normalizedTutorSearch)
  )

  const filteredDisputes = disputes.filter((dispute) => {
    const matchesStatus = disputeStatusFilter === 'all' || String(dispute.status || 'open') === disputeStatusFilter
    return matchesStatus && matchesSearch(
      [dispute.id, dispute.purchase_code, dispute.reporter_email, dispute.description, dispute.resolution_notes],
      normalizedDisputeSearch
    )
  })

  const unsavedTutorCount = tutors.filter((tutor) => tutorHasChanges(tutor)).length
  const unsavedDisputeCount = disputes.filter((dispute) => disputeHasChanges(dispute)).length
  const openDisputeCount = disputes.filter((dispute) => ['open', 'in_review'].includes(String(dispute.status || 'open'))).length

  return (
    <div className="space-y-6">
      <PageIntro
        badge="Admin"
        title="Admin console"
        description="Manage tutors, review reports, and resolve disputes from one focused workspace."
      />

      <SectionCard title="Access">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
            <input
              value={adminKey}
              onChange={(event) => setAdminKey(event.target.value.trim())}
              className={inputClassName}
              placeholder="Enter ADMIN_API_KEY"
            />
            <button type="button" onClick={loadAdminData} disabled={isLoading} className={primaryButtonClassName}>
              {isLoading ? 'Loading…' : reports || tutors.length || disputes.length ? 'Refresh Console' : 'Load Console'}
            </button>
            <button type="button" onClick={handleAdminSignOut} className={secondaryButtonClassName}>
              Sign out Admin
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
            <p>Admin key is stored only for this browser session and is cleared when you sign out or close the tab.</p>
            <p>Last loaded: <span className="font-medium text-slate-900">{formatTimestamp(lastLoadedAt)}</span></p>
          </div>
        </div>
      </SectionCard>

      {error ? <StatusMessage tone="error">{error}</StatusMessage> : null}
      {successMessage ? <StatusMessage tone="success">{successMessage}</StatusMessage> : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Reports Loaded" value={reports ? 'Yes' : 'No'} hint={reports ? 'Operational metrics are available.' : 'Load the console to fetch reports.'} tone={reports ? 'emerald' : 'amber'} />
        <SummaryCard label="Tutor Records" value={tutors.length} hint={`${filteredTutors.length} visible after filtering`} tone="indigo" />
        <SummaryCard label="Open Disputes" value={openDisputeCount} hint={`${disputes.length} total disputes loaded`} tone="amber" />
        <SummaryCard label="Unsaved Edits" value={unsavedTutorCount + unsavedDisputeCount} hint={`${unsavedTutorCount} tutor edits, ${unsavedDisputeCount} dispute edits`} tone={unsavedTutorCount + unsavedDisputeCount ? 'rose' : 'emerald'} />
      </div>

      {reports ? (
        <SectionCard title="Reports">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCard label="Tutors" value={reports.tutors_count || 0} tone="slate" />
            <SummaryCard label="Orders" value={reports.orders_total || 0} tone="slate" />
            <SummaryCard label="Redeemed" value={reports.orders_redeemed || 0} tone="indigo" />
            <SummaryCard label="Completed" value={reports.orders_completed || 0} tone="emerald" />
            <SummaryCard label="Bookings" value={reports.bookings_total || 0} tone="slate" />
            <SummaryCard label="Open Disputes" value={reports.disputes_open || 0} tone="amber" />
            <SummaryCard label="Total Disputes" value={reports.disputes_total || 0} tone="slate" />
            <SummaryCard label="Completion Rate" value={formatPercent(reports.completion_rate)} tone="emerald" />
          </div>
        </SectionCard>
      ) : null}

      <SectionCard title="Tutors">
        <div className="space-y-4">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
            <input
              value={tutorSearch}
              onChange={(event) => setTutorSearch(event.target.value)}
              className={inputClassName}
              placeholder="Search tutors by name, email, timezone, schedule, or ID"
            />
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-600">
              {filteredTutors.length} of {tutors.length} tutors shown
            </div>
          </div>

          {tutors.length === 0 ? (
            <EmptyState title="No tutor data loaded" description="Load the admin console to fetch tutor records." />
          ) : filteredTutors.length === 0 ? (
            <EmptyState title="No tutors match your search" description="Try a different tutor name, email, timezone, schedule, or ID." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1200px] text-left text-sm">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5 font-medium">Tutor</th>
                    <th className="px-3 py-2.5 font-medium">Status</th>
                    <th className="px-3 py-2.5 font-medium">Timezone</th>
                    <th className="px-3 py-2.5 font-medium">Email</th>
                    <th className="px-3 py-2.5 font-medium">Schedule</th>
                    <th className="px-3 py-2.5 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTutors.map((tutor) => {
                    const isSaving = activeTutorId === String(tutor.id)
                    const isDeleting = deleteTutorId === String(tutor.id)
                    const isDirty = tutorHasChanges(tutor)

                    return (
                      <tr key={tutor.id} className="border-b border-slate-100 align-top">
                        <td className="px-3 py-3">
                          <div className="space-y-2">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">ID {tutor.id}</p>
                            <input className={inputClassName} value={tutor.name || ''} onChange={(event) => updateTutorField(tutor.id, 'name', event.target.value)} />
                          </div>
                        </td>
                        <td className="px-3 py-3"><StatusPill value={tutor.status || 'approved'} /></td>
                        <td className="px-3 py-3"><input className={inputClassName} value={tutor.timezone || ''} onChange={(event) => updateTutorField(tutor.id, 'timezone', event.target.value)} /></td>
                        <td className="px-3 py-3"><input className={inputClassName} value={tutor.email || ''} onChange={(event) => updateTutorField(tutor.id, 'email', event.target.value)} /></td>
                        <td className="px-3 py-3"><input className={inputClassName} value={tutor.schedule || ''} onChange={(event) => updateTutorField(tutor.id, 'schedule', event.target.value)} /></td>
                        <td className="px-3 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <button type="button" onClick={() => saveTutor(tutor.id)} disabled={!isDirty || isSaving || isDeleting} className={actionButtonClassName}>
                              {isSaving ? 'Saving…' : 'Save'}
                            </button>
                            <button type="button" onClick={() => deleteTutor(tutor.id)} disabled={isSaving || isDeleting} className={destructiveButtonClassName}>
                              {isDeleting ? 'Deleting…' : 'Delete'}
                            </button>
                            {isDirty ? <StatusPill value="edited" /> : <span className="text-xs text-slate-400">Saved</span>}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </SectionCard>

      <SectionCard title="Disputes">
        <div className="space-y-4">
          <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_220px_220px]">
            <input
              value={disputeSearch}
              onChange={(event) => setDisputeSearch(event.target.value)}
              className={inputClassName}
              placeholder="Search disputes by reporter, purchase code, ID, or notes"
            />
            <select className={inputClassName} value={disputeStatusFilter} onChange={(event) => setDisputeStatusFilter(event.target.value)}>
              <option value="all">All statuses</option>
              <option value="open">Open</option>
              <option value="in_review">In review</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-600">
              {filteredDisputes.length} of {disputes.length} disputes shown
            </div>
          </div>

          {disputes.length === 0 ? (
            <EmptyState title="No dispute data loaded" description="Load the admin console to fetch dispute records." />
          ) : filteredDisputes.length === 0 ? (
            <EmptyState title="No disputes match your filters" description="Try a different search query or status filter." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1320px] text-left text-sm">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5 font-medium">Case</th>
                    <th className="px-3 py-2.5 font-medium">Reporter</th>
                    <th className="px-3 py-2.5 font-medium">Description</th>
                    <th className="px-3 py-2.5 font-medium">Status</th>
                    <th className="px-3 py-2.5 font-medium">Resolution Notes</th>
                    <th className="px-3 py-2.5 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDisputes.map((dispute) => {
                    const isSaving = activeDisputeId === String(dispute.id)
                    const isDirty = disputeHasChanges(dispute)

                    return (
                      <tr key={dispute.id} className="border-b border-slate-100 align-top">
                        <td className="px-3 py-3">
                          <div className="space-y-1">
                            <p className="font-medium text-slate-900">#{dispute.id}</p>
                            <p className="text-xs text-slate-500">{dispute.purchase_code || 'No purchase code'}</p>
                            <p className="text-xs text-slate-400">{formatTimestamp(dispute.created_at)}</p>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-slate-700">{dispute.reporter_email || 'No reporter email'}</td>
                        <td className="max-w-md px-3 py-3 text-slate-700">{dispute.description || 'No description provided.'}</td>
                        <td className="px-3 py-3">
                          <div className="space-y-2">
                            <StatusPill value={dispute.status || 'open'} />
                            <select className={inputClassName} value={dispute.status || 'open'} onChange={(event) => updateDisputeField(dispute.id, 'status', event.target.value)}>
                              <option value="open">open</option>
                              <option value="in_review">in_review</option>
                              <option value="resolved">resolved</option>
                              <option value="closed">closed</option>
                            </select>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <input className={inputClassName} value={dispute.resolution_notes || ''} onChange={(event) => updateDisputeField(dispute.id, 'resolution_notes', event.target.value)} />
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <button type="button" onClick={() => saveDispute(dispute.id)} disabled={!isDirty || isSaving} className={actionButtonClassName}>
                              {isSaving ? 'Saving…' : 'Save'}
                            </button>
                            {isDirty ? <StatusPill value="edited" /> : <span className="text-xs text-slate-400">Saved</span>}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  )
}
