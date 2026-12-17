import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { createCustomer, type CustomerRow } from '@/core/data/customers'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { Button } from '@/core/ui/Button'
import { Input } from '@/core/ui/Input'
import { useToast } from '@/core/ui/Toast'
import { cn } from '@/lib/utils'

export function PosClientsPanel({
  customers,
  loading,
  selectedId,
  onSelect,
  compactClassName,
}: {
  customers: CustomerRow[]
  loading?: boolean
  selectedId: string
  onSelect: (id: string) => void
  compactClassName?: string
}) {
  const { branch } = useActiveBranch()
  const { push } = useToast()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return customers
    return customers.filter(
      (c) =>
        c.full_name.toLowerCase().includes(q) ||
        (c.phone ?? '').includes(q) ||
        (c.email ?? '').toLowerCase().includes(q),
    )
  }, [customers, search])

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!branch) throw new Error('No workspace')
      if (!fullName.trim()) throw new Error('Name is required')
      const result = await createCustomer(branch, { fullName, phone, email })
      if (result.error) throw new Error(result.error)
      return result.data?.id as string
    },
    onSuccess: (id) => {
      push('Client added', 'success')
      setFullName('')
      setPhone('')
      setEmail('')
      setShowAdd(false)
      if (id) onSelect(id)
      void queryClient.invalidateQueries({ queryKey: ['customers', branch?.id] })
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  const selected = customers.find((c) => c.id === selectedId)

  return (
    <div className={cn('space-y-3', compactClassName)}>
      <Input
        label="Search clients"
        name="clientSearch"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Name, phone, or email"
      />

      {selected ? (
        <p className="rounded-[8px] border border-[var(--hotel-gold-ring,var(--color-border))] bg-[var(--hotel-gold-light,var(--color-ivory))] px-3 py-2 text-sm">
          <span className="font-semibold">{selected.full_name}</span>
          {selected.phone ? <span className="text-[var(--color-text-muted)]"> · {selected.phone}</span> : null}
          <button
            type="button"
            className="ml-2 text-xs font-semibold text-[var(--hotel-primary,var(--color-primary))]"
            onClick={() => onSelect('')}
          >
            Clear
          </button>
        </p>
      ) : (
        <button
          type="button"
          className="text-sm font-medium text-[var(--hotel-primary,var(--color-primary))] hover:underline"
          onClick={() => onSelect('')}
        >
          Walk-in (no client)
        </button>
      )}

      <div className="max-h-40 overflow-y-auto rounded-[8px] border border-[var(--hotel-border,var(--color-border))]">
        {loading ? (
          <p className="p-3 text-sm text-[var(--color-text-muted)]">Loading…</p>
        ) : filtered.length === 0 ? (
          <p className="p-3 text-sm text-[var(--color-text-muted)]">No clients match.</p>
        ) : (
          <ul>
            {filtered.slice(0, 50).map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => onSelect(c.id)}
                  className={cn(
                    'flex w-full flex-col px-3 py-2 text-left text-sm hover:bg-black/[0.03]',
                    selectedId === c.id && 'bg-[var(--hotel-gold-light,var(--color-ivory))]',
                  )}
                >
                  <span className="font-medium">{c.full_name}</span>
                  <span className="text-xs text-[var(--color-text-muted)]">
                    {[c.phone, c.email].filter(Boolean).join(' · ') || '—'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {showAdd ? (
        <div className="space-y-2 rounded-[8px] border border-dashed border-[var(--hotel-border,var(--color-border))] p-3">
          <Input label="Full name" name="newName" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          <Input label="Phone" name="newPhone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Input label="Email" name="newEmail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <div className="flex gap-2">
            <Button type="button" className="flex-1" disabled={createMutation.isPending} onClick={() => createMutation.mutate()}>
              Save client
            </Button>
            <Button type="button" variant="ghost" onClick={() => setShowAdd(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <Button type="button" variant="secondary" className="w-full" onClick={() => setShowAdd(true)}>
          + New client
        </Button>
      )}

      <Link
        to="/internal/customers"
        className="inline-block text-xs font-semibold text-[var(--hotel-primary,var(--color-primary))] hover:underline"
      >
        Open client database →
      </Link>
    </div>
  )
}