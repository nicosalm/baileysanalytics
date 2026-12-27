import { describe, expect, it } from 'vitest'
import type { GuestListItem } from '@/types/api'
import { filterGuests, type GuestFilters } from './filter-guests'

const guest = (name: string, periodSpent: number, bookingCount = 1, firstVisit = '2026-06-01') =>
  ({
    id: name,
    name,
    email: `${name.toLowerCase()}@email.com`,
    periodSpent,
    bookingCount,
    firstVisit,
    isRepeat: bookingCount > 1,
  }) as GuestListItem

const guests = [
  guest('Ana', 5000, 4, '2023-07-01'),
  guest('Ben', 4000, 2, '2025-07-01'),
  guest('Cara', 900),
  guest('Dan', 800),
  guest('Eve', 700),
]
const names = (filters: Partial<GuestFilters>) =>
  filterGuests(guests, { kind: 'all', stays: 'any', search: '', from: '2026-04-25', ...filters }).map(({ name }) => name)

describe('filterGuests', () => {
  it('keeps repeat guests, or those whose first visit is in the dates', () => {
    expect(names({ kind: 'repeat' })).toEqual(['Ana', 'Ben'])
    expect(names({ kind: 'new' })).toEqual(['Cara', 'Dan', 'Eve'])
  })

  it('filters by the number of stays', () => {
    expect(names({ stays: '1' })).toEqual(['Cara', 'Dan', 'Eve'])
    expect(names({ stays: '2-3' })).toEqual(['Ben'])
    expect(names({ stays: '4+' })).toEqual(['Ana'])
  })

  it('finds a guest by name or email', () => {
    expect(names({ search: ' cara ' })).toEqual(['Cara'])
    expect(names({ search: 'dan@' })).toEqual(['Dan'])
  })

  it('does not count a searched guest as a top spender', () => {
    expect(names({ kind: 'top' })).toEqual(['Ana', 'Ben'])
    expect(names({ kind: 'top', search: 'eve' })).toEqual([])
  })
})
