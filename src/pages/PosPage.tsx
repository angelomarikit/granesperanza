import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { AddServiceForm } from '@/domains/catalog/AddServiceForm'
import { fetchCatalogItems, type CatalogItemRow } from '@/core/data/catalog'
import { chargeSaleToRoom, fetchChargeableStays } from '@/core/data/hotel-allocation'
import { fetchCustomers } from '@/core/data/customers'
import { fetchStockBalances } from '@/core/data/inventory'
import { fetchRecentSales } from '@/core/data/sales'
import { checkoutWithPayment, invalidateBilling } from '@/core/data/billing'
import { PhotoPicker } from '@/domains/billing/PosPhotos'
import { PosBookingsPanel } from '@/domains/billing/PosBookingsPanel'
import {
  attachCheckoutPhotos,
  CheckoutPhotoNotice,
  RecentSales,
  type FailedCheckoutPhotos,
} from '@/domains/billing/RecentSales'
import {
  defaultCheckoutPayment,
  PaymentFields,
  resolvePayment,
  useRequestKey,
  type CheckoutPayment,
} from '@/domains/billing/PaymentFields'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { useWorkspace } from '@/core/scope/WorkspaceProvider'
import { Button } from '@/core/ui/Button'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { Select } from '@/core/ui/Select'
import { useToast } from '@/core/ui/Toast'
import { ChargeableRoomPicker } from '@/domains/pos/ChargeableRoomPicker'
import { PosCartLineEditor } from '@/domains/pos/PosCartLineEditor'
import { addPosCartItem, posCartSummary, posCheckoutLines, type PosCartLine } from '@/domains/pos/pos-cart'
import { PosClientsPanel } from '@/domains/pos/PosClientsPanel'
import { PosInventoryPanel } from '@/domains/pos/PosInventoryPanel'
import { PosOperationsHeader } from '@/domains/pos/PosOperationsHeader'
import { HotelPosCheckout } from '@/domains/pos/hotel/HotelPosCheckout'
import { posProfileForDivision } from '@/domains/pos/pos-division-config'
import { formatMinorUnits } from '@/lib/money'
import { cn } from '@/lib/utils'
import type { BusinessDivision } from '@/types/domain'

type PaymentMethod = 'cash' | 'card' | 'transfer' | 'other' | 'room_charge'

export function PosPage() {
  const { branch } = useActiveBranch()
  // A cart and its custom prices belong to the branch where they were entered.
  return <BranchPosPage key={branch?.id ?? 'none'} />
}

function BranchPosPage() {
  const { branch, loading: branchLoading } = useActiveBranch()
  const { branches } = useWorkspace()
  const [searchParams] = useSearchParams()
  const queryClient = useQueryClient()
  const { push } = useToast()
  const [cart, setCart] = useState<PosCartLine[]>([])
  const [customerId, setCustomerId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash')
  const [chargeStayId, setChargeStayId] = useState('')
  const [payment, setPayment] = useState<CheckoutPayment>(defaultCheckoutPayment)
  const [photos, setPhotos] = useState<File[]>([])
  const [photoFailure, setPhotoFailure] = useState<FailedCheckoutPhotos | null>(null)
  const requestKey = useRequestKey()

  const profile = useMemo(
    () => posProfileForDivision(branch?.division ?? 'salon_clinic'),
    [branch?.division],
  )

  const hotelBranchId = useMemo(
    () => branches.find((b) => b.division === 'hotel')?.id,
    [branches],
  )

  const isHotelWorkspace = branch?.division === 'hotel'
  const canChargeToRoom = Boolean(hotelBranchId)

  const chargeStayParam = searchParams.get('chargeStay')
  const [previousPaymentContext, setPreviousPaymentContext] = useState<{
    division: BusinessDivision | undefined
    canChargeToRoom: boolean
    chargeStayParam: string | null
  } | null>(null)

  if (
    !previousPaymentContext ||
    previousPaymentContext.division !== branch?.division ||
    previousPaymentContext.canChargeToRoom !== canChargeToRoom ||
    previousPaymentContext.chargeStayParam !== chargeStayParam
  ) {
    setPreviousPaymentContext({ division: branch?.division, canChargeToRoom, chargeStayParam })
    const pre = chargeStayParam
    if (pre) {
      setPaymentMethod('room_charge')
      setChargeStayId(pre)
    } else if (branch?.division) {
      const p = posProfileForDivision(branch.division)
      setPaymentMethod(p.defaultPayment === 'room_charge' && canChargeToRoom ? 'room_charge' : p.defaultPayment === 'room_charge' ? 'cash' : p.defaultPayment)
    }
  }

  const salonPosEnabled = Boolean(branch?.id) && branch?.division !== 'hotel'

  const chargeableQuery = useQuery({
    queryKey: ['chargeable-stays', hotelBranchId],
    queryFn: () => fetchChargeableStays(hotelBranchId!),
    enabled: Boolean(hotelBranchId) && branch?.division !== 'hotel',
  })

  const catalogQuery = useQuery({
    queryKey: ['catalog', branch?.id],
    queryFn: () => fetchCatalogItems(branch!.id),
    enabled: salonPosEnabled,
  })

  const customersQuery = useQuery({
    queryKey: ['customers', branch?.id],
    queryFn: () => fetchCustomers(branch!.id),
    enabled: salonPosEnabled,
  })

  const salesQuery = useQuery({
    queryKey: ['sales', branch?.id],
    queryFn: () => fetchRecentSales(branch!.id),
    enabled: salonPosEnabled,
  })

  const inventoryQuery = useQuery({
    queryKey: ['inventory', branch?.id],
    queryFn: () => fetchStockBalances(branch!.id),
    enabled: salonPosEnabled,
  })

  const summary = useMemo(() => posCartSummary(cart), [cart])
  const totalMinor = summary.valid ? summary.total : null

  const checkoutMutation = useMutation({
    mutationFn: async () => {
      if (!branch) throw new Error('No workspace')
      if (cart.length === 0) throw new Error('Cart is empty')
      if (photoFailure) throw new Error('Retry or dismiss the previous photo upload before posting another sale.')
      const lines = posCheckoutLines(cart)
      let saleId: string | null | undefined

      if (paymentMethod === 'room_charge') {
        if (!chargeStayId) throw new Error('Select a room to charge')
        const idempotencyKey = requestKey.get({ branch: branch.id, lines, chargeStayId, paymentMethod })
        const result = await chargeSaleToRoom({
          stayId: chargeStayId,
          sourceBranchId: branch.id,
          lines,
          idempotencyKey,
        })
        if (result.error) throw new Error(result.error)
        saleId = result.saleId
      } else {
        const resolved = resolvePayment(payment, totalMinor)
        if (resolved.error) throw new Error(resolved.error)
        if (payment.kind !== 'full' && !customerId) {
          throw new Error('Select a registered customer for an unpaid or partial sale.')
        }
        const input = {
          branchId: branch.id,
          customerId: customerId || null,
          lines,
          method: paymentMethod,
          amountMinor: payment.kind === 'full' ? null : resolved.amount,
          kind: resolved.kind,
          reference: payment.reference,
        }
        const result = await checkoutWithPayment({
          ...input,
          idempotencyKey: requestKey.get(input),
        })
        saleId = result.sale_id
      }
      requestKey.reset()
      setCart([])
      setPayment(defaultCheckoutPayment)
      setPhotos([])
      try {
        setPhotoFailure(await attachCheckoutPhotos(saleId, photos))
      } catch (e) {
        push(e instanceof Error ? e.message : 'Sale saved, but photos could not be uploaded.', 'danger')
      }
      return saleId
    },
    onSuccess: () => {
      push(
        paymentMethod === 'room_charge' ? 'Charged to guest folio' : 'Sale posted',
        'success',
      )
      void invalidateBilling(queryClient)
      void queryClient.invalidateQueries({ queryKey: ['chargeable-stays', hotelBranchId] })
      void queryClient.invalidateQueries({ queryKey: ['hotel-allocation', hotelBranchId] })
      if (paymentMethod === 'room_charge' && chargeStayId) {
        void queryClient.invalidateQueries({ queryKey: ['hotel-folio', chargeStayId] })
      }
    },
    onError: (err: Error) => push(err.message, 'danger'),
  })

  const shelfItems = useMemo(
    () => (catalogQuery.data?.data ?? []).filter((i) => !i.track_inventory),
    [catalogQuery.data?.data],
  )

  function addToCart(item: CatalogItemRow) {
    if (checkoutMutation.isPending) return
    setCart((prev) => addPosCartItem(prev, item))
  }

  if (branchLoading) return <LoadingState />
  if (!branch) {
    return <EmptyState title="No workspace" description="Select a branch to use POS." />
  }

  if (branch.division === 'hotel') {
    return <HotelPosCheckout />
  }

  const items = catalogQuery.data?.data ?? []
  const customers = customersQuery.data?.data ?? []
  const sales = salesQuery.data?.data ?? []
  const chargeable = chargeableQuery.data?.data ?? []

  const panelClass = cn(
    'space-y-4 rounded-[var(--ops-radius,10px)] p-4 sm:p-5',
    isHotelWorkspace
      ? 'hotel-ops-card hotel-ops-card-accent'
      : 'border border-[var(--ops-border,var(--color-border))] bg-[var(--ops-surface,white)]',
  )

  const sectionHeadingClass = cn(
    'text-xs font-semibold uppercase tracking-wide',
    isHotelWorkspace ? 'text-[var(--hotel-text-muted)]' : 'text-[var(--ops-text-muted,var(--color-text-muted))]',
  )

  return (
    <div className="space-y-5">
      <PosOperationsHeader
        profile={profile}
        branchName={branch.name}
        totalMinor={totalMinor}
        showAllocationLink={isHotelWorkspace}
      />
      <CheckoutPhotoNotice failure={photoFailure} onChange={setPhotoFailure} />

      <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <section className={panelClass}>
          <h2 className={sectionHeadingClass}>{profile.catalogHeading}</h2>
          {catalogQuery.isLoading ? (
            <LoadingState message="Loading items…" />
          ) : catalogQuery.data?.error ? (
            <ErrorState message={catalogQuery.data.error} />
          ) : (
            <ul className="space-y-2">
              {items.length === 0 ? (
                <li className="text-sm text-[var(--hotel-text-muted,var(--color-text-muted))]">
                  No items yet — add a service below or use Catalog.
                </li>
              ) : null}
              {shelfItems.map((item) => (
                <li
                  key={item.id}
                  className={cn(
                    'flex flex-col gap-2 rounded-lg border px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3',
                    isHotelWorkspace ? 'border-[var(--hotel-border)]' : 'border-[var(--ops-border,var(--color-border))]',
                  )}
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[var(--hotel-text,var(--ops-text))]">{item.name}</p>
                    <p className="text-xs text-[var(--hotel-text-muted,var(--color-text-muted))]">
                      {item.sku} · <span className="tabular-nums">{formatMinorUnits(item.unit_price_minor)}</span>
                      {item.item_type === 'service' && item.duration_minutes
                        ? ` · ${item.duration_minutes} min`
                        : ''}
                      {item.item_type === 'service' && item.bookable_online ? ' · Bookable online' : ''}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    className={cn(
                      'w-full shrink-0 sm:w-auto',
                      isHotelWorkspace &&
                        'border-[var(--hotel-primary)] text-[var(--hotel-primary)] hover:bg-[var(--hotel-primary)] hover:text-white',
                    )}
                    onClick={() => addToCart(item)}
                  >
                    Add
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <AddServiceForm
            compact
            onCreated={() => {
              void queryClient.invalidateQueries({ queryKey: ['catalog', branch?.id] })
            }}
          />
        </section>

        <section className={panelClass}>
          <h2 className={sectionHeadingClass}>{profile.cartHeading}</h2>
          {cart.length === 0 ? (
            <p className="text-sm text-[var(--hotel-text-muted,var(--color-text-muted))]">No lines yet.</p>
          ) : (
            <PosCartLineEditor
              cart={cart}
              onChange={setCart}
              disabled={checkoutMutation.isPending}
            />
          )}

          <PaymentMethodPicker
            isHotel={isHotelWorkspace}
            canChargeToRoom={canChargeToRoom}
            value={paymentMethod}
            onChange={setPaymentMethod}
          />

          {paymentMethod === 'room_charge' ? (
            isHotelWorkspace ? (
              <div className="space-y-2">
                <p className={sectionHeadingClass}>Charge to room</p>
                <ChargeableRoomPicker
                  stays={chargeable}
                  value={chargeStayId}
                  onChange={setChargeStayId}
                  loading={chargeableQuery.isLoading}
                />
                {chargeStayId ? (
                  <Link
                    to={`/internal/hotel/folio/${chargeStayId}`}
                    className="text-sm font-semibold text-[var(--hotel-primary)] underline-offset-2 hover:underline"
                  >
                    Open guest folio →
                  </Link>
                ) : null}
              </div>
            ) : (
              <Select
                label="In-house guest room"
                name="chargeStay"
                value={chargeStayId}
                onChange={(e) => setChargeStayId(e.target.value)}
                options={[
                  {
                    value: '',
                    label: chargeableQuery.isLoading ? 'Loading rooms…' : 'Select occupied room…',
                  },
                  ...chargeable.map((s) => ({
                    value: s.stay_id,
                    label: `${s.room_number} · ${s.guest_name} · ${formatMinorUnits(s.balance_minor)} folio`,
                  })),
                ]}
              />
            )
          ) : null}

          {paymentMethod !== 'room_charge' ? (
            <>
              <PaymentFields
                value={payment}
                onChange={setPayment}
                balance={totalMinor}
                allowUnpaid
                disabled={checkoutMutation.isPending}
              />
              <p className="text-sm text-[var(--color-text-muted)]">
                {customerId
                  ? `Customer: ${customers.find((c) => c.id === customerId)?.full_name ?? 'Selected customer'}`
                  : 'Walk-in sale. Select a customer in the client database to record an unpaid or partial sale.'}
              </p>
            </>
          ) : null}
          <PhotoPicker
            files={photos}
            onChange={setPhotos}
            disabled={checkoutMutation.isPending}
          />

          <Button
            type="button"
            className={cn(
              'w-full border-0',
              isHotelWorkspace &&
                '!bg-[var(--hotel-primary)] !text-white shadow-[var(--hotel-shadow)] hover:!bg-[var(--hotel-primary-mid)]',
              profile.theme === 'salon-ops' && '!bg-[var(--ops-primary)] hover:opacity-95',
            )}
            disabled={checkoutMutation.isPending || cart.length === 0 || !summary.valid}
            onClick={() => checkoutMutation.mutate()}
          >
            {checkoutMutation.isPending ? 'Posting…' : profile.checkoutLabel}
          </Button>
        </section>
      </div>

      <PosBookingsPanel branchId={branch.id} />

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={panelClass}>
          <h2 className={sectionHeadingClass}>Client database</h2>
          <PosClientsPanel
            customers={customers}
            loading={customersQuery.isLoading}
            selectedId={customerId}
            onSelect={setCustomerId}
          />
        </section>
        <section className={panelClass}>
          <h2 className={sectionHeadingClass}>Inventory (optional)</h2>
          <PosInventoryPanel
            catalog={items}
            balances={inventoryQuery.data?.data ?? []}
            loading={inventoryQuery.isLoading}
            onAdd={addToCart}
          />
        </section>
      </div>

      <Link
        to="/internal/pos/expenses"
        className={cn(
          'block rounded-[10px] border px-4 py-4 transition hover:shadow-sm',
          isHotelWorkspace
            ? 'hotel-ops-card border-[var(--hotel-primary)] bg-[var(--hotel-gold-light)]'
            : 'border-[var(--color-border)] bg-white',
        )}
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--hotel-primary,var(--color-primary))]">
          Business expenses
        </p>
        <p className="mt-1 text-sm text-[var(--hotel-text-muted,var(--color-text-muted))]">
          Full expense register for this branch — categories, history, and period totals tied to reports.
        </p>
        <span className="mt-2 inline-block text-sm font-semibold text-[var(--hotel-primary,var(--color-primary))]">
          Open POS expenses →
        </span>
      </Link>

      <section className={cn(panelClass, 'space-y-4')}>
        <h2 className="text-base font-semibold text-[var(--hotel-text,var(--ops-text))]">Recent sales</h2>
        <RecentSales
          branchId={branch.id}
          sales={sales}
          loading={salesQuery.isLoading}
          error={salesQuery.data?.error}
        />
      </section>
    </div>
  )
}

function PaymentMethodPicker({
  isHotel,
  canChargeToRoom,
  value,
  onChange,
}: {
  isHotel: boolean
  canChargeToRoom: boolean
  value: PaymentMethod
  onChange: (v: PaymentMethod) => void
}) {
  const methods: Array<{ id: PaymentMethod; label: string }> = [
    ...(canChargeToRoom ? [{ id: 'room_charge' as const, label: 'Charge to room' }] : []),
    { id: 'cash', label: 'Cash' },
    { id: 'card', label: 'Card' },
    { id: 'transfer', label: 'Transfer' },
    { id: 'other', label: 'Other' },
  ]

  return (
    <div className="space-y-2">
      <p
        className={cn(
          'text-xs font-semibold uppercase tracking-wide',
          isHotel ? 'text-[var(--hotel-text-muted)]' : 'text-[var(--ops-text-muted,var(--color-text-muted))]',
        )}
      >
        Payment
      </p>
      <div className="flex flex-wrap gap-0 rounded-[8px] border border-[var(--hotel-border,var(--ops-border,var(--color-border)))] bg-[var(--hotel-bg,var(--ops-bg,var(--color-ivory)))] p-0.5">
        {methods.map((m) => {
          const active = value === m.id
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onChange(m.id)}
              className={cn(
                'rounded-[6px] px-2.5 py-1.5 text-xs font-semibold transition-colors',
                active
                  ? 'bg-[var(--hotel-primary,var(--ops-primary))] text-white shadow-sm'
                  : 'text-[var(--hotel-text-muted,var(--color-text-muted))] hover:text-[var(--hotel-text,var(--ops-text))]',
              )}
            >
              {m.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}