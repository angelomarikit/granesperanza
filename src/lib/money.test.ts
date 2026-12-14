import { describe, expect, it } from 'vitest'

import { formatMinorUnits, parseMajorToMinor } from '@/lib/money'

describe('formatMinorUnits', () => {
  it('formats PHP from centavos', () => {
    expect(formatMinorUnits(10050)).toContain('100')
  })

  it('formats zero', () => {
    expect(formatMinorUnits(0)).toMatch(/0/)
  })
})

describe('parseMajorToMinor', () => {
  it('parses major units', () => {
    expect(parseMajorToMinor('99.99')).toBe(9999)
  })

  it('rejects invalid input', () => {
    expect(parseMajorToMinor('')).toBeNull()
    expect(parseMajorToMinor('abc')).toBeNull()
  })
})