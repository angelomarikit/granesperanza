import { describe, expect, it } from 'vitest'

import { filterCustomers, type CustomerRow } from './customers'

const customers: CustomerRow[] = [
  {
    id: '1',
    full_name: 'Ana Reyes',
    email: 'Ana.Reyes@Example.test',
    phone: '+63 917 111 2222',
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    id: '2',
    full_name: 'Ben Cruz',
    email: null,
    phone: '09183334444',
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    id: '3',
    full_name: 'Carla (Sales), Jr.',
    email: 'carla_test@example.test',
    phone: null,
    created_at: '2026-01-01T00:00:00Z',
  },
]

describe('filterCustomers', () => {
  it.each([
    ['  ANA  ', ['1']],
    ['reyes@example', ['1']],
    ['+63 917', ['1']],
    ['0918333', ['2']],
    ['example.test', ['1', '3']],
    ['(Sales),', ['3']],
    ['_', ['3']],
    ['%', []],
    ['no match', []],
  ])('matches %j against name, email, or phone', (search, ids) => {
    expect(filterCustomers(customers, search).map((c) => c.id)).toEqual(ids)
  })

  it('returns all customers for an empty or whitespace-only search', () => {
    expect(filterCustomers(customers, '')).toEqual(customers)
    expect(filterCustomers(customers, '   ')).toEqual(customers)
    expect(filterCustomers([], 'ana')).toEqual([])
  })
})