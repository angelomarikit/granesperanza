import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { createCustomer, fetchCustomers } from '@/core/data/customers'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { Button } from '@/core/ui/Button'
import { DataTable, DataTableBody, DataTableHead } from '@/core/ui/DataTable'
import { Input } from '@/core/ui/Input'
import { PageHeader } from '@/core/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { useToast } from '@/core/ui/Toast'

export function CustomersPage() {
  const { branch, loading: branchLoading } = useActiveBranch()
  const queryClient = useQueryClient()
  const { push } = useToast()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')

  const query = useQuery({
    queryKey: ['customers', branch?.id],
    queryFn: () => fetchCustomers(branch!.id),
    enabled: Boolean(branch?.id),
  })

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

  const rows = query.data?.data ?? []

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
      ) : rows.length === 0 ? (
        <EmptyState title="No customers yet" description="Add a customer to attach to POS sales." />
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
            {rows.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium">{c.full_name}</td>
                <td className="px-4 py-3">{c.email ?? '—'}</td>
                <td className="px-4 py-3">{c.phone ?? '—'}</td>
              </tr>
            ))}
          </DataTableBody>
        </DataTable>
      )}
    </div>
  )
}