import { describe, expect, it } from 'vitest'
import { splitGuestSpend } from './guest-spend'

const CHARGES = {
  grossRevenue: 1090,
  guestFees: 60,
  taxes: 100,
  fees: 0,
  cleaningAndLinens: 150,
  petFees: 40,
  creditCardFees: 0,
  otherSurcharges: 0,
}

describe('splitGuestSpend', () => {
  it.each([-100, 100])('adds up to the total when the discount arrives as %i', (discounts) => {
    const { segments, discount, total } = splitGuestSpend({ ...CHARGES, discounts })
    const sum = segments.reduce((acc, segment) => acc + segment.value, 0)
    expect(segments[0]).toMatchObject({ name: 'Rent', value: 900 })
    expect(sum - discount).toBe(total)
    expect(total).toBe(1150)
  })

  it('leaves out rows without an amount', () => {
    const names = splitGuestSpend({ ...CHARGES, discounts: 0 }).segments.map((segment) => segment.name)
    expect(names).toEqual(['Rent', 'Cleaning and linens', 'Taxes', 'Guest fees (estimate)', 'Pet fees'])
  })
})
