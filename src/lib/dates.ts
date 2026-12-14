const manila = 'Asia/Manila'

export function monthBounds(year: number, month: number) {
  const start = new Date(Date.UTC(year, month - 1, 1))
  const end = new Date(Date.UTC(year, month, 0))
  const toIso = (d: Date) => d.toISOString().slice(0, 10)
  return { from: toIso(start), to: toIso(end) }
}

export function currentMonthBounds() {
  const now = new Date()
  return monthBounds(now.getFullYear(), now.getMonth() + 1)
}

export function formatManilaDate(isoDate: string) {
  return new Date(isoDate + 'T00:00:00Z').toLocaleDateString('en-PH', {
    timeZone: manila,
    dateStyle: 'medium',
  })
}

/** Inclusive Manila calendar dates → UTC instants for timestamptz queries. */
export function manilaDateRangeUtc(from: string, to: string) {
  const addDays = (key: string, delta: number) => {
    const [y, m, d] = key.split('-').map(Number)
    const dt = new Date(Date.UTC(y!, m! - 1, d! + delta))
    return dt.toISOString().slice(0, 10)
  }
  return {
    fromIso: `${from}T00:00:00+08:00`,
    toExclusiveIso: `${addDays(to, 1)}T00:00:00+08:00`,
  }
}