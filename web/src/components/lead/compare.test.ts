import { describe, expect, it } from 'vitest'
import { compareStat } from './compare'

const format = (value: number) => `$${value}`

describe('compareStat', () => {
  it('names the earlier figure and says which way it went', () => {
    expect(compareStat({ value: 110, previous: 100, label: '2025', format })).toEqual({
      trend: { value: 10, isPositive: true },
      note: '2025: $100',
    })
  })

  it('reads a rise in costs as bad', () => {
    expect(compareStat({ value: 110, previous: 100, label: '2025', format, isLowerBetter: true }).trend?.isPositive).toBe(false)
  })

  it.each([0, null, undefined])('says nothing without an earlier figure (%s)', (previous) => {
    expect(compareStat({ value: 110, previous, label: '2025', format })).toEqual({})
  })
})
