import { describe, expect, it } from 'vitest'
import type { PacingBucket, PacingMonthSummary } from '@/hooks/use-api'
import { describeGap, joinMonthNames, paceHeadline, paceTone, splitQuietMonths, sumBuckets } from './summary'

const bucket = (bookedNights: number): PacingBucket => ({
  bookedNights,
  revenue: bookedNights * 100,
  occupancy: bookedNights / 100,
  adr: 100,
  revpar: 0,
})
const month = (label: string, now: number, then: number): PacingMonthSummary => ({
  month: label,
  label,
  daysInMonth: 30,
  totalAvailableNights: 100,
  priorAvailableNights: 100,
  current: bucket(now),
  priorAtThisPoint: bucket(then),
  priorFinal: bucket(80),
  paceDelta: now - then,
})

describe('booking pace summary', () => {
  it('words the gap in nights', () => {
    expect(describeGap(12, 4)).toBe('8 ahead of last year')
    expect(describeGap(2, 4)).toBe('2 behind last year')
    expect(describeGap(4, 4)).toBe('Even with last year')
  })

  it('leaves a gap of a booking or two uncolored', () => {
    expect(paceTone(2, 4, 186)).toBe('neutral')
    expect(paceTone(44, 38, 180)).toBe('ahead')
    expect(paceTone(0, 4, 31)).toBe('behind')
    expect(paceTone(5, 0, 0)).toBe('neutral')
  })

  it('takes the headline from the whole window, not the worst month', () => {
    const months = [month('May', 2, 4), month('Jun', 44, 38)]
    expect(paceHeadline(sumBuckets(months, 'current'), sumBuckets(months, 'priorAtThisPoint'))).toBe('Ahead of this time last year')
  })

  it('groups only the months empty in both years', () => {
    const { active, quiet } = splitQuietMonths([month('Apr', 0, 0), month('May', 0, 3), month('Jun', 5, 0)])
    expect(active.map((m) => m.label)).toEqual(['May', 'Jun'])
    expect(quiet.map((m) => m.label)).toEqual(['Apr'])
  })

  it('joins month names without the year', () => {
    expect(joinMonthNames([month('Apr 2027', 0, 0)])).toBe('Apr')
    expect(joinMonthNames([month('Apr 2027', 0, 0), month('Sep 2027', 0, 0), month('Oct 2027', 0, 0)])).toBe('Apr, Sep and Oct')
  })
})
