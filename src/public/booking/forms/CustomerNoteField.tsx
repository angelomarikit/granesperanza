import { useId } from 'react'

export function CustomerNoteField({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  const id = useId()
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        Note for our team (optional)
      </label>
      <textarea
        id={id}
        name="customerNote"
        rows={3}
        maxLength={1000}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Share any preferences or requests for this booking"
        aria-describedby={`${id}-help`}
        className="w-full rounded-[10px] border border-[var(--color-border)] bg-white px-3 py-2 text-sm text-[var(--color-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
      />
      <p id={`${id}-help`} className="text-xs text-[var(--public-text-muted)]">
        Up to 1,000 characters. {value.length}/1,000
      </p>
    </div>
  )
}
