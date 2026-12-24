import { describe, expect, it } from 'vitest'
import { isWholeMonth } from './whole-months'

describe('isWholeMonth', () => {
  const season = { from: '2026-04-25', to: '2026-11-03' }

  it('leaves out months the range only touches', () => {
    expect(isWholeMonth('2026-04', season)).toBe(false)
    expect(isWholeMonth('2026-11', season)).toBe(false)
  })

  it('keeps months the range covers, from a month or a date', () => {
    expect(isWholeMonth('2026-05', season)).toBe(true)
    expect(isWholeMonth('2026-10-01', season)).toBe(true)
  })

  it('needs the last day, including in a leap year', () => {
    expect(isWholeMonth('2028-02', { from: '2028-02-01', to: '2028-02-28' })).toBe(false)
    expect(isWholeMonth('2028-02', { from: '2028-02-01', to: '2028-02-29' })).toBe(true)
  })
})
