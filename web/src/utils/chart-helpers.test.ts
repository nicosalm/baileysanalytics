import { describe, expect, it } from 'vitest'
import { detectGranularity, formatDateLabels, moneyAxis } from './chart-helpers'

describe('detectGranularity', () => {
  it('reads it from the first two dates', () => {
    expect(detectGranularity(['2026-05', '2026-06'])).toBe('Monthly')
    expect(detectGranularity(['2026-05-03', '2026-05-10'])).toBe('Weekly')
    expect(detectGranularity(['2026-05-03', '2026-05-04'])).toBe('Daily')
  })

  it('treats a single date as a day', () => {
    expect(detectGranularity(['2026-07-04'])).toBe('Daily')
    expect(detectGranularity([])).toBe('Monthly')
  })
})

describe('formatDateLabels', () => {
  it('leaves out a year that every month shares, whichever year it is', () => {
    expect(formatDateLabels(['2025-05', '2025-06'])).toEqual(['May', 'Jun'])
    expect(formatDateLabels(['2026-05', '2026-06'])).toEqual(['May', 'Jun'])
  })

  it('keeps the year when the months span two', () => {
    expect(formatDateLabels(['2025-12', '2026-01'])).toEqual(['Dec 2025', 'Jan 2026'])
  })

  it('writes days and weeks as dates', () => {
    expect(formatDateLabels(['2026-07-04', '2026-07-05'])).toEqual(['Jul 4', 'Jul 5'])
  })
})

describe('moneyAxis', () => {
  it('stops at the first round amount above the largest value', () => {
    expect(moneyAxis([88_599, 72_700]).ticks).toEqual([0, 25_000, 50_000, 75_000, 100_000])
    expect(moneyAxis([340]).ticks).toEqual([0, 100, 200, 300, 400])
  })

  it('lets a small loss dip under zero without a step of its own', () => {
    const { ticks, domain } = moneyAxis([88_599, -3_000])
    expect(ticks[0]).toBe(0)
    expect(domain[0]).toBeLessThan(-3_000)
  })

  it('gives a loss larger than the revenue a few steps, not dozens', () => {
    const { ticks, domain } = moneyAxis([400, -9_000])
    expect(domain[0]).toBeLessThanOrEqual(-9_000)
    expect(domain[1]).toBeGreaterThanOrEqual(400)
    expect(ticks.length).toBeLessThanOrEqual(6)
  })

  it('still draws a scale when everything is zero', () => {
    const { ticks } = moneyAxis([0, 0])
    expect(ticks[0]).toBe(0)
    expect(ticks[ticks.length - 1]).toBeGreaterThan(0)
  })
})
