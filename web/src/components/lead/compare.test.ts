import { describe, expect, it } from 'vitest'
import { compareStat } from './compare'

const format = (value: number) => `$${value}`
const comparison = { range: { from: '2025-01-01', to: '2025-12-31' }, label: '2025', isUnfinished: false }

describe('compareStat', () => {
  it('names the earlier figure and says which way it went', () => {
    expect(compareStat({ value: 110, previous: 100, comparison, format })).toEqual({
      trend: { value: 10, isPositive: true, isNeutral: false },
      note: '2025: $100',
    })
  })

  it('starts the line with a capital', () => {
    const sameDates = { ...comparison, label: 'the same dates in 2025' }
    expect(compareStat({ value: 110, previous: 100, comparison: sameDates, format }).note).toBe('Same dates in 2025: $100')
  })

  it('reads a rise in costs as bad', () => {
    expect(compareStat({ value: 110, previous: 100, comparison, format, isLowerBetter: true }).trend?.isPositive).toBe(false)
  })

  it('gives the earlier figure without a judgment while the dates are not over', () => {
    expect(compareStat({ value: 10, previous: 100, comparison: { ...comparison, isUnfinished: true }, format })).toEqual({
      note: '2025: $100',
    })
  })

  it.each([0, null, undefined])('says nothing without an earlier figure (%s)', (previous) => {
    expect(compareStat({ value: 110, previous, comparison, format })).toEqual({})
  })

  it('says nothing without a comparison', () => {
    expect(compareStat({ value: 110, previous: 100, comparison: null, format })).toEqual({})
  })
})
