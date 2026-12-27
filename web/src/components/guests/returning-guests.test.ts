import { describe, expect, it } from 'vitest'
import { findReturningGuests, type SameDatesStay } from './returning-guests'

const stay = (guestId: string | undefined, guestName: string) => ({ id: `${guestId}-${guestName}`, guestId, guestName }) as SameDatesStay
const year = (value: number, ...bookings: SameDatesStay[]) => ({ year: value, bookings, totalRevenue: 0 })

describe('findReturningGuests', () => {
  it('names guests who stayed in more than one year, most years first', () => {
    const found = findReturningGuests([
      year(2026, stay('1', 'Betty Sanchez'), stay('2', 'Al Kim'), stay('3', 'Zoe Park')),
      year(2025, stay('1', 'Betty Sanchez'), stay('3', 'Zoe Park')),
      year(2024, stay('3', 'Zoe Park')),
    ])
    expect(found.map(({ name, years }) => [name, years])).toEqual([
      ['Zoe Park', [2024, 2025, 2026]],
      ['Betty Sanchez', [2025, 2026]],
    ])
  })

  it('counts two stays in one year once', () => {
    expect(findReturningGuests([year(2026, stay('1', 'Betty Sanchez'), stay('1', 'Betty Sanchez'))])).toEqual([])
  })

  it('keeps apart two guests with the same name, and falls back to the name without an id', () => {
    expect(findReturningGuests([year(2026, stay('1', 'John Smith')), year(2025, stay('2', 'John Smith'))])).toEqual([])
    expect(findReturningGuests([year(2026, stay(undefined, 'Al Kim')), year(2025, stay(undefined, 'Al Kim'))])).toHaveLength(1)
  })
})
