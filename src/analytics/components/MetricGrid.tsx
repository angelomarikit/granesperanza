import { formatMinorUnits } from '@/lib/money'

type MoneyMetric = {
  label: string
  minor: number | null | undefined
  hint?: string
}

type CountMetric = {
  label: string
  value: number | null | undefined
  format?: 'percent' | 'number'
  hint?: string
}

export function MoneyMetricCard({ label, minor, hint }: MoneyMetric) {
  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-[var(--color-text)]">
        {minor == null ? '—' : formatMinorUnits(minor)}
      </p>
      {hint ? <p className="mt-1 text-xs text-[var(--color-text-muted)]">{hint}</p> : null}
    </div>
  )
}

export function CountMetricCard({ label, value, format = 'number', hint }: CountMetric) {
  const display =
    value == null
      ? '—'
      : format === 'percent'
        ? `${(value * 100).toFixed(1)}%`
        : String(value)

  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-[var(--color-text)]">
        {display}
      </p>
      {hint ? <p className="mt-1 text-xs text-[var(--color-text-muted)]">{hint}</p> : null}
    </div>
  )
}

export function UnavailableMetrics({ items }: { items: { key: string; reason: string }[] }) {
  if (!items.length) return null
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <p className="font-medium">Metrics not shown (missing inputs)</p>
      <ul className="mt-2 list-inside list-disc space-y-1 text-xs">
        {items.map((u) => (
          <li key={u.key}>
            <span className="font-mono">{u.key}</span>: {u.reason}
          </li>
        ))}
      </ul>
    </div>
  )
}