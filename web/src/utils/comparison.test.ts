import { describe, expect, it } from 'vitest'
import { getComparedDates, getComparison, nameComparison, readChoice, startLabel, writeChoice, type ComparisonChoice } from './comparison'

const season = { id: 's', name: 'Peak Season', startMonth: 4, startDay: 25, endMonth: 11, endDay: 3, isActive: true } as never
const range = { from: '2026-04-25', to: '2026-11-03' }
const last30 = { from: '2026-11-28', to: '2026-12-27' }
const yearEarlier: ComparisonChoice = { type: 'years', years: 1 }
const days = ({ from, to }: { from: string; to: string }) => (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1

describe('getComparedDates', () => {
  it('takes the same dates a year earlier, in or out of season', () => {
    expect(getComparedDates(last30, yearEarlier)).toEqual({ from: '2025-11-28', to: '2025-12-27' })
    expect(getComparedDates(range, { type: 'years', years: 2 })).toEqual({ from: '2024-04-25', to: '2024-11-03' })
  })

  it('compares as many days as were chosen', () => {
    for (const choice of [yearEarlier, { type: 'previous' }] as const) {
      expect(days(getComparedDates(last30, choice)!)).toBe(30)
    }
    expect(getComparedDates(last30, { type: 'previous' })).toEqual({ from: '2026-10-29', to: '2026-11-27' })
  })
})

describe('nameComparison', () => {
  it('uses the season name only when the whole season is chosen', () => {
    expect(nameComparison(range, yearEarlier, season)).toBe('Peak Season 2025')
    expect(nameComparison(last30, yearEarlier, season)).toBe('the same dates in 2025')
    expect(nameComparison({ from: '2026-04-25', to: '2026-08-01' }, yearEarlier, season)).toBe('the same dates in 2025')
  })

  it('names a whole year, and does not name one year for dates that cross into the next', () => {
    expect(nameComparison({ from: '2026-01-01', to: '2026-12-31' }, yearEarlier)).toBe('2025')
    const acrossYears = { from: '2026-12-12', to: '2027-01-10' }
    expect(nameComparison(acrossYears, yearEarlier)).toBe('the same dates a year earlier')
    expect(nameComparison(acrossYears, { type: 'years', years: 2 })).toBe('the same dates 2 years earlier')
  })

  it('reads as a line of its own too', () => {
    expect(startLabel('the same dates in 2025')).toBe('Same dates in 2025')
    expect(startLabel('Peak Season 2025')).toBe('Peak Season 2025')
  })
})

describe('getComparison', () => {
  const context = { season, earliestBooking: '2024-06-01', today: '2026-12-27' }

  it('opens on a year earlier', () => {
    expect(getComparison(range, null, context)).toEqual({
      range: { from: '2025-04-25', to: '2025-11-03' },
      label: 'Peak Season 2025',
      isUnfinished: false,
    })
  })

  it('opens without one for an account with no bookings from then, unless it was chosen', () => {
    expect(getComparison(range, null, { ...context, earliestBooking: '2026-02-01' })).toBeNull()
    expect(getComparison(range, null, { ...context, earliestBooking: null })).toBeNull()
    expect(getComparison(range, yearEarlier, { ...context, earliestBooking: '2026-02-01' })?.label).toBe('Peak Season 2025')
  })

  it('compares nothing when that is the choice', () => {
    expect(getComparison(range, { type: 'none' }, context)).toBeNull()
  })

  it('knows when the chosen dates are not over', () => {
    expect(getComparison({ from: '2027-04-25', to: '2027-11-03' }, null, context)?.isUnfinished).toBe(true)
    expect(getComparison(last30, null, context)?.isUnfinished).toBe(false)
  })
})

describe('the comparison in the URL', () => {
  it('comes back as it was written', () => {
    const choices: ComparisonChoice[] = [
      { type: 'none' },
      { type: 'previous' },
      { type: 'years', years: 2 },
      { type: 'custom', range: { from: '2025-06-01', to: '2025-06-30' } },
    ]
    for (const choice of choices) expect(readChoice(writeChoice(choice))).toEqual(choice)
  })

  it('ignores anything else', () => {
    for (const param of [null, '', '9y', 'yes', '2025-06-30_2025-06-01', '2025-06-01_']) expect(readChoice(param)).toBeNull()
  })
})
