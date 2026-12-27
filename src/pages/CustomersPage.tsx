import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

import { createCustomer, fetchCustomers, filterCustomers } from '@/core/data/customers'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { Button } from '@/core/ui/Button'
import { DataTable, DataTableBody, DataTableHead } from '@/core/ui/DataTable'
import { Input } from '@/core/ui/Input'
import { PageHeader } from '@/core/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { CustomerDetailsDialog } from '@/domains/billing/CustomerDetailsDialog'
import { useToast } from '@/core/ui/Toast'

export function CustomersPage() {
  const { branch, loading: branchLoading } = useActiveBranch()
  const queryClient = useQueryClient()
  const { push } = useToast()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [search, setSearch] = useState('')
  const [selectedCustomer, setSelectedCustomer] = useState<{ id: string; branchId: string } | null>(null)

  const query = useQuery({
    queryKey: ['customers', branch?.id],
    queryFn: () => fetchCustomers(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const rows = query.data?.data
  const filteredRows = useMemo(() => filterCustomers(rows ?? [], search), [rows, search])

  function clearSearch() {
    setSearch('')
    document.getElementById('customerSearch')?.focus()
  }

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!branch) throw new Error('No workspace')
      if (!fullName.trim()) throw new Error('Name is required')
      const result = await createCustomer(branch, {
        fullName,
        email,
        phone,
      })
      if (result.error) throw new Error(result.error)
      return result.data
    },
    onSuccess: () => {
      push('Customer saved', 'success')
      setFullName('')
      setEmail('')
      setPhone('')
      void queryClient.invalidateQueries({ queryKey: ['customers', branch?.id] })
    },
    onError: (err: Error) => push(err.message, 'danger'),
  })

  if (branchLoading) return <LoadingState />
  if (!branch) {
    return (
      <EmptyState title="No workspace" description="Select a branch first." />
    )
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Customers"
        description={`Branch-scoped customer list for ${branch.name}.`}
      />

      <section className="max-w-lg space-y-4 rounded-xl border border-[var(--color-border)] bg-white p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">
          Add customer
        </h2>
        <Input
          label="Full name"
          name="fullName"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />
        <Input
          label="Email"
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          label="Phone"
          name="phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <Button
          type="button"
          disabled={createMutation.isPending}
          onClick={() => createMutation.mutate()}
        >
          Save customer
        </Button>
      </section>

      {query.isLoading ? (
        <LoadingState />
      ) : query.data?.error ? (
        <ErrorState message={query.data.error} />
      ) : !rows?.length ? (
        <EmptyState title="No customers yet" description="Add a customer to attach to POS sales." />
      ) : (
        <section className="space-y-4" aria-label="Customer list">
          <div className="flex max-w-lg flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <Input
                label="Search customers"
                name="customerSearch"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Name, email, or phone"
                autoComplete="off"
              />
            </div>
            {search.length > 0 ? (
              <Button type="button" variant="secondary" onClick={clearSearch}>
                Clear search
              </Button>
            ) : null}
          </div>

          <p className="text-sm text-[var(--color-text-muted)]" role="status" aria-live="polite">
            {search.trim()
              ? `Showing ${filteredRows.length} of ${rows.length} customers`
              : `${rows.length} ${rows.length === 1 ? 'customer' : 'customers'}`}
          </p>

          {filteredRows.length === 0 ? (
            <EmptyState
              title="No customers match your search"
              description="Try a different name, email, or phone number, or clear the search."
            />
          ) : (
            <DataTable>
              <DataTableHead>
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Phone</th>
                </tr>
              </DataTableHead>
              <DataTableBody>
                {filteredRows.map((c) => (
                  <tr
                    key={c.id}
                    className="cursor-pointer hover:bg-slate-50"
                    onClick={() => setSelectedCustomer({ id: c.id, branchId: branch.id })}
                  >
                    <td className="px-4 py-3 font-medium">
                      <button
                        type="button"
                        className="text-left underline decoration-slate-300 underline-offset-4 hover:decoration-current focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedCustomer({ id: c.id, branchId: branch.id })
                        }}
                      >
                        {c.full_name}
                      </button>
                    </td>
                    <td className="px-4 py-3">{c.email ?? '—'}</td>
                    <td className="px-4 py-3">{c.phone ?? '—'}</td>
                  </tr>
                ))}
              </DataTableBody>
            </DataTable>
          )}
        </section>
      )}
      {selectedCustomer && selectedCustomer.branchId === branch.id ? (
        <CustomerDetailsDialog
          key={selectedCustomer.id}
          customerId={selectedCustomer.id}
          branchId={branch.id}
          onClose={() => setSelectedCustomer(null)}
        />
      ) : null}
    </div>
  )
}