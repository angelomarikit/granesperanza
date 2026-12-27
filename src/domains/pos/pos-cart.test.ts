import { describe, expect, it } from 'vitest'

import type { CatalogItemRow } from '@/core/data/catalog'
import {
  addPosCartItem,
  adjustPosCartQuantity,
  parsePosAmount,
  posCartSummary,
  posCheckoutLines,
  posLinePricing,
  setPosCartPrice,
} from '@/domains/pos/pos-cart'

const item: CatalogItemRow = {
  id: 'item-1',
  sku: 'SKU-1',
  name: 'Service',
  item_type: 'service',
  unit_price_minor: 50025,
  track_inventory: false,
  is_active: true,
}

describe('POS cart pricing', () => {
  it('parses PHP amounts into exact centavos', () => {
    expect(parsePosAmount('0')).toBe(0)
    expect(parsePosAmount('1,234.50')).toBe(123450)
    expect(parsePosAmount('0.29')).toBe(29)
    expect(parsePosAmount('.5')).toBe(50)
    expect(parsePosAmount('12.')).toBe(1200)
    for (const value of ['', '-1', 'abc', '1.234', '1e3', '1,23', 'Infinity', '99999999999999999']) {
      expect(parsePosAmount(value), value).toBeNull()
    }
  })

  it('defaults to the list price and preserves edits when adding the same item', () => {
    let cart = addPosCartItem([], item)
    expect(cart[0]).toMatchObject({
      quantity: 1,
      listPriceMinor: 50025,
      unitPriceMinor: 50025,
      lineDiscountMinor: 0,
      manualPriceInput: '500.25',
    })
    cart = [setPosCartPrice(cart[0]!, 'manualPriceInput', '400')]
    cart = addPosCartItem(cart, item)
    cart = [setPosCartPrice(cart[0]!, 'discountInput', '25.50')]
    expect(posCartSummary(cart)).toEqual({
      subtotal: 80000,
      discount: 2550,
      total: 77450,
      valid: true,
    })
    expect(posCheckoutLines(cart)).toEqual([
      {
        catalog_item_id: 'item-1',
        quantity: 2,
        unit_price_minor_override: 40000,
        line_discount_minor: 2550,
      },
    ])
    expect(item.unit_price_minor).toBe(50025)
  })

  it('allows zero prices, full discounts, and empty discounts', () => {
    const line = addPosCartItem([], item)[0]!
    expect(posLinePricing(setPosCartPrice(line, 'manualPriceInput', '0')).total).toBe(0)
    expect(posLinePricing(setPosCartPrice(line, 'discountInput', '500.25')).total).toBe(0)
    expect(posLinePricing(setPosCartPrice(line, 'discountInput', '')).total).toBe(50025)
  })

  it('blocks checkout when a quantity change makes the discount too large', () => {
    let cart = addPosCartItem(addPosCartItem([], item), item)
    cart = [setPosCartPrice(cart[0]!, 'discountInput', '600')]
    expect(posCartSummary(cart).valid).toBe(true)
    cart = adjustPosCartQuantity(cart, item.id, -1)
    expect(posCartSummary(cart).valid).toBe(false)
    expect(() => posCheckoutLines(cart)).toThrow('Correct the invalid prices')
    expect(adjustPosCartQuantity(cart, item.id, -1)).toEqual([])
  })

  it('rejects negative and empty manual prices', () => {
    const line = addPosCartItem([], item)[0]!
    expect(posLinePricing(setPosCartPrice(line, 'manualPriceInput', '')).priceError).toBeTruthy()
    expect(posLinePricing(setPosCartPrice(line, 'discountInput', '-1')).discountError).toBeTruthy()
  })
})
