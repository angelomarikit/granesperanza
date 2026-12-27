import type { CatalogItemRow } from '@/core/data/catalog'
import type { CartLine } from '@/core/data/sales'

export type PosCartLine = {
  catalog: CatalogItemRow
  quantity: number
  listPriceMinor: number
  unitPriceMinor: number
  lineDiscountMinor: number
  manualPriceInput: string
  discountInput: string
}

export function minorToInput(minor: number): string {
  return (minor / 100).toFixed(2)
}

/** Parse a nonnegative PHP amount with at most two decimal places. */
export function parsePosAmount(input: string): number | null {
  const value = input.trim()
  const plain = /^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{0,2})?$/.test(value)
  const fractionOnly = /^\.\d{1,2}$/.test(value)
  if (!plain && !fractionOnly) return null
  const [whole = '', fraction = ''] = value.replace(/,/g, '').split('.')
  const minor = Number(whole || '0') * 100 + Number(fraction.padEnd(2, '0'))
  return Number.isSafeInteger(minor) ? minor : null
}

export function addPosCartItem(cart: PosCartLine[], item: CatalogItemRow): PosCartLine[] {
  if (cart.some((line) => line.catalog.id === item.id)) {
    return cart.map((line) =>
      line.catalog.id === item.id ? { ...line, quantity: line.quantity + 1 } : line,
    )
  }
  return [
    ...cart,
    {
      catalog: item,
      quantity: 1,
      listPriceMinor: item.unit_price_minor,
      unitPriceMinor: item.unit_price_minor,
      lineDiscountMinor: 0,
      manualPriceInput: minorToInput(item.unit_price_minor),
      discountInput: '0.00',
    },
  ]
}

export function adjustPosCartQuantity(
  cart: PosCartLine[],
  id: string,
  delta: number,
): PosCartLine[] {
  return cart
    .map((line) =>
      line.catalog.id === id ? { ...line, quantity: line.quantity + delta } : line,
    )
    .filter((line) => line.quantity > 0)
}

export function setPosCartPrice(
  line: PosCartLine,
  field: 'manualPriceInput' | 'discountInput',
  value: string,
): PosCartLine {
  const parsed = parsePosAmount(value)
  if (field === 'manualPriceInput') {
    return { ...line, manualPriceInput: value, unitPriceMinor: parsed ?? 0 }
  }
  return { ...line, discountInput: value, lineDiscountMinor: parsed ?? 0 }
}

export function posLinePricing(line: PosCartLine) {
  const price = parsePosAmount(line.manualPriceInput)
  const discount =
    line.discountInput.trim() === '' ? 0 : parsePosAmount(line.discountInput)
  const amountError = 'Enter a nonnegative amount with up to 2 decimal places.'

  let priceError: string | undefined
  let discountError: string | undefined

  if (price === null) priceError = amountError
  if (discount === null) discountError = amountError

  const gross = price === null ? null : price * line.quantity
  if (gross !== null && !Number.isSafeInteger(gross)) {
    priceError = 'The line amount is too large.'
  }
  if (
    gross !== null &&
    discount !== null &&
    Number.isSafeInteger(gross) &&
    discount > gross
  ) {
    discountError = 'Discount cannot exceed the price multiplied by the quantity.'
  }

  const total =
    priceError || discountError || gross === null || discount === null
      ? null
      : gross - discount

  return { priceError, discountError, gross, discount, total }
}

export function posCartSummary(cart: PosCartLine[]) {
  let subtotal = 0
  let discount = 0
  let total = 0
  let valid = true
  for (const line of cart) {
    const pricing = posLinePricing(line)
    if (pricing.total === null || pricing.gross === null || pricing.discount === null) {
      valid = false
      continue
    }
    subtotal += pricing.gross
    discount += pricing.discount
    total += pricing.total
  }
  if (!Number.isSafeInteger(subtotal)) valid = false
  return { subtotal, discount, total, valid }
}

export function posCheckoutLines(cart: PosCartLine[]): CartLine[] {
  if (!posCartSummary(cart).valid) {
    throw new Error('Correct the invalid prices or discounts before checkout.')
  }
  return cart.map((line) => {
    const price = parsePosAmount(line.manualPriceInput)!
    const discount =
      line.discountInput.trim() === '' ? 0 : parsePosAmount(line.discountInput)!
    return {
      catalog_item_id: line.catalog.id,
      quantity: line.quantity,
      // Send the price the cashier confirmed so the posted sale matches the cart.
      unit_price_minor_override: price,
      line_discount_minor: discount,
    }
  })
}
