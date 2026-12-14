import { describe, expect, it } from 'vitest'

import { defaultReportPeriod } from '@/analytics/lib/period'

describe('defaultReportPeriod', () => {
  it('returns from on first of month and to as today', () => {
    const { from, to } = defaultReportPeriod()
    expect(from).toMatch(/^\d{4}-\d{2}-01$/)
    expect(to).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(from <= to).toBe(true)
  })
})