import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { createCatalogItem, fetchCatalogItems } from '@/core/data/catalog'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { Button } from '@/core/ui/Button'
import { DataTable, DataTableBody, DataTableHead } from '@/core/ui/DataTable'
import { Input } from '@/core/ui/Input'
import { PageHeader } from '@/core/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { Select } from '@/core/ui/Select'
import { useToast } from '@/core/ui/Toast'
import { formatMinorUnits, parseMajorToMinor } from '@/lib/money'

export function CatalogPage() {
  const { branch, loading: branchLoading } = useActiveBranch()
  const queryClient = useQueryClient()
  const { push } = useToast()
  const [sku, setSku] = useState('')
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [openingQty, setOpeningQty] = useState('')
  const [itemType, setItemType] = useState<'retail_product' | 'service'>(
    'retail_product',
  )
  const [duration, setDuration] = useState('60')
  const [bookableOnline, setBookableOnline] = useState(true)

  const query = useQuery({
    queryKey: ['catalog', branch?.id],
    queryFn: () => fetchCatalogItems(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!branch) throw new Error('No workspace')
      const unitPriceMinor = parseMajorToMinor(price)
      if (unitPriceMinor == null) throw new Error('Enter a valid price')
      const qty = openingQty ? Number(openingQty) : undefined
      if (openingQty && (!Number.isFinite(qty) || qty! <= 0)) {
        throw new Error('Opening quantity must be positive')
      }
      const mins = itemType === 'service' ? Number(duration) : undefined
      if (itemType === 'service' && (!Number.isFinite(mins) || mins! <= 0)) {
        throw new Error('Enter duration in minutes for services')
      }
      const result = await createCatalogItem(branch, {
        sku,
        name,
        unitPriceMinor,
        itemType,
        trackInventory: itemType === 'retail_product',
        openingQty: qty,
        durationMinutes: mins,
        bookableOnline: itemType === 'service' ? bookableOnline : undefined,
      })
      if (result.error) throw new Error(result.error)
      return result.data
    },
    onSuccess: () => {
      push('Item added', 'success')
      setSku('')
      setName('')
      setPrice('')
      setOpeningQty('')
      void queryClient.invalidateQueries({ queryKey: ['catalog', branch?.id] })
      void queryClient.invalidateQueries({ queryKey: ['inventory', branch?.id] })
    },
    onError: (err: Error) => push(err.message, 'danger'),
  })

  if (branchLoading) return <LoadingState />
  if (!branch) {
    return (
      <EmptyState
        title="No workspace"
        description="Select a branch with catalog access."
      />
    )
  }

  const items = query.data?.data ?? []

  return (
    <div className="space-y-8">
      <PageHeader
        title="Catalog"
        description={`Products and services for ${branch.name}. Prices stored in minor units; requires catalog manage permission to edit.`}
      />

      <section className="grid gap-4 rounded-xl border border-[var(--color-border)] bg-white p-6 lg:grid-cols-2">
        <div className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">
            Add item
          </h2>
          <Input label="SKU" name="sku" value={sku} onChange={(e) => setSku(e.target.value)} />
          <Input label="Name" name="name" value={name} onChange={(e) => setName(e.target.value)} />
          <Input
            label="Unit price (PHP)"
            name="price"
            inputMode="decimal"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
          <Select
            label="Type"
            name="type"
            value={itemType}
            onChange={(e) =>
              setItemType(e.target.value as 'retail_product' | 'service')
            }
            options={[
              { value: 'retail_product', label: 'Retail product' },
              { value: 'service', label: 'Service (no stock)' },
            ]}
          />
          {itemType === 'retail_product' ? (
            <Input
              label="Opening quantity (optional)"
              name="openingQty"
              type="number"
              min={0}
              value={openingQty}
              onChange={(e) => setOpeningQty(e.target.value)}
            />
          ) : (
            <>
              <Input
                label="Duration (minutes)"
                name="duration"
                type="number"
                min={15}
                step={15}
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              />
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={bookableOnline}
                  onChange={(e) => setBookableOnline(e.target.checked)}
                />
                Show on public salon booking
              </label>
            </>
          )}
          <Button
            type="button"
            disabled={createMutation.isPending}
            onClick={() => createMutation.mutate()}
          >
            {createMutation.isPending ? 'Saving…' : 'Save item'}
          </Button>
        </div>
      </section>

      {query.isLoading ? (
        <LoadingState message="Loading catalog…" />
      ) : query.data?.error ? (
        <ErrorState message={query.data.error} onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No catalog items"
          description="Add products or services to sell at this branch."
        />
      ) : (
        <DataTable>
          <DataTableHead>
            <tr>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-xs">{item.sku}</td>
                <td className="px-4 py-3">{item.name}</td>
                <td className="px-4 py-3">{formatMinorUnits(item.unit_price_minor)}</td>
                <td className="px-4 py-3">
                  {item.track_inventory ? 'Tracked' : '—'}
                </td>
              </tr>
            ))}
          </DataTableBody>
        </DataTable>
      )}
    </div>
  )
}