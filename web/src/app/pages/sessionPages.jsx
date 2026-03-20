import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  AvailabilityHeatmap,
  PageIntro,
  SessionFlow,
  SectionCard,
  StatusMessage,
} from '../shared'
import { buildTutorBookingOptions, formatTimeLabel, quarterHourOptions } from '../availability'
import { inputClassName, isValidPurchaseCode, parseApiResponse, primaryButtonClassName, secondaryButtonClassName, weekDays } from '../sharedUtils'
import { useDocumentMeta } from '../useDocumentMeta'

const getLocalUtcOffsetValue = () => {
  const offsetHours = -new Date().getTimezoneOffset() / 60
  const normalized = Number(offsetHours.toFixed(2))
  if (!Number.isFinite(normalized)) {
    return ''
  }
  return String(normalized)
}

export function PurchaseSessionPage() {
  useDocumentMeta('Purchase a Session', 'Purchase an affordable English tutoring session. Secure checkout via Stripe, instant session code delivery.')
  const location = useLocation()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [copyFeedback, setCopyFeedback] = useState('')

  const params = new URLSearchParams(location.search)
  const status = params.get('status')
  const sessionId = params.get('session_id')
  const preferredTutorId = params.get('tutor_id')
  const preferredDay = params.get('day')
  const preferredTime = params.get('time')

  const buildRedeemSearch = () => {
    const redeemParams = new URLSearchParams()
    if (sessionId) {
      redeemParams.set('purchase_code', sessionId)
    }
    if (preferredTutorId) {
      redeemParams.set('tutor_id', preferredTutorId)
    }
    if (preferredDay) {
      redeemParams.set('day', preferredDay)
    }
    if (preferredTime) {
      redeemParams.set('time', preferredTime)
    }
    const query = redeemParams.toString()
    return query ? `/redeem-session?${query}` : '/redeem-session'
  }

  const handleCheckout = async () => {
    setError('')
    setIsLoading(true)

    try {
      const checkoutContext = {}
      if (preferredTutorId) {
        checkoutContext.tutor_id = preferredTutorId
      }
      if (preferredDay) {
        checkoutContext.day = preferredDay
      }
      if (preferredTime) {
        checkoutContext.time = preferredTime
      }

      const response = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(checkoutContext),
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
        actions={[
          <Link key="tutors" className={secondaryButtonClassName} to="/tutors">
            Browse Tutors
          </Link>,
        ]}
      />

      <SectionCard title="Order Status">
        <div className="space-y-4">
          <SessionFlow currentStep={1} />
          {status === 'success' ? (
            <div className="space-y-3">
              <StatusMessage tone="success">
                Payment completed successfully. Your purchase code is ready{sessionId ? ` (${sessionId})` : ''}.
              </StatusMessage>
              {sessionId ? (
                <div className="flex flex-wrap items-center gap-3">
                  <button type="button" className={primaryButtonClassName} onClick={handleCopyPurchaseCode}>
                    Copy Purchase Code
                  </button>
                  <Link className={secondaryButtonClassName} to={buildRedeemSearch()}>
                    Redeem This Session
                  </Link>
                  {copyFeedback ? <p aria-live="polite" className="text-sm text-slate-600">{copyFeedback}</p> : null}
                </div>
              ) : null}
            </div>
          ) : null}
          {status === 'cancel' ? (
            <StatusMessage tone="warning">
              Checkout was canceled. You can start again anytime.
            </StatusMessage>
          ) : null}
          <p className="text-sm text-slate-600">Get started with affordable English practice.</p>
          <StatusMessage tone="warning">
            Important: The purchase email is used for support and for receiving your session code.
          </StatusMessage>
        </div>
      </SectionCard>

      <SectionCard title="1 Hour Tutoring Session">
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

export function RedeemSessionPage() {
  useDocumentMeta('Redeem Your Session', 'Redeem your English tutoring session code and get matched with a qualified tutor.')
  const location = useLocation()
  const viewerTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  const slotDayFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: viewerTimeZone,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
  const slotCountFormatter = new Intl.NumberFormat('en-US')
  const params = new URLSearchParams(location.search)
  const purchaseCodeFromQuery = String(params.get('purchase_code') || params.get('id') || '').trim()
  const preferredTutorId = String(params.get('tutor_id') || '').trim()
  const preferredDay = String(params.get('day') || '').trim()
  const preferredTime = String(params.get('time') || '').trim()
  const [form, setForm] = useState({
    id: purchaseCodeFromQuery,
    email: '',
    notes: '',
  })
  const [tutors, setTutors] = useState([])
  const [isLoadingTutors, setIsLoadingTutors] = useState(true)
  const [tutorError, setTutorError] = useState('')
  const [selectedTutorId, setSelectedTutorId] = useState(preferredTutorId)
  const [selectedSessionStart, setSelectedSessionStart] = useState('')
  const [activeSlotDayKey, setActiveSlotDayKey] = useState('')
  const [showAllSlotsForDay, setShowAllSlotsForDay] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(null)
  const [purchaseCodeTouched, setPurchaseCodeTouched] = useState(false)

  let status = params.get('status')
  if (!status && location.pathname === '/success-redeem') {
    status = 'success'
  }
  if (!status && location.pathname === '/invalid-redeem') {
    status = 'invalid'
  }
  const reason = params.get('reason')
  const legacyTutorEmail = params.get('tutor_email')

  useEffect(() => {
    let isActive = true

    fetch('/api/tutors')
      .then(parseApiResponse)
      .then((payload) => {
        if (!isActive) {
          return
        }
        setTutors(payload.data?.tutors || [])
        setTutorError('')
      })
      .catch(() => {
        if (!isActive) {
          return
        }
        setTutorError('Unable to load tutors right now.')
      })
      .finally(() => {
        if (isActive) {
          setIsLoadingTutors(false)
        }
      })

    return () => {
      isActive = false
    }
  }, [])

  useEffect(() => {
    if (tutors.length === 0) {
      return
    }

    setSelectedTutorId((previous) => {
      if (previous && tutors.some((tutor) => String(tutor.id) === String(previous))) {
        return previous
      }

      if (preferredTutorId && tutors.some((tutor) => String(tutor.id) === preferredTutorId)) {
        return preferredTutorId
      }

      return ''
    })
  }, [preferredTutorId, tutors])

  useEffect(() => {
    if (!selectedTutorId) {
      setSelectedSessionStart('')
      return
    }

    const tutor = tutors.find((item) => String(item.id) === String(selectedTutorId))
    if (!tutor) {
      setSelectedSessionStart('')
      return
    }

    const options = buildTutorBookingOptions(tutor, { viewerTimeZone })
    setSelectedSessionStart((previous) => {
      if (previous && options.some((option) => option.value === previous)) {
        return previous
      }

      const preferredOption = options.find((option) => {
        const matchesDay = !preferredDay || option.day === preferredDay
        const matchesTime = !preferredTime || option.start === preferredTime
        return matchesDay && matchesTime
      })

      return preferredOption?.value || options[0]?.value || ''
    })
  }, [preferredDay, preferredTime, selectedTutorId, tutors, viewerTimeZone])

  const selectedTutor = tutors.find((tutor) => String(tutor.id) === String(selectedTutorId)) || null
  const selectedTutorOptions = selectedTutor ? buildTutorBookingOptions(selectedTutor, { viewerTimeZone }) : []
  const selectedSlot = selectedTutorOptions.find((option) => option.value === selectedSessionStart) || null
  const groupedSelectedTutorOptions = selectedTutorOptions.reduce((groups, option) => {
    const optionDate = new Date(option.value)
    const dayKey = optionDate.toLocaleDateString('en-CA', { timeZone: viewerTimeZone })
    const existingGroup = groups.find((group) => group.key === dayKey)

    if (existingGroup) {
      existingGroup.options.push(option)
      return groups
    }

    groups.push({
      key: dayKey,
      label: slotDayFormatter.format(optionDate),
      fullLabel: optionDate.toLocaleDateString('en-US', {
        timeZone: viewerTimeZone,
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      }),
      options: [option],
    })
    return groups
  }, [])
  const activeSlotGroup = groupedSelectedTutorOptions.find((group) => group.key === activeSlotDayKey) || groupedSelectedTutorOptions[0] || null
  const defaultVisibleSlotCount = 6
  const visibleSlotOptions = activeSlotGroup
    ? (showAllSlotsForDay ? activeSlotGroup.options : activeSlotGroup.options.slice(0, defaultVisibleSlotCount))
    : []
  const tutorCards = tutors
    .map((tutor) => {
      const bookingOptions = buildTutorBookingOptions(tutor, { viewerTimeZone, maxOptions: 6 })
      const matchesPreferredSlot = bookingOptions.some((option) => {
        const matchesDay = !preferredDay || option.day === preferredDay
        const matchesTime = !preferredTime || option.start === preferredTime
        return matchesDay && matchesTime
      })

      return {
        ...tutor,
        bookingOptions,
        matchesPreferredSlot,
      }
    })
    .sort((left, right) => {
      const leftIsSelected = String(left.id) === String(selectedTutorId) ? 1 : 0
      const rightIsSelected = String(right.id) === String(selectedTutorId) ? 1 : 0
      if (leftIsSelected !== rightIsSelected) {
        return rightIsSelected - leftIsSelected
      }

      const preferredDifference = Number(right.matchesPreferredSlot) - Number(left.matchesPreferredSlot)
      if (preferredDifference !== 0) {
        return preferredDifference
      }

      return String(left.name || '').localeCompare(String(right.name || ''))
    })

  useEffect(() => {
    if (groupedSelectedTutorOptions.length === 0) {
      setActiveSlotDayKey('')
      setShowAllSlotsForDay(false)
      return
    }

    const selectedSlotGroup = groupedSelectedTutorOptions.find((group) => (
      selectedSessionStart && group.options.some((option) => option.value === selectedSessionStart)
    ))
    const nextActiveGroup = selectedSlotGroup || groupedSelectedTutorOptions[0]

    setActiveSlotDayKey((previous) => {
      if (previous && groupedSelectedTutorOptions.some((group) => group.key === previous)) {
        return previous
      }
      return nextActiveGroup.key
    })
  }, [groupedSelectedTutorOptions, selectedSessionStart])

  useEffect(() => {
    setShowAllSlotsForDay(false)
  }, [activeSlotDayKey, selectedTutorId])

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

    if (!selectedTutor) {
      setError('Choose a tutor before booking.')
      return
    }

    if (!selectedSlot) {
      setError('Choose an available slot before booking.')
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch('/api/redeem-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: normalizedCode,
          email: String(form.email || '').trim(),
          tutor_id: String(selectedTutor.id),
          session_start: selectedSlot.value,
          notes: String(form.notes || '').trim(),
        }),
      })

      const payload = await parseApiResponse(response)
      const data = {
        ...(payload.data || {}),
        message: payload.message,
        tutor_name: selectedTutor.name,
        selected_slot: selectedSlot,
      }

      setSuccess(data)
      setForm({ id: '', email: '', notes: '' })
      setPurchaseCodeTouched(false)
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
        description="Enter your purchase code, choose a tutor, pick a real upcoming slot, and confirm your booking in one place."
        actions={[
          <Link key="tutors" className={secondaryButtonClassName} to="/tutors">
            Browse Tutors
          </Link>,
        ]}
      />

      <SectionCard title="Choose tutor + choose slot + confirm">
        <div className="space-y-4">
          <SessionFlow currentStep={2} />
          {status === 'success' && legacyTutorEmail ? (
            <StatusMessage tone="success">
              Successfully redeemed. Please contact tutor: <span className="font-semibold">{legacyTutorEmail}</span>
            </StatusMessage>
          ) : null}
          {status === 'invalid' && reason ? (
            <StatusMessage tone="error">{reason}</StatusMessage>
          ) : null}

          {(purchaseCodeFromQuery || preferredTutorId || preferredDay || preferredTime) ? (
            <StatusMessage tone="info">
              {purchaseCodeFromQuery ? 'Your purchase code was prefilled. ' : ''}
              {preferredTutorId ? 'Your tutor choice was carried over. ' : ''}
              {preferredDay || preferredTime ? `Preferred slot: ${preferredDay || 'Any day'}${preferredTime ? ` at ${formatTimeLabel(preferredTime)}` : ''}.` : null}
            </StatusMessage>
          ) : null}

          <form className="space-y-6" onSubmit={handleSubmit}>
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
                  setSuccess(null)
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
              <label htmlFor="redeem-email" className="mb-1 block text-sm font-medium text-slate-700">
                Checkout Email
              </label>
              <input
                id="redeem-email"
                name="email"
                type="email"
                required
                value={form.email}
                onChange={(event) => {
                  const value = event.target.value.trim()
                  setSuccess(null)
                  setForm((previous) => ({ ...previous, email: value }))
                }}
                placeholder="Enter the email used at checkout"
                className={inputClassName}
              />
              <p className="mt-1 text-xs text-slate-500">We verify the purchase code against this email before booking.</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">1. Choose your tutor</p>
                  <p className="text-sm text-slate-600">Pick the tutor you want, then we’ll show their next one-hour booking starts.</p>
                </div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  {isLoadingTutors ? 'Loading tutors…' : `${tutorCards.length} tutors`}
                </p>
              </div>

              {tutorError ? <StatusMessage tone="error" className="mt-4">{tutorError}</StatusMessage> : null}

              {!isLoadingTutors && !tutorError && tutorCards.length === 0 ? (
                <StatusMessage tone="warning" className="mt-4">
                  No tutors are available right now. Please check back soon.
                </StatusMessage>
              ) : null}

              {!isLoadingTutors && !tutorError && tutorCards.length > 0 ? (
                <div className="mt-4 grid gap-3 lg:grid-cols-2">
                  {tutorCards.map((tutor) => {
                    const isSelected = String(tutor.id) === String(selectedTutorId)
                    const hasUpcomingSlots = tutor.bookingOptions.length > 0

                    return (
                      <div
                        key={tutor.id}
                        className={`rounded-2xl border p-4 shadow-sm transition ${
                          isSelected ? 'border-indigo-300 bg-indigo-50/70' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="text-base font-semibold text-slate-900">{tutor.name}</h3>
                            <p className="mt-0.5 text-sm text-slate-500">Timezone: {tutor.timezone}</p>
                          </div>
                          <button
                            type="button"
                            className={isSelected ? primaryButtonClassName : secondaryButtonClassName}
                            disabled={!hasUpcomingSlots}
                            onClick={() => {
                              setSelectedTutorId(String(tutor.id))
                              setSuccess(null)
                            }}
                          >
                            {hasUpcomingSlots ? (isSelected ? 'Selected' : 'Choose Tutor') : 'No Slots Yet'}
                          </button>
                        </div>

                        {tutor.about ? <p className="mt-3 text-sm leading-relaxed text-slate-700">{tutor.about}</p> : null}

                        <div className="mt-3">
                          <AvailabilityHeatmap
                            availabilitySlots={Array.isArray(tutor.availability_slots) ? tutor.availability_slots : []}
                            availabilityText={tutor.schedule}
                            title="Weekly availability"
                          />
                        </div>

                        <div className="mt-3 rounded-xl border border-slate-200 bg-white px-3 py-3">
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Next upcoming starts</p>
                          {hasUpcomingSlots ? (
                            <div className="mt-2 space-y-1.5">
                              {tutor.bookingOptions.slice(0, 3).map((option) => (
                                <p key={option.value} className="text-sm text-slate-700">
                                  {option.localLabel}
                                </p>
                              ))}
                            </div>
                          ) : (
                            <p className="mt-2 text-sm text-slate-500">No upcoming one-hour starts were generated from this weekly schedule yet.</p>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : null}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">2. Choose an available slot</p>
                  <p className="text-sm text-slate-600">
                    Upcoming slots are generated from the tutor’s weekly availability. Times are shown in {viewerTimeZone}.
                  </p>
                </div>
                {selectedTutor ? (
                  <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
                    {selectedTutor.name}
                  </span>
                ) : null}
              </div>

              {!selectedTutor ? (
                <p className="mt-4 text-sm text-slate-500">Choose a tutor first to see their upcoming slots.</p>
              ) : null}

              {selectedTutor && selectedTutorOptions.length === 0 ? (
                <StatusMessage tone="warning" className="mt-4">
                  No bookable one-hour slots were generated for {selectedTutor.name} in the next three weeks.
                </StatusMessage>
              ) : null}

              {selectedTutor && selectedTutorOptions.length > 0 ? (
                <div className="mt-4 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {groupedSelectedTutorOptions.map((group) => {
                      const isActive = group.key === activeSlotDayKey

                      return (
                        <button
                          key={group.key}
                          type="button"
                          className={`rounded-full border px-3 py-2 text-sm font-semibold transition ${
                            isActive
                              ? 'border-indigo-300 bg-indigo-50 text-indigo-900'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                          }`}
                          onClick={() => {
                            setActiveSlotDayKey(group.key)
                            setSuccess(null)
                          }}
                        >
                          {group.label}
                          <span className="ml-2 rounded-full bg-white/80 px-2 py-0.5 text-xs font-medium text-slate-500">
                            {slotCountFormatter.format(group.options.length)}
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  {activeSlotGroup ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{activeSlotGroup.fullLabel}</p>
                          <p className="text-sm text-slate-500">
                            {slotCountFormatter.format(activeSlotGroup.options.length)} available start{activeSlotGroup.options.length === 1 ? '' : 's'}
                          </p>
                        </div>
                        {activeSlotGroup.options.length > defaultVisibleSlotCount ? (
                          <button
                            type="button"
                            className={secondaryButtonClassName}
                            onClick={() => setShowAllSlotsForDay((previous) => !previous)}
                          >
                            {showAllSlotsForDay
                              ? 'Show fewer times'
                              : `Show all ${slotCountFormatter.format(activeSlotGroup.options.length)} times`}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ) : null}

                  <div className="grid gap-2 lg:grid-cols-2">
                    {visibleSlotOptions.map((option) => {
                      const isSelected = option.value === selectedSessionStart
                      const localDate = new Date(option.value)
                      const localDateLabel = localDate.toLocaleDateString('en-US', {
                        timeZone: viewerTimeZone,
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })
                      const sessionRangeLabel = `${formatTimeLabel(option.start)}-${formatTimeLabel(option.end)}`
                      const showsDifferentTutorTime = option.tutorLabel !== option.localLabel

                      return (
                        <button
                          key={option.value}
                        type="button"
                        className={`rounded-2xl border px-4 py-3 text-left transition ${
                          isSelected
                            ? 'border-indigo-300 bg-indigo-50 text-indigo-900 shadow-sm'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                          onClick={() => {
                            setSelectedSessionStart(option.value)
                            setSuccess(null)
                          }}
                      >
                        <p className="text-sm font-semibold text-slate-900">{sessionRangeLabel}</p>
                        <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-500">
                          {localDateLabel}
                        </p>
                        {showsDifferentTutorTime ? (
                          <p className="mt-2 text-xs text-slate-500">
                            Tutor time: {option.tutorLabel}
                          </p>
                        ) : (
                          <p className="mt-2 text-xs text-slate-500">1 hour session</p>
                        ) }
                      </button>
                    )
                  })}
                  </div>
                </div>
              ) : null}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-sm font-semibold text-slate-900">3. Confirm your booking</p>
              {selectedTutor && selectedSlot ? (
                <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-emerald-950">
                  <p><span className="font-semibold">Tutor:</span> {selectedTutor.name}</p>
                  <p className="mt-1"><span className="font-semibold">Your time:</span> {selectedSlot.localLabel}</p>
                  <p className="mt-1"><span className="font-semibold">Tutor time:</span> {selectedSlot.tutorLabel}</p>
                  <p className="mt-1"><span className="font-semibold">Session length:</span> 1 hour</p>
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-500">Choose a tutor and slot to unlock the confirmation summary.</p>
              )}

              <div className="mt-4">
                <label htmlFor="notes" className="mb-1 block text-sm font-medium text-slate-700">
                  Notes (Optional)
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  rows="4"
                  value={form.notes}
                  onChange={(event) => {
                    const value = event.target.value
                    setSuccess(null)
                    setForm((previous) => ({ ...previous, notes: value }))
                  }}
                  placeholder="Topics, goals, or anything helpful for the tutor to know"
                  className={inputClassName}
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={isSubmitting || !selectedTutor || !selectedSlot}
                  className={primaryButtonClassName}
                >
                  {isSubmitting ? 'Booking…' : 'Confirm Booking'}
                </button>
                <p className="text-sm text-slate-500">We’ll email the confirmation to the same address used at checkout.</p>
              </div>
            </div>
          </form>

          {error ? <StatusMessage tone="error">{error}</StatusMessage> : null}

          {success ? (
            <StatusMessage tone="success">
              Session redeemed successfully with <span className="font-semibold">{success.tutor_name}</span>{success.selected_slot ? ` for ${success.selected_slot.localLabel}` : ''}. Please contact your tutor at <span className="font-semibold">{success.tutor_email}</span>.
            </StatusMessage>
          ) : null}
        </div>
      </SectionCard>
    </div>
  )
}

export function CompleteSessionPage() {
  useDocumentMeta('Complete Your Session', 'Mark your English tutoring session as complete, leave feedback, and track your progress.')
  const location = useLocation()
  const [purchaseCode, setPurchaseCode] = useState('')
  const [checkoutEmail, setCheckoutEmail] = useState('')
  const [rating, setRating] = useState('5')
  const [note, setNote] = useState('')
  const [sharePublicly, setSharePublicly] = useState(false)
  const [displayName, setDisplayName] = useState('')
  const [publicQuote, setPublicQuote] = useState('')
  const [referralName, setReferralName] = useState('')
  const [referralEmail, setReferralEmail] = useState('')
  const [referralNote, setReferralNote] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [successData, setSuccessData] = useState(null)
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
    setSuccessData(null)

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
          email: checkoutEmail.trim(),
          rating,
          note: note.trim(),
          share_publicly: sharePublicly,
          display_name: displayName.trim(),
          public_quote: publicQuote.trim(),
          referral_name: referralName.trim(),
          referral_email: referralEmail.trim(),
          referral_note: referralNote.trim(),
        }),
      })

      const payload = await parseApiResponse(response)

      setSuccessData(payload.data || null)
      setSuccessMessage(payload.message || 'Session marked complete. Thanks for using the platform!')
      setPurchaseCode('')
      setCheckoutEmail('')
      setRating('5')
      setNote('')
      setSharePublicly(false)
      setDisplayName('')
      setPublicQuote('')
      setReferralName('')
      setReferralEmail('')
      setReferralNote('')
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
        description="After your session ends, submit your purchase code to close the loop."
      />

      <SectionCard title="Completion Form">
        <div className="space-y-4">
          <SessionFlow currentStep={3} />
          {status === 'success' ? (
            <StatusMessage tone="success">
              Session marked complete. Thanks for using the platform!
            </StatusMessage>
          ) : null}
          {status === 'invalid' && reason ? (
            <StatusMessage tone="error">{reason}</StatusMessage>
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
              <label htmlFor="complete-email" className="mb-1 block text-sm font-medium text-slate-700">
                Checkout Email
              </label>
              <input
                id="complete-email"
                type="email"
                required
                value={checkoutEmail}
                onChange={(event) => setCheckoutEmail(event.target.value.trim())}
                placeholder="Enter the email used at checkout"
                className={inputClassName}
              />
              <p className="mt-1 text-xs text-slate-500">We verify your purchase code against this email before marking the session complete.</p>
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

            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex items-start gap-3">
                <input
                  id="share-publicly"
                  type="checkbox"
                  checked={sharePublicly}
                  onChange={(event) => setSharePublicly(event.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-300"
                />
                <div>
                  <label htmlFor="share-publicly" className="text-sm font-semibold text-slate-900">
                    Publish a short testimonial on the homepage
                  </label>
                  <p className="mt-1 text-sm text-slate-600">Only share this if you are happy for a short quote to appear publicly.</p>
                </div>
              </div>

              {sharePublicly ? (
                <div className="mt-4 grid gap-4">
                  <div>
                    <label htmlFor="display-name" className="mb-1 block text-sm font-medium text-slate-700">Display name</label>
                    <input
                      id="display-name"
                      value={displayName}
                      onChange={(event) => setDisplayName(event.target.value)}
                      className={inputClassName}
                      placeholder="How should we show your name publicly?"
                    />
                  </div>
                  <div>
                    <label htmlFor="public-quote" className="mb-1 block text-sm font-medium text-slate-700">Short public quote</label>
                    <textarea
                      id="public-quote"
                      rows="3"
                      value={publicQuote}
                      onChange={(event) => setPublicQuote(event.target.value)}
                      className={inputClassName}
                      placeholder="What changed or felt useful about the session?"
                    />
                  </div>
                </div>
              ) : null}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <p className="text-sm font-semibold text-slate-900">Refer a friend (optional)</p>
              <p className="mt-1 text-sm text-slate-600">If you know someone who could use this service, leave their details and a short context note.</p>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="referral-name" className="mb-1 block text-sm font-medium text-slate-700">Friend's name</label>
                  <input
                    id="referral-name"
                    value={referralName}
                    onChange={(event) => setReferralName(event.target.value)}
                    className={inputClassName}
                    placeholder="Name"
                  />
                </div>
                <div>
                  <label htmlFor="referral-email" className="mb-1 block text-sm font-medium text-slate-700">Friend's email</label>
                  <input
                    id="referral-email"
                    type="email"
                    value={referralEmail}
                    onChange={(event) => setReferralEmail(event.target.value)}
                    className={inputClassName}
                    placeholder="friend@example.com"
                  />
                </div>
              </div>
              <div className="mt-4">
                <label htmlFor="referral-note" className="mb-1 block text-sm font-medium text-slate-700">Context note</label>
                <textarea
                  id="referral-note"
                  rows="3"
                  value={referralNote}
                  onChange={(event) => setReferralNote(event.target.value)}
                  className={inputClassName}
                  placeholder="What kind of support do they need?"
                />
              </div>
            </div>

            <button type="submit" disabled={isSubmitting} className={primaryButtonClassName}>
              {isSubmitting ? 'Submitting…' : 'Mark session complete'}
            </button>
          </form>

          {error ? <StatusMessage tone="error">{error}</StatusMessage> : null}
          {successMessage ? (
            <div className="space-y-3">
              <StatusMessage tone="success">{successMessage}</StatusMessage>
              {successData?.testimonial_published ? (
                <StatusMessage tone="info">Your testimonial has been queued for the homepage testimonial section.</StatusMessage>
              ) : null}
              {successData?.referral_captured ? (
                <StatusMessage tone="info">Your referral details were saved.</StatusMessage>
              ) : null}
              <div className="flex flex-wrap gap-3">
                <Link className={primaryButtonClassName} to="/purchase-session">Book Another Session</Link>
                <Link className={secondaryButtonClassName} to="/free-consultation">Recommend the Free Diagnostic</Link>
                <Link className={secondaryButtonClassName} to="/session-history">View Session History</Link>
              </div>
            </div>
          ) : null}
        </div>
      </SectionCard>
    </div>
  )
}

export function NewTutorPage() {
  useDocumentMeta('Join as a Tutor', 'Apply to become an English tutor. Anyone can sign up, especially IB students looking for CAS hours! Share your knowledge, gain teaching experience, and support learners worldwide.')
  const location = useLocation()
  const localUtcOffset = getLocalUtcOffsetValue()
  const [form, setForm] = useState({
    name: '',
    timezone: localUtcOffset,
    email: '',
    about: '',
    content: '',
    availability_slots: [{ day: 'Monday', start: '09:00', end: '10:00' }],
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(null)
  const quarterHourValueSet = new Set(quarterHourOptions.map((option) => option.value))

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
        timezone: localUtcOffset,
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
        description="Anyone can sign up as a tutor, especially IB students looking for CAS hours! Share your knowledge, gain real teaching experience, and support learners worldwide."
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
              <p className="mt-1 text-xs text-slate-500">Auto-filled from your local timezone. Use numbers only, e.g. 9 for JST or -5 for EST.</p>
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
              <AvailabilityHeatmap availabilitySlots={form.availability_slots} title="Your weekly availability preview" />
            </div>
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

export function SessionStatusPage() {
  useDocumentMeta('Session Status', 'Check the current status of your English tutoring session using your purchase code.')
  const [purchaseCode, setPurchaseCode] = useState('')
  const [checkoutEmail, setCheckoutEmail] = useState('')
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
      const response = await fetch('/api/session-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: normalizedCode,
          email: checkoutEmail.trim(),
        }),
      })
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
        description="Track your session from purchased to redeemed, scheduled, and completed after verifying your checkout email."
      />

      <SectionCard title="Check status">
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="status-email" className="mb-1 block text-sm font-medium text-slate-700">
              Checkout Email
            </label>
            <input
              id="status-email"
              type="email"
              required
              value={checkoutEmail}
              onChange={(event) => setCheckoutEmail(event.target.value.trim())}
              placeholder="Enter the email used at checkout"
              className={inputClassName}
            />
            <p className="mt-1 text-xs text-slate-500">We only show session status when the code matches this email.</p>
          </div>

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

export function SessionHistoryPage() {
  useDocumentMeta('Session History', 'View your complete English tutoring session history and track your learning progress over time.')
  const [studentCode, setStudentCode] = useState('')
  const [studentEmail, setStudentEmail] = useState('')
  const [tutorId, setTutorId] = useState('')
  const [tutorEmail, setTutorEmail] = useState('')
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
      const response = await fetch('/api/session-history/student', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          purchase_code: code,
          email: String(studentEmail || '').trim(),
        }),
      })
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
      const response = await fetch('/api/session-history/tutor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tutor_id: normalizedTutorId,
          email: String(tutorEmail || '').trim(),
        }),
      })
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
        description="Students can search by purchase code plus checkout email, and tutors can search by tutor ID plus tutor email."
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
            <div>
              <label htmlFor="student-email" className="mb-1 block text-sm font-medium text-slate-700">Checkout Email</label>
              <input
                id="student-email"
                type="email"
                required
                value={studentEmail}
                onChange={(event) => setStudentEmail(event.target.value.trim())}
                className={inputClassName}
                placeholder="Enter the email used at checkout"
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
            <div>
              <label htmlFor="tutor-history-email" className="mb-1 block text-sm font-medium text-slate-700">Tutor Email</label>
              <input
                id="tutor-history-email"
                type="email"
                required
                value={tutorEmail}
                onChange={(event) => setTutorEmail(event.target.value.trim())}
                className={inputClassName}
                placeholder="Enter tutor email"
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
