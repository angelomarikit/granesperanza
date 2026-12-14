import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

import { fetchCatalogItems } from '@/core/data/catalog'
import { fetchStockBalances, receiveStock } from '@/core/data/inventory'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { Button } from '@/core/ui/Button'
import { DataTable, DataTableBody, DataTableHead } from '@/core/ui/DataTable'
import { Input } from '@/core/ui/Input'
import { PageHeader } from '@/core/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { Select } from '@/core/ui/Select'
import { useToast } from '@/core/ui/Toast'

export function InventoryPage() {
  const { branch, loading: branchLoading } = useActiveBranch()
  const queryClient = useQueryClient()
  const { push } = useToast()
  const [itemId, setItemId] = useState('')
  const [qty, setQty] = useState('')

  const catalogQuery = useQuery({
    queryKey: ['catalog', branch?.id],
    queryFn: () => fetchCatalogItems(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const balanceQuery = useQuery({
    queryKey: ['inventory', branch?.id],
    queryFn: () => fetchStockBalances(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const trackedItems = useMemo(
    () => (catalogQuery.data?.data ?? []).filter((i) => i.track_inventory),
    [catalogQuery.data?.data],
  )

  const balanceByItem = useMemo(() => {
    const map = new Map<string, number>()
    for (const row of balanceQuery.data?.data ?? []) {
      map.set(row.catalog_item_id, Number(row.quantity_on_hand))
    }
    return map
  }, [balanceQuery.data?.data])

  const receiveMutation = useMutation({
    mutationFn: async () => {
      if (!branch) throw new Error('No workspace')
      const quantity = Number(qty)
      if (!itemId || !Number.isFinite(quantity) || quantity <= 0) {
        throw new Error('Select an item and enter a positive quantity')
      }
      const { error } = await receiveStock({
        branchId: branch.id,
        catalogItemId: itemId,
        quantity,
        notes: 'Manual receive',
      })
      if (error) throw new Error(error)
    },
    onSuccess: () => {
      push('Stock received', 'success')
      setQty('')
      void queryClient.invalidateQueries({ queryKey: ['inventory', branch?.id] })
    },
    onError: (err: Error) => push(err.message, 'danger'),
  })

  if (branchLoading) return <LoadingState />
  if (!branch) {
    return <EmptyState title="No workspace" description="Select a branch first." />
  }

  const loading = catalogQuery.isLoading || balanceQuery.isLoading
  const error = catalogQuery.data?.error ?? balanceQuery.data?.error

  return (
    <div className="space-y-8">
      <PageHeader
        title="Inventory"
        description="Stock ledger balances for tracked catalog items."
      />

      <section className="grid max-w-lg gap-4 rounded-xl border border-[var(--color-border)] bg-white p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">
          Receive stock
        </h2>
        <Select
          label="Item"
          name="item"
          value={itemId}
          onChange={(e) => setItemId(e.target.value)}
          options={[
            { value: '', label: 'Select item…' },
            ...trackedItems.map((i) => ({ value: i.id, label: `${i.sku} — ${i.name}` })),
          ]}
        />
        <Input
          label="Quantity"
          name="qty"
          type="number"
          min={0}
          value={qty}
          onChange={(e) => setQty(e.target.value)}
        />
        <Button
          type="button"
          disabled={receiveMutation.isPending}
          onClick={() => receiveMutation.mutate()}
        >
          Record receive
        </Button>
      </section>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} />
      ) : trackedItems.length === 0 ? (
        <EmptyState
          title="No tracked products"
          description="Add retail products in Catalog with inventory tracking."
        />
      ) : (
        <DataTable>
          <DataTableHead>
            <tr>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3 text-right">On hand</th>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {trackedItems.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-xs">{item.sku}</td>
                <td className="px-4 py-3">{item.name}</td>
                <td className="px-4 py-3 text-right">
                  {balanceByItem.get(item.id) ?? 0}
                </td>
              </tr>
            ))}
          </DataTableBody>
        </DataTable>
      )}
    </div>
  )
}