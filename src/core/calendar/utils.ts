import type { CalendarViewMode } from '@/core/calendar/types'

export const MANILA_TZ = 'Asia/Manila'

const pad = (n: number) => String(n).padStart(2, '0')

/** YYYY-MM-DD in Manila for a UTC instant or ISO string. */
export function manilaDateKey(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso
  return d.toLocaleDateString('en-CA', { timeZone: MANILA_TZ })
}

export function manilaTimeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-PH', {
    timeZone: MANILA_TZ,
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function manilaMinutesFromIso(iso: string): number {
  const parts = new Date(iso)
    .toLocaleTimeString('en-GB', {
      timeZone: MANILA_TZ,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    .split(':')
  return Number(parts[0]) * 60 + Number(parts[1])
}

export function parseDateKey(key: string): { y: number; m: number; d: number } {
  const [y, m, d] = key.split('-').map(Number)
  return { y, m, d }
}

export function dateKey(y: number, m: number, d: number) {
  return `${y}-${pad(m)}-${pad(d)}`
}

export function addDays(key: string, delta: number): string {
  const { y, m, d } = parseDateKey(key)
  const dt = new Date(Date.UTC(y, m - 1, d + delta))
  return dateKey(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate())
}

export function monthMatrix(year: number, month: number) {
  const first = new Date(Date.UTC(year, month - 1, 1))
  const startPad = first.getUTCDay()
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const cells: { dateKey: string | null; inMonth: boolean }[] = []

  for (let i = 0; i < startPad; i++) cells.push({ dateKey: null, inMonth: false })

  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ dateKey: dateKey(year, month, d), inMonth: true })
  }

  while (cells.length % 7 !== 0) cells.push({ dateKey: null, inMonth: false })
  while (cells.length < 42) cells.push({ dateKey: null, inMonth: false })

  return cells
}

export function weekDates(focusDateKey: string): string[] {
  const { y, m, d } = parseDateKey(focusDateKey)
  const mid = new Date(Date.UTC(y, m - 1, d))
  const day = mid.getUTCDay()
  const start = addDays(focusDateKey, -day)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

export function visibleRange(
  view: CalendarViewMode,
  focusDateKey: string,
): { from: string; to: string } {
  const { y, m } = parseDateKey(focusDateKey)
  if (view === 'month') {
    const cells = monthMatrix(y, m)
    const keys = cells.map((c) => c.dateKey).filter((k): k is string => Boolean(k))
    if (keys.length === 0) {
      const from = dateKey(y, m, 1)
      const last = new Date(Date.UTC(y, m, 0)).getUTCDate()
      return { from, to: dateKey(y, m, last) }
    }
    const sorted = [...keys].sort()
    return { from: sorted[0]!, to: sorted[sorted.length - 1]! }
  }
  if (view === 'week') {
    const days = weekDates(focusDateKey)
    return { from: days[0]!, to: days[6]! }
  }
  return { from: focusDateKey, to: focusDateKey }
}

export function monthTitle(year: number, month: number) {
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('en-PH', {
    timeZone: MANILA_TZ,
    month: 'long',
    year: 'numeric',
  })
}

export function weekTitle(focusDateKey: string) {
  const days = weekDates(focusDateKey)
  const a = new Date(days[0]! + 'T00:00:00Z')
  const b = new Date(days[6]! + 'T00:00:00Z')
  const fmt = (d: Date) =>
    d.toLocaleDateString('en-PH', { timeZone: MANILA_TZ, month: 'short', day: 'numeric' })
  return `${fmt(a)} – ${fmt(b)}, ${b.toLocaleDateString('en-PH', { timeZone: MANILA_TZ, year: 'numeric' })}`
}

export function dayTitle(focusDateKey: string) {
  return new Date(focusDateKey + 'T00:00:00Z').toLocaleDateString('en-PH', {
    timeZone: MANILA_TZ,
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

export const HOURS = Array.from({ length: 18 }, (_, i) => i + 6)

/** Inclusive start, exclusive end (hotel nights). */
export function eachDateKeyUntil(startKey: string, endExclusiveKey: string): string[] {
  const out: string[] = []
  let cur = startKey
  while (cur < endExclusiveKey) {
    out.push(cur)
    cur = addDays(cur, 1)
  }
  return out
}