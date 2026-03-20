export const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const quarterHourIncrementMinutes = 15
const defaultSessionLengthMinutes = 60
const jsWeekDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const shortWeekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const datePartFormatterCache = new Map()
const dateTimeFormatterCache = new Map()

const getDatePartFormatter = (timeZone) => {
  const cacheKey = String(timeZone || 'UTC')
  if (!datePartFormatterCache.has(cacheKey)) {
    datePartFormatterCache.set(
      cacheKey,
      new Intl.DateTimeFormat('en-US', {
        timeZone: cacheKey,
        weekday: 'long',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        hourCycle: 'h23',
      }),
    )
  }
  return datePartFormatterCache.get(cacheKey)
}

const getDateTimeFormatter = (timeZone) => {
  const cacheKey = String(timeZone || 'UTC')
  if (!dateTimeFormatterCache.has(cacheKey)) {
    dateTimeFormatterCache.set(
      cacheKey,
      new Intl.DateTimeFormat('en-US', {
        timeZone: cacheKey,
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }),
    )
  }
  return dateTimeFormatterCache.get(cacheKey)
}

const parseFixedOffsetMinutes = (value) => {
  const normalized = String(value || '').trim()
  if (!normalized || normalized.toUpperCase() === 'UTC') {
    return 0
  }

  const decimalMatch = normalized.match(/^UTC\s*([+-])\s*(\d{1,2})(?:\.(\d+))?$/i)
  if (decimalMatch) {
    const [, sign, hourRaw, decimalRaw = ''] = decimalMatch
    const hours = Number(hourRaw)
    const decimalValue = Number(`0.${decimalRaw}`)
    if (Number.isFinite(hours) && Number.isFinite(decimalValue)) {
      const minutes = Math.round((hours + decimalValue) * 60)
      return sign === '-' ? -minutes : minutes
    }
  }

  const clockMatch = normalized.match(/^UTC\s*([+-])\s*(\d{1,2})(?::?(\d{2}))?$/i)
  if (!clockMatch) {
    return null
  }

  const [, sign, hourRaw, minuteRaw = '0'] = clockMatch
  const hours = Number(hourRaw)
  const minutes = Number(minuteRaw)

  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
    return null
  }

  const totalMinutes = (hours * 60) + minutes
  return sign === '-' ? -totalMinutes : totalMinutes
}

const resolveTimeZoneConfig = (value) => {
  const normalized = String(value || '').trim() || 'UTC'
  const fixedOffsetMinutes = parseFixedOffsetMinutes(normalized)

  if (fixedOffsetMinutes != null && normalized.toUpperCase().startsWith('UTC')) {
    return { type: 'fixed', label: normalized.toUpperCase(), offsetMinutes: fixedOffsetMinutes }
  }

  try {
    new Intl.DateTimeFormat('en-US', { timeZone: normalized }).format(new Date())
    return { type: 'iana', label: normalized, timeZone: normalized }
  } catch {
    return { type: 'fixed', label: 'UTC', offsetMinutes: 0 }
  }
}

const padTimePart = (value) => String(value).padStart(2, '0')

const formatOffsetDateTime = (date, offsetMinutes, label) => {
  const shifted = new Date(date.getTime() + (offsetMinutes * 60 * 1000))
  const weekday = shortWeekDays[shifted.getUTCDay()]
  const month = shortMonths[shifted.getUTCMonth()]
  const day = shifted.getUTCDate()
  const hour = shifted.getUTCHours()
  const minute = shifted.getUTCMinutes()
  const period = hour >= 12 ? 'PM' : 'AM'
  const hour12 = hour % 12 || 12
  return `${weekday}, ${month} ${day}, ${hour12}:${padTimePart(minute)} ${period} (${label})`
}

const getDatePartsInTimeZone = (date, timeZoneConfig) => {
  if (timeZoneConfig.type === 'fixed') {
    const shifted = new Date(date.getTime() + (timeZoneConfig.offsetMinutes * 60 * 1000))
    return {
      weekday: jsWeekDays[shifted.getUTCDay()],
      year: shifted.getUTCFullYear(),
      month: shifted.getUTCMonth() + 1,
      day: shifted.getUTCDate(),
      hour: shifted.getUTCHours(),
      minute: shifted.getUTCMinutes(),
    }
  }

  const partMap = {}
  for (const part of getDatePartFormatter(timeZoneConfig.timeZone).formatToParts(date)) {
    if (part.type !== 'literal') {
      partMap[part.type] = part.value
    }
  }

  return {
    weekday: partMap.weekday,
    year: Number(partMap.year),
    month: Number(partMap.month),
    day: Number(partMap.day),
    hour: Number(partMap.hour),
    minute: Number(partMap.minute),
  }
}

const getTimeZoneOffsetMinutes = (timeZone, date) => {
  const parts = getDatePartsInTimeZone(date, { type: 'iana', timeZone })
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute)
  return (asUtc - date.getTime()) / 60000
}

const zonedLocalDateTimeToUtc = (dateParts, timeZone) => {
  const timeZoneConfig = resolveTimeZoneConfig(timeZone)

  if (timeZoneConfig.type === 'fixed') {
    return new Date(
      Date.UTC(
        dateParts.year,
        dateParts.month - 1,
        dateParts.day,
        dateParts.hour,
        dateParts.minute,
      ) - (timeZoneConfig.offsetMinutes * 60 * 1000),
    )
  }

  const utcGuess = Date.UTC(
    dateParts.year,
    dateParts.month - 1,
    dateParts.day,
    dateParts.hour,
    dateParts.minute,
  )
  let offsetMinutes = getTimeZoneOffsetMinutes(timeZoneConfig.timeZone, new Date(utcGuess))
  let utcTime = utcGuess - (offsetMinutes * 60 * 1000)
  const adjustedOffsetMinutes = getTimeZoneOffsetMinutes(timeZoneConfig.timeZone, new Date(utcTime))

  if (adjustedOffsetMinutes !== offsetMinutes) {
    offsetMinutes = adjustedOffsetMinutes
    utcTime = utcGuess - (offsetMinutes * 60 * 1000)
  }

  const candidateDate = new Date(utcTime)
  const resolvedParts = getDatePartsInTimeZone(candidateDate, timeZoneConfig)

  if (
    resolvedParts.year !== dateParts.year ||
    resolvedParts.month !== dateParts.month ||
    resolvedParts.day !== dateParts.day ||
    resolvedParts.hour !== dateParts.hour ||
    resolvedParts.minute !== dateParts.minute
  ) {
    return null
  }

  return candidateDate
}

const formatDateTimeForZone = (date, timeZone) => {
  const timeZoneConfig = resolveTimeZoneConfig(timeZone)
  if (timeZoneConfig.type === 'fixed') {
    return formatOffsetDateTime(date, timeZoneConfig.offsetMinutes, timeZoneConfig.label)
  }
  return getDateTimeFormatter(timeZoneConfig.timeZone).format(date)
}

const addDays = (date, dayCount) => new Date(date.getTime() + (dayCount * 24 * 60 * 60 * 1000))

const minutesToTimeValue = (minutes) => {
  const normalized = Number(minutes)
  if (!Number.isFinite(normalized) || normalized < 0) {
    return ''
  }
  const hour = Math.floor(normalized / 60)
  const minute = normalized % 60
  return `${padTimePart(hour)}:${padTimePart(minute)}`
}

export const formatTimeLabel = (timeValue) => {
  const [hourRaw, minuteRaw] = String(timeValue || '').split(':')
  const hour = Number(hourRaw)
  const minute = Number(minuteRaw)

  if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return String(timeValue || '')
  }

  const period = hour >= 12 ? 'PM' : 'AM'
  const hour12 = hour % 12 || 12
  return `${padTimePart(hour12)}:${padTimePart(minute)} ${period}`
}

export const quarterHourOptions = Array.from({ length: 96 }, (_, index) => {
  const hour = padTimePart(Math.floor(index / 4))
  const minute = padTimePart((index % 4) * 15)
  const value = `${hour}:${minute}`
  return { value, label: formatTimeLabel(value) }
})

export const timeValueToMinutes = (timeValue) => {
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

export const parseAvailabilityTextToSlots = (value) => {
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

export const getTutorAvailabilitySlots = (tutor) => {
  if (Array.isArray(tutor?.availability_slots) && tutor.availability_slots.length > 0) {
    return tutor.availability_slots
  }
  return parseAvailabilityTextToSlots(tutor?.schedule)
}

export const tutorMatchesAvailability = (tutor, selectedDay, selectedTime) => {
  if (!selectedDay && !selectedTime) {
    return true
  }

  const targetMinutes = timeValueToMinutes(selectedTime)
  if (selectedTime && targetMinutes == null) {
    return true
  }

  return getTutorAvailabilitySlots(tutor).some((slot) => {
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

export const buildTutorBookingOptions = (
  tutor,
  {
    horizonDays = 21,
    maxOptions = 84,
    maxOptionsPerDay = 8,
    sessionLengthMinutes = defaultSessionLengthMinutes,
    viewerTimeZone,
  } = {},
) => {
  const now = new Date()
  const minimumStartTime = now.getTime() + (5 * 60 * 1000)
  const tutorTimeZone = tutor?.timezone || 'UTC'
  const effectiveViewerTimeZone = viewerTimeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  const options = []
  const seenValues = new Set()
  const slots = getTutorAvailabilitySlots(tutor)
  const tutorTimeZoneConfig = resolveTimeZoneConfig(tutorTimeZone)

  if (!slots.length) {
    return options
  }

  for (let dayOffset = 0; dayOffset < horizonDays && options.length < maxOptions; dayOffset += 1) {
    const candidateDate = addDays(now, dayOffset)
    const tutorDateParts = getDatePartsInTimeZone(candidateDate, tutorTimeZoneConfig)
    let optionsAddedForDay = 0

    for (const slot of slots) {
      if (slot.day !== tutorDateParts.weekday) {
        continue
      }

      const slotStartMinutes = timeValueToMinutes(slot.start)
      const slotEndMinutes = timeValueToMinutes(slot.end)
      if (slotStartMinutes == null || slotEndMinutes == null || slotStartMinutes >= slotEndMinutes) {
        continue
      }

      for (
        let slotMinutes = slotStartMinutes;
        slotMinutes + sessionLengthMinutes <= slotEndMinutes &&
        options.length < maxOptions &&
        optionsAddedForDay < maxOptionsPerDay;
        slotMinutes += quarterHourIncrementMinutes
      ) {
        const startHour = Math.floor(slotMinutes / 60)
        const startMinute = slotMinutes % 60
        const utcDate = zonedLocalDateTimeToUtc(
          {
            year: tutorDateParts.year,
            month: tutorDateParts.month,
            day: tutorDateParts.day,
            hour: startHour,
            minute: startMinute,
          },
          tutorTimeZone,
        )

        if (!utcDate || utcDate.getTime() < minimumStartTime) {
          continue
        }

        const value = utcDate.toISOString()
        if (seenValues.has(value)) {
          continue
        }

        seenValues.add(value)

        const localLabel = formatDateTimeForZone(utcDate, effectiveViewerTimeZone)
        const tutorLabel = formatDateTimeForZone(utcDate, tutorTimeZone)
        const startValue = minutesToTimeValue(slotMinutes)
        const endValue = minutesToTimeValue(slotMinutes + sessionLengthMinutes)

        options.push({
          value,
          day: slot.day,
          start: startValue,
          end: endValue,
          localLabel,
          tutorLabel,
          tutorTimeZone,
          summaryLabel: `${slot.day} ${formatTimeLabel(startValue)}-${formatTimeLabel(endValue)}`,
        })
        optionsAddedForDay += 1
      }
    }
  }

  return options.sort((left, right) => new Date(left.value) - new Date(right.value))
}
