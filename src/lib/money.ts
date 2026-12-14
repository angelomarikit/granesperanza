const phpFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
})

/** Integer minor units (centavos) → display string */
export function formatMinorUnits(minor: number): string {
  return phpFormatter.format(minor / 100)
}

export function parseMajorToMinor(major: string): number | null {
  const normalized = major.replace(/,/g, '').trim()
  if (!normalized) return null
  const value = Number(normalized)
  if (!Number.isFinite(value) || value < 0) return null
  return Math.round(value * 100)
}