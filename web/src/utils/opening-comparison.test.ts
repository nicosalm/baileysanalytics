import { describe, expect, it } from 'vitest'
import { openingComparison } from './comparison'

const season = { id: 's', name: 'Peak Season', startMonth: 4, startDay: 25, endMonth: 11, endDay: 3, isActive: true } as never
const range = { from: '2026-04-25', to: '2026-11-03' }

describe('openingComparison', () => {
  it('opens on the same season a year earlier', () => {
    expect(openingComparison(range, season, '2024-06-01')).toEqual({
      range: { from: '2025-04-25', to: '2025-11-03' },
      label: 'Peak Season 2025',
    })
  })

  it('names the year when there is no season', () => {
    expect(openingComparison({ from: '2026-01-01', to: '2026-12-23' }, undefined, '2025-03-01')?.label).toBe('2025')
  })

  it('opens without one for an account with no bookings from then', () => {
    expect(openingComparison(range, season, '2026-02-01')).toBeNull()
    expect(openingComparison(range, season, null)).toBeNull()
  })
})
