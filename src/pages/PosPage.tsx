import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

import { fetchCatalogItems, type CatalogItemRow } from '@/core/data/catalog'
import { fetchCustomers } from '@/core/data/customers'
import { checkoutSale, fetchRecentSales } from '@/core/data/sales'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { Button } from '@/core/ui/Button'
import { DataTable, DataTableBody, DataTableHead } from '@/core/ui/DataTable'
import { PageHeader } from '@/core/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { Select } from '@/core/ui/Select'
import { useToast } from '@/core/ui/Toast'
import { formatMinorUnits } from '@/lib/money'

type CartLine = CatalogItemRow & { quantity: number }

export function PosPage() {
  const { branch, loading: branchLoading } = useActiveBranch()
  const queryClient = useQueryClient()
  const { push } = useToast()
  const [cart, setCart] = useState<CartLine[]>([])
  const [customerId, setCustomerId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<
    'cash' | 'card' | 'transfer' | 'other'
  >('cash')

  const catalogQuery = useQuery({
    queryKey: ['catalog', branch?.id],
    queryFn: () => fetchCatalogItems(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const customersQuery = useQuery({
    queryKey: ['customers', branch?.id],
    queryFn: () => fetchCustomers(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const salesQuery = useQuery({
    queryKey: ['sales', branch?.id],
    queryFn: () => fetchRecentSales(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const totalMinor = useMemo(
    () =>
      cart.reduce((sum, line) => sum + line.unit_price_minor * line.quantity, 0),
    [cart],
  )

  const checkoutMutation = useMutation({
    mutationFn: async () => {
      if (!branch) throw new Error('No workspace')
      if (cart.length === 0) throw new Error('Cart is empty')
      const result = await checkoutSale({
        branchId: branch.id,
        customerId: customerId || null,
        lines: cart.map((line) => ({
          catalog_item_id: line.id,
          quantity: line.quantity,
        })),
        paymentMethod,
        idempotencyKey: crypto.randomUUID(),
      })
      if (result.error) throw new Error(result.error)
      return result.saleId
    },
    onSuccess: () => {
      push('Sale posted', 'success')
      setCart([])
      void queryClient.invalidateQueries({ queryKey: ['sales', branch?.id] })
      void queryClient.invalidateQueries({ queryKey: ['inventory', branch?.id] })
    },
    onError: (err: Error) => push(err.message, 'danger'),
  })

  function addToCart(item: CatalogItemRow) {
    setCart((prev) => {
      const existing = prev.find((l) => l.id === item.id)
      if (existing) {
        return prev.map((l) =>
          l.id === item.id ? { ...l, quantity: l.quantity + 1 } : l,
        )
      }
      return [...prev, { ...item, quantity: 1 }]
    })
  }

  if (branchLoading) return <LoadingState />
  if (!branch) {
    return <EmptyState title="No workspace" description="Select a branch to use POS." />
  }

  const items = catalogQuery.data?.data ?? []
  const customers = customersQuery.data?.data ?? []
  const sales = salesQuery.data?.data ?? []

  return (
    <div className="space-y-8">
      <PageHeader
        title="Point of sale"
        description={`Post sales for ${branch.name}. Checkout runs in a single database transaction.`}
        actions={
          <span className="text-lg font-semibold">{formatMinorUnits(totalMinor)}</span>
        }
      />

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="space-y-4 rounded-xl border border-[var(--color-border)] bg-white p-4 sm:p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">
            Catalog
          </h2>
          {catalogQuery.isLoading ? (
            <LoadingState message="Loading items…" />
          ) : catalogQuery.data?.error ? (
            <ErrorState message={catalogQuery.data.error} />
          ) : items.length === 0 ? (
            <EmptyState title="No items" description="Add catalog items first." />
          ) : (
            <ul className="space-y-2">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-2 rounded-lg border border-slate-100 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-medium">{item.name}</p>
                    <p className="text-xs text-slate-500">
                      {item.sku} · {formatMinorUnits(item.unit_price_minor)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full shrink-0 sm:w-auto"
                    onClick={() => addToCart(item)}
                  >
                    Add
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-4 rounded-xl border border-[var(--color-border)] bg-white p-4 sm:p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">
            Cart
          </h2>
          {cart.length === 0 ? (
            <p className="text-sm text-slate-500">No lines yet.</p>
          ) : (
            <ul className="space-y-2">
              {cart.map((line) => (
                <li
                  key={line.id}
                  className="flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="min-w-0 font-medium">
                    {line.name} × {line.quantity}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <span>{formatMinorUnits(line.unit_price_minor * line.quantity)}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() =>
                        setCart((prev) => prev.filter((l) => l.id !== line.id))
                      }
                    >
                      Remove
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <Select
            label="Customer (optional)"
            name="customer"
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            options={[
              { value: '', label: 'Walk-in' },
              ...customers.map((c) => ({ value: c.id, label: c.full_name })),
            ]}
          />

          <Select
            label="Payment method"
            name="payment"
            value={paymentMethod}
            onChange={(e) =>
              setPaymentMethod(e.target.value as typeof paymentMethod)
            }
            options={[
              { value: 'cash', label: 'Cash' },
              { value: 'card', label: 'Card' },
              { value: 'transfer', label: 'Transfer' },
              { value: 'other', label: 'Other' },
            ]}
          />

          <Button
            type="button"
            className="w-full"
            disabled={checkoutMutation.isPending || cart.length === 0}
            onClick={() => checkoutMutation.mutate()}
          >
            {checkoutMutation.isPending ? 'Posting…' : 'Complete sale'}
          </Button>
        </section>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Recent sales</h2>
        {salesQuery.isLoading ? (
          <LoadingState />
        ) : sales.length === 0 ? (
          <EmptyState title="No sales yet" description="Completed sales appear here." />
        ) : (
          <DataTable>
            <DataTableHead>
              <tr>
                <th className="px-4 py-3">Posted</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </DataTableHead>
            <DataTableBody>
              {sales.map((sale) => (
                <tr key={sale.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-sm">
                    {new Date(sale.posted_at).toLocaleString('en-PH', {
                      timeZone: 'Asia/Manila',
                    })}
                  </td>
                  <td className="px-4 py-3 text-right font-medium">
                    {formatMinorUnits(sale.total_minor)}
                  </td>
                </tr>
              ))}
            </DataTableBody>
          </DataTable>
        )}
      </section>
    </div>
  )
}