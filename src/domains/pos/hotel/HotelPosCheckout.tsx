import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Minus, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { AddServiceForm } from '@/domains/catalog/AddServiceForm'
import { fetchCatalogItems, type CatalogItemRow } from '@/core/data/catalog'
import { chargeSaleToRoom, fetchChargeableStays } from '@/core/data/hotel-allocation'
import type { ChargeableStay } from '@/domains/hotel/hotel-allocation-types'
import { checkoutSale, fetchRecentSales, saleSettlementLabel } from '@/core/data/sales'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { Button } from '@/core/ui/Button'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { Select } from '@/core/ui/Select'
import { useToast } from '@/core/ui/Toast'
import { ChargeableRoomPicker } from '@/domains/pos/ChargeableRoomPicker'
import { PosOperationsHeader } from '@/domains/pos/PosOperationsHeader'
import { posProfileForDivision } from '@/domains/pos/pos-division-config'
import { formatMinorUnits } from '@/lib/money'
import { cn } from '@/lib/utils'

type CartLine = CatalogItemRow & { quantity: number }
type SaleMode = 'in_house' | 'walk_in'
type CatalogFilter = 'all' | 'service' | 'retail_product'

function catalogTypeLabel(itemType: string): string {
  if (itemType === 'retail_product') return 'Product'
  if (itemType === 'service') return 'Service'
  return itemType
}

export function HotelPosCheckout() {
  const { branch, loading: branchLoading } = useActiveBranch()
  const [searchParams] = useSearchParams()
  const queryClient = useQueryClient()
  const { push } = useToast()

  const [saleMode, setSaleMode] = useState<SaleMode>('in_house')
  const [catalogFilter, setCatalogFilter] = useState<CatalogFilter>('all')
  const [guestSearch, setGuestSearch] = useState('')
  const [chargeStayId, setChargeStayId] = useState('')
  const [cart, setCart] = useState<CartLine[]>([])
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'transfer' | 'other'>('cash')
  const [showAddItem, setShowAddItem] = useState(false)

  const profile = posProfileForDivision('hotel')

  const chargeableQuery = useQuery({
    queryKey: ['chargeable-stays', branch?.id],
    queryFn: () => fetchChargeableStays(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const catalogQuery = useQuery({
    queryKey: ['catalog', branch?.id],
    queryFn: () => fetchCatalogItems(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const salesQuery = useQuery({
    queryKey: ['sales', branch?.id],
    queryFn: () => fetchRecentSales(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const [previousSearchParams, setPreviousSearchParams] = useState<typeof searchParams | null>(null)
  if (previousSearchParams !== searchParams) {
    setPreviousSearchParams(searchParams)
    const pre = searchParams.get('chargeStay')
    if (pre) {
      setSaleMode('in_house')
      setChargeStayId(pre)
    }
  }

  const catalogItems = catalogQuery.data?.data ?? []

  const catalogFilters = useMemo(() => {
    const types = new Set(catalogItems.map((i) => i.item_type))
    const chips: Array<{ id: CatalogFilter; label: string }> = [{ id: 'all', label: 'All' }]
    if (types.has('service')) chips.push({ id: 'service', label: 'Services' })
    if (types.has('retail_product')) chips.push({ id: 'retail_product', label: 'Products' })
    return chips
  }, [catalogItems])

  if (!catalogFilters.some((f) => f.id === catalogFilter)) {
    setCatalogFilter('all')
  }

  const chargeable = chargeableQuery.data?.data ?? []
  const filteredStays = useMemo(() => {
    const q = guestSearch.trim().toLowerCase()
    if (!q) return chargeable
    return chargeable.filter(
      (s) =>
        s.room_number.toLowerCase().includes(q) ||
        s.guest_name.toLowerCase().includes(q),
    )
  }, [chargeable, guestSearch])

  const selectedStay: ChargeableStay | undefined = chargeable.find((s) => s.stay_id === chargeStayId)

  const menuItems = useMemo(() => {
    if (catalogFilter === 'all') return catalogItems
    return catalogItems.filter((i) => i.item_type === catalogFilter)
  }, [catalogItems, catalogFilter])

  const totalMinor = useMemo(
    () => cart.reduce((sum, l) => sum + l.unit_price_minor * l.quantity, 0),
    [cart],
  )

  const checkoutMutation = useMutation({
    mutationFn: async () => {
      if (!branch) throw new Error('No workspace')
      if (cart.length === 0) throw new Error('Add items to the ticket')
      const lines = cart.map((line) => ({
        catalog_item_id: line.id,
        quantity: line.quantity,
      }))
      const idempotencyKey = crypto.randomUUID()

      if (saleMode === 'in_house') {
        if (!chargeStayId) throw new Error('Select an in-house guest')
        const result = await chargeSaleToRoom({
          stayId: chargeStayId,
          sourceBranchId: branch.id,
          lines,
          idempotencyKey,
        })
        if (result.error) throw new Error(result.error)
        return { mode: 'in_house' as const, stayId: chargeStayId }
      }

      const result = await checkoutSale({
        branchId: branch.id,
        customerId: null,
        lines,
        paymentMethod,
        idempotencyKey,
      })
      if (result.error) throw new Error(result.error)
      return { mode: 'walk_in' as const, stayId: null }
    },
    onSuccess: (result) => {
      push(saleMode === 'in_house' ? 'Posted to guest folio' : 'Walk-in sale complete', 'success')
      setCart([])
      void queryClient.invalidateQueries({ queryKey: ['sales', branch?.id] })
      void queryClient.invalidateQueries({ queryKey: ['catalog', branch?.id] })
      void queryClient.invalidateQueries({ queryKey: ['chargeable-stays', branch?.id] })
      void queryClient.invalidateQueries({ queryKey: ['hotel-allocation', branch?.id] })
      void queryClient.invalidateQueries({ queryKey: ['inventory', branch?.id] })
      if (result?.mode === 'in_house' && result.stayId) {
        void queryClient.invalidateQueries({ queryKey: ['hotel-folio', result.stayId] })
      }
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  function addToCart(item: CatalogItemRow) {
    setCart((prev) => {
      const existing = prev.find((l) => l.id === item.id)
      if (existing) {
        return prev.map((l) => (l.id === item.id ? { ...l, quantity: l.quantity + 1 } : l))
      }
      return [...prev, { ...item, quantity: 1 }]
    })
  }

  function adjustQty(id: string, delta: number) {
    setCart((prev) =>
      prev
        .map((l) => (l.id === id ? { ...l, quantity: l.quantity + delta } : l))
        .filter((l) => l.quantity > 0),
    )
  }

  if (branchLoading) return <LoadingState />
  if (!branch) {
    return <EmptyState title="No workspace" description="Select Hotel Main." />
  }

  const sales = salesQuery.data?.data ?? []

  return (
    <div className="space-y-5">
      <PosOperationsHeader
        profile={profile}
        branchName={branch.name}
        totalMinor={totalMinor}
        showAllocationLink
      />

      <div className="flex flex-wrap gap-0 rounded-[10px] border border-[var(--hotel-border)] bg-[var(--hotel-surface)] p-0.5">
        <ModeButton active={saleMode === 'in_house'} onClick={() => setSaleMode('in_house')}>
          In-house guest (folio)
        </ModeButton>
        <ModeButton active={saleMode === 'walk_in'} onClick={() => setSaleMode('walk_in')}>
          Walk-in · pay now
        </ModeButton>
      </div>

      {saleMode === 'in_house' ? (
        <section className="hotel-ops-card hotel-ops-card-accent space-y-3 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--hotel-text-muted)]">
            Guest lookup (checked-in)
          </p>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--hotel-text-muted)]" />
            <input
              type="search"
              placeholder="Room number or guest name"
              value={guestSearch}
              onChange={(e) => setGuestSearch(e.target.value)}
              className="h-10 w-full rounded-[8px] border border-[var(--hotel-border)] bg-[var(--hotel-bg)] py-2 pl-10 pr-3 text-sm outline-none focus:border-[var(--hotel-primary)]"
            />
          </div>
          {chargeableQuery.data?.error ? (
            <ErrorState message={chargeableQuery.data.error} />
          ) : (
            <ChargeableRoomPicker
              stays={filteredStays}
              value={chargeStayId}
              onChange={setChargeStayId}
              loading={chargeableQuery.isLoading}
            />
          )}
          {selectedStay ? (
            <GuestFolioBanner stay={selectedStay} />
          ) : (
            <p className="text-sm text-[var(--hotel-text-muted)]">
              Select a checked-in guest before posting catalog charges to their folio.
            </p>
          )}
        </section>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <section className="hotel-ops-card space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--hotel-text-muted)]">
              {profile.catalogHeading}
            </h2>
            <button
              type="button"
              className="text-xs font-semibold text-[var(--hotel-primary)] hover:underline"
              onClick={() => setShowAddItem((v) => !v)}
            >
              {showAddItem ? 'Hide quick add' : '+ Quick add service'}
            </button>
          </div>
          {catalogFilters.length > 1 ? (
            <div className="flex flex-wrap gap-1 rounded-[8px] border border-[var(--hotel-border)] bg-[var(--hotel-bg)] p-0.5">
              {catalogFilters.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCatalogFilter(c.id)}
                  className={cn(
                    'rounded-[6px] px-2.5 py-1 text-xs font-semibold',
                    catalogFilter === c.id
                      ? 'bg-[var(--hotel-primary)] text-white'
                      : 'text-[var(--hotel-text-muted)]',
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>
          ) : null}
          {showAddItem ? (
            <AddServiceForm
              compact
              onCreated={() => {
                void queryClient.invalidateQueries({ queryKey: ['catalog', branch.id] })
              }}
            />
          ) : null}
          {catalogQuery.isLoading ? (
            <LoadingState message="Loading catalog…" />
          ) : catalogQuery.data?.error ? (
            <ErrorState message={catalogQuery.data.error} />
          ) : menuItems.length === 0 ? (
            <EmptyState
              title="No catalog items"
              description={
                catalogItems.length === 0
                  ? 'Add services with quick add, or ask a manager to add products in Catalog.'
                  : 'No items in this filter. Try All or another type.'
              }
            />
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => addToCart(item)}
                  className="flex min-h-[5.5rem] flex-col justify-between rounded-[8px] border border-[var(--hotel-border)] bg-[var(--hotel-gold-light)]/40 p-3 text-left transition hover:border-[var(--hotel-primary)] hover:shadow-sm"
                >
                  <span className="line-clamp-2 text-sm font-semibold text-[var(--hotel-text)]">
                    {item.name}
                  </span>
                  <span className="mt-2 text-xs text-[var(--hotel-text-muted)]">
                    <span className="hotel-tabular text-sm font-semibold text-[var(--hotel-primary-deep)]">
                      {formatMinorUnits(item.unit_price_minor)}
                    </span>
                    {' · '}
                    {catalogTypeLabel(item.item_type)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="hotel-ops-card hotel-ops-card-accent flex flex-col gap-4 p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--hotel-text-muted)]">
            {profile.cartHeading}
          </h2>
          {cart.length === 0 ? (
            <p className="text-sm text-[var(--hotel-text-muted)]">Tap catalog items to build a ticket.</p>
          ) : (
            <ul className="space-y-2">
              {cart.map((line) => (
                <li
                  key={line.id}
                  className="flex items-center justify-between gap-2 border-b border-[var(--hotel-gold-ring)] pb-2 text-sm"
                >
                  <span className="min-w-0 font-medium">{line.name}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className="rounded border border-[var(--hotel-border)] p-1"
                      onClick={() => adjustQty(line.id, -1)}
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="hotel-tabular w-6 text-center">{line.quantity}</span>
                    <button
                      type="button"
                      className="rounded border border-[var(--hotel-border)] p-1"
                      onClick={() => adjustQty(line.id, 1)}
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <span className="hotel-tabular ml-2 w-16 text-right font-semibold">
                      {formatMinorUnits(line.unit_price_minor * line.quantity)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="border-t border-[var(--hotel-gold-ring)] pt-3 text-lg font-semibold">
            Total{' '}
            <span className="hotel-tabular float-right">{formatMinorUnits(totalMinor)}</span>
          </p>

          {saleMode === 'walk_in' ? (
            <Select
              label="Payment"
              name="pay"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)}
              options={[
                { value: 'cash', label: 'Cash' },
                { value: 'card', label: 'Card' },
                { value: 'transfer', label: 'Transfer' },
                { value: 'other', label: 'Other' },
              ]}
            />
          ) : null}

          <Button
            type="button"
            className="mt-auto w-full !bg-[var(--hotel-primary)] !text-white hover:!bg-[var(--hotel-primary-mid)]"
            disabled={
              checkoutMutation.isPending ||
              cart.length === 0 ||
              (saleMode === 'in_house' && !chargeStayId)
            }
            onClick={() => checkoutMutation.mutate()}
          >
            {checkoutMutation.isPending
              ? 'Posting…'
              : saleMode === 'in_house'
                ? profile.checkoutLabel
                : 'Complete walk-in sale'}
          </Button>
        </section>
      </div>

      <section className="hotel-ops-card space-y-3 p-4">
        <h2 className="text-sm font-semibold text-[var(--hotel-text)]">Recent branch sales</h2>
        {salesQuery.isLoading ? (
          <LoadingState />
        ) : salesQuery.data?.error ? (
          <ErrorState message={salesQuery.data.error} />
        ) : sales.length === 0 ? (
          <EmptyState title="No sales yet" description="Folio posts and walk-in checkouts appear here from the sales table." />
        ) : (
          <ul className="divide-y divide-[var(--hotel-border)] text-sm">
            {sales.slice(0, 8).map((sale) => (
              <li key={sale.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="text-[var(--hotel-text-muted)]">
                  {new Date(sale.posted_at).toLocaleString('en-PH', { timeZone: 'Asia/Manila' })}
                  <span className="ml-2 text-[11px] font-medium uppercase tracking-wide text-[var(--hotel-primary-mid)]">
                    {saleSettlementLabel(sale)}
                  </span>
                </span>
                <span className="hotel-tabular font-semibold">
                  {formatMinorUnits(sale.total_minor)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function GuestFolioBanner({ stay }: { stay: ChargeableStay }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--hotel-primary)] bg-white px-4 py-3">
      <div>
        <p className="hotel-tabular text-2xl font-semibold leading-none text-[var(--hotel-primary-deep)]">
          Room {stay.room_number}
        </p>
        <p className="mt-1 font-medium text-[var(--hotel-text)]">{stay.guest_name}</p>
        <p className="text-xs text-[var(--hotel-text-muted)]">
          Open folio balance{' '}
          <span className="hotel-tabular font-semibold">{formatMinorUnits(stay.balance_minor)}</span>
        </p>
      </div>
      <Link
        to={`/internal/hotel/folio/${stay.stay_id}`}
        className="text-sm font-semibold text-[var(--hotel-primary)] hover:underline"
      >
        View folio
      </Link>
    </div>
  )
}

function ModeButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex-1 rounded-[8px] px-3 py-2.5 text-sm font-semibold transition-colors',
        active ? 'bg-[var(--hotel-primary)] text-white' : 'text-[var(--hotel-text-muted)]',
      )}
    >
      {children}
    </button>
  )
}