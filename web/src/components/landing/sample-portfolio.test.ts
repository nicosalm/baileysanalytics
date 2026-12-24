import { describe, expect, it } from 'vitest'
import { PROPERTIES, summarize } from './sample-portfolio'

describe('sample portfolio', () => {
  it('adds up to the demo account', () => {
    const all = summarize(PROPERTIES)
    expect(Math.round(all.revenue / 100)).toBe(3563)
    expect(all.occupancy.toFixed(1)).toBe('50.8')
    expect(all.operatingProfit).toBe(274_200)
  })

  it('divides one property by its own nights, not the portfolio’s', () => {
    expect(summarize([PROPERTIES[0]]).occupancy.toFixed(1)).toBe('59.6')
  })
})
