import type { CafeOpeningHour } from '../types/cafe'

const DAY_CODES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const
type DayCode = (typeof DAY_CODES)[number]

const DAY_LABELS: Record<DayCode, string> = {
  Mo: 'Monday',
  Tu: 'Tuesday',
  We: 'Wednesday',
  Th: 'Thursday',
  Fr: 'Friday',
  Sa: 'Saturday',
  Su: 'Sunday',
}

const ORDERED_WEEK: DayCode[] = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

interface TimeRange {
  startMinutes: number
  endMinutes: number
}

interface ParsedSchedule {
  isOpen: boolean | undefined
  statusLabel: string
  schedule: CafeOpeningHour[]
  is24x7: boolean
}

const DAY_ALIAS: Record<string, DayCode> = {
  mo: 'Mo',
  mon: 'Mo',
  monday: 'Mo',
  tu: 'Tu',
  tue: 'Tu',
  tues: 'Tu',
  tuesday: 'Tu',
  we: 'We',
  wed: 'We',
  wednesday: 'We',
  th: 'Th',
  thu: 'Th',
  thur: 'Th',
  thurs: 'Th',
  thursday: 'Th',
  fr: 'Fr',
  fri: 'Fr',
  friday: 'Fr',
  sa: 'Sa',
  sat: 'Sa',
  saturday: 'Sa',
  su: 'Su',
  sun: 'Su',
  sunday: 'Su',
}

function parseTimeToken(raw: string): number | null {
  const match = raw.trim().match(/^(\d{1,2}):(\d{2})$/)
  if (!match) return null
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours < 0 || hours > 24 || minutes < 0 || minutes > 59) return null
  if (hours === 24 && minutes > 0) return null
  return hours * 60 + minutes
}

function expandDaySpec(spec: string): DayCode[] {
  const cleaned = spec.trim()
  if (!cleaned) return [...ORDERED_WEEK]

  const result: DayCode[] = []
  for (const part of cleaned.split(',')) {
    const trimmed = part.trim()
    if (trimmed.includes('-')) {
      const [startRaw, endRaw] = trimmed.split('-').map((s) => DAY_ALIAS[s.trim().toLowerCase()])
      if (!startRaw || !endRaw) return []
      const startIdx = ORDERED_WEEK.indexOf(startRaw)
      const endIdx = ORDERED_WEEK.indexOf(endRaw)
      if (startIdx <= endIdx) {
        result.push(...ORDERED_WEEK.slice(startIdx, endIdx + 1))
      } else {
        result.push(...ORDERED_WEEK.slice(startIdx), ...ORDERED_WEEK.slice(0, endIdx + 1))
      }
    } else {
      const single = DAY_ALIAS[trimmed.toLowerCase()]
      if (!single) return []
      result.push(single)
    }
  }
  return result
}

function formatMinutes(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440
  const hours24 = Math.floor(normalized / 60)
  const mins = normalized % 60
  const suffix = hours24 >= 12 ? 'PM' : 'AM'
  const hours12 = hours24 % 12 || 12
  return `${hours12}:${String(mins).padStart(2, '0')} ${suffix}`
}

function parseTimeRanges(spec: string): TimeRange[] {
  const ranges: TimeRange[] = []
  for (const part of spec.split(',')) {
    const match = part.trim().match(/^(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})$/)
    if (!match) return []
    const start = parseTimeToken(match[1])
    const end = parseTimeToken(match[2])
    if (start === null || end === null) return []
    ranges.push({ startMinutes: start, endMinutes: end })
  }
  return ranges
}

function isMinutesInRanges(nowMinutes: number, ranges: TimeRange[]): boolean {
  for (const range of ranges) {
    if (range.startMinutes === range.endMinutes) continue
    if (range.endMinutes > range.startMinutes) {
      if (nowMinutes >= range.startMinutes && nowMinutes < range.endMinutes) {
        return true
      }
    } else {
      // Overnight window (e.g. 18:00-02:00)
      if (nowMinutes >= range.startMinutes || nowMinutes < range.endMinutes) {
        return true
      }
    }
  }
  return false
}

function formatRangeList(ranges: TimeRange[]): string {
  return ranges
    .map((r) => `${formatMinutes(r.startMinutes)} - ${formatMinutes(r.endMinutes)}`)
    .join(', ')
}

export function parseOpeningHours(
  raw: string | undefined,
  now: Date = new Date(),
): ParsedSchedule {
  if (!raw || !raw.trim()) {
    return { isOpen: undefined, statusLabel: 'Hours unlisted', schedule: [], is24x7: false }
  }

  const trimmed = raw.trim()

  if (/^24\/7$/i.test(trimmed)) {
    return {
      isOpen: true,
      statusLabel: 'Open 24 hours',
      is24x7: true,
      schedule: ORDERED_WEEK.map((code) => ({ day: DAY_LABELS[code], hours: 'Open 24 hours' })),
    }
  }

  const rules = trimmed
    .split(';')
    .map((r) => r.trim())
    .filter(Boolean)

  const dayMap = new Map<DayCode, { closed: boolean; ranges: TimeRange[] }>()
  let parsedAnyRule = false

  for (const rule of rules) {
    const offMatch = rule.match(/^([A-Za-z,\-\s]+?)\s+(?:off|closed)$/i)
    if (offMatch) {
      const days = expandDaySpec(offMatch[1])
      if (days.length > 0) {
        for (const d of days) dayMap.set(d, { closed: true, ranges: [] })
        parsedAnyRule = true
      }
      continue
    }

    // Rule with optional day spec followed by time ranges
    const fullMatch = rule.match(
      /^(?:([A-Za-z,\-\s]+?)\s+)?(\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}(?:\s*,\s*\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2})*)$/,
    )
    if (!fullMatch) continue

    const days = fullMatch[1] ? expandDaySpec(fullMatch[1]) : [...ORDERED_WEEK]
    const ranges = parseTimeRanges(fullMatch[2])
    if (days.length === 0 || ranges.length === 0) continue

    for (const d of days) dayMap.set(d, { closed: false, ranges })
    parsedAnyRule = true
  }

  if (!parsedAnyRule) {
    return {
      isOpen: undefined,
      statusLabel: trimmed,
      schedule: [],
      is24x7: false,
    }
  }

  const schedule: CafeOpeningHour[] = ORDERED_WEEK.filter((code) => dayMap.has(code)).map(
    (code) => {
      const entry = dayMap.get(code)!
      return {
        day: DAY_LABELS[code],
        hours: entry.closed ? 'Closed' : formatRangeList(entry.ranges),
      }
    },
  )

  const todayCode = DAY_CODES[now.getDay()]
  const yesterdayCode = DAY_CODES[(now.getDay() + 6) % 7]
  const nowMinutes = now.getHours() * 60 + now.getMinutes()

  const todayEntry = dayMap.get(todayCode)
  const yesterdayEntry = dayMap.get(yesterdayCode)

  // Check if yesterday's overnight range spills into right now
  if (yesterdayEntry && !yesterdayEntry.closed) {
    const overnightHit = yesterdayEntry.ranges.some(
      (r) => r.endMinutes < r.startMinutes && nowMinutes < r.endMinutes,
    )
    if (overnightHit) {
      return { isOpen: true, statusLabel: 'Open now', schedule, is24x7: false }
    }
  }

  if (!todayEntry) {
    return { isOpen: undefined, statusLabel: 'Hours unlisted today', schedule, is24x7: false }
  }

  if (todayEntry.closed) {
    return { isOpen: false, statusLabel: 'Closed today', schedule, is24x7: false }
  }

  const open = isMinutesInRanges(nowMinutes, todayEntry.ranges)
  return {
    isOpen: open,
    statusLabel: open ? 'Open now' : 'Closed now',
    schedule,
    is24x7: false,
  }
}

export function computeIsOpenNow(
  openingHours: string | CafeOpeningHour[] | undefined,
  now: Date = new Date(),
): boolean | undefined {
  if (typeof openingHours === 'string') {
    return parseOpeningHours(openingHours, now).isOpen
  }
  return undefined
}
