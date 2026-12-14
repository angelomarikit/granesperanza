import { useState } from 'react'

import { Badge } from '@/core/ui/Badge'
import { Button } from '@/core/ui/Button'
import { Card } from '@/core/ui/Card'
import { DataTable, DataTableBody, DataTableHead } from '@/core/ui/DataTable'
import { Dialog } from '@/core/ui/Dialog'
import { Input } from '@/core/ui/Input'
import { Pagination } from '@/core/ui/Pagination'
import { PageHeader } from '@/core/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { Select } from '@/core/ui/Select'
import { useToast } from '@/core/ui/Toast'

const sampleRows = [
  { id: '1', name: 'Hydrating facial', branch: 'Salon Main', status: 'Active' },
  { id: '2', name: 'Balayage', branch: 'Salon SM', status: 'Draft' },
]

export function DesignReferencePage() {
  const { push } = useToast()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [page, setPage] = useState(1)

  return (
    <div className="space-y-10">
      <PageHeader
        title="Design reference"
        description="Token roles and shared components. See docs/design/ux-spec.md for layout and accessibility rules."
        actions={
          <Button variant="secondary" onClick={() => push('Saved', 'success')}>
            Show toast
          </Button>
        }
      />

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Buttons &amp; badges</h2>
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--color-border)] bg-white p-4">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="public">Public CTA</Button>
          <Badge tone="success">Active</Badge>
          <Badge tone="warning">Pending</Badge>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Card</h2>
        <Card className="max-w-md">
          <p className="text-sm text-[var(--color-text-muted)]">Use for KPI tiles and grouped content.</p>
        </Card>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Public forms (inverse)</h2>
        <div
          data-theme="public"
          className="max-w-xl rounded-xl border border-[var(--public-border)] bg-slate-900 p-6"
        >
          <Input surface="inverse" label="Guest email" name="guest-email" placeholder="you@example.com" />
          <div className="mt-4">
            <Button variant="public">Continue</Button>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Forms</h2>
        <div className="grid max-w-xl gap-4">
          <Input label="Search" name="search" placeholder="Customer or SKU" />
          <Select
            label="Status"
            name="status"
            options={[
              { value: 'all', label: 'All' },
              { value: 'active', label: 'Active' },
            ]}
          />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Table &amp; pagination</h2>
        <DataTable>
          <DataTableHead>
            <tr>
              <th className="px-4 py-3">Service</th>
              <th className="px-4 py-3">Branch</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {sampleRows.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium">{row.name}</td>
                <td className="px-4 py-3">{row.branch}</td>
                <td className="px-4 py-3">
                  <Badge>{row.status}</Badge>
                </td>
              </tr>
            ))}
          </DataTableBody>
        </DataTable>
        <Pagination page={page} pageSize={10} total={24} onPageChange={setPage} />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Screen states</h2>
        <div className="grid gap-4 lg:grid-cols-3">
          <LoadingState />
          <EmptyState
            title="No records"
            description="Try adjusting filters or add a new item."
            actionLabel="Clear filters"
            onAction={() => push('Filters cleared')}
          />
          <ErrorState message="Could not load data from Supabase." />
        </div>
      </section>

      <section>
        <Button onClick={() => setDialogOpen(true)}>Open dialog</Button>
        <Dialog
          open={dialogOpen}
          title="Confirm action"
          description="Dialogs use the native dialog element with accessible focus trapping."
          confirmLabel="Continue"
          onConfirm={() => push('Confirmed', 'success')}
          onClose={() => setDialogOpen(false)}
        />
      </section>
    </div>
  )
}