import type { PacingMonthSummary } from '@/hooks/use-api'

export interface PacingTotals {
  nights: number
  revenue: number
  available: number
}

// portfolio totals across the pacing window for one point in time
export function sumBuckets(months: PacingMonthSummary[], key: 'current' | 'priorAtThisPoint'): PacingTotals {
  const sum = (pick: (m: PacingMonthSummary) => number) => months.reduce((total, m) => total + pick(m), 0)
  return {
    nights: sum((m) => m[key].bookedNights),
    revenue: sum((m) => m[key].revenue),
    available: sum((m) => (key === 'current' ? m.totalAvailableNights : m.priorAvailableNights)),
  }
}

export const hasPriorYear = (months: PacingMonthSummary[]) =>
  months.some((m) => m.priorFinal.bookedNights > 0 || m.priorAtThisPoint.bookedNights > 0)

export const pctChange = (current: number, prior: number): number | null => (prior > 0 ? ((current - prior) / prior) * 100 : null)

export type PaceTone = 'ahead' | 'behind' | 'neutral'

// a gap smaller than this share of sellable nights is a booking or two, too little to call a trend
const NOTABLE_GAP = 0.02

export function paceTone(nights: number, priorNights: number, available: number): PaceTone {
  const gap = nights - priorNights
  if (available <= 0 || Math.abs(gap) / available < NOTABLE_GAP) return 'neutral'
  return gap > 0 ? 'ahead' : 'behind'
}

export const formatNights = (nights: number) => `${nights.toLocaleString()} ${nights === 1 ? 'night' : 'nights'}`

// compares with the same date last year, so it says ahead or behind rather than more or fewer
export function describeGap(nights: number, priorNights: number): string {
  const gap = nights - priorNights
  if (gap === 0) return 'Even with last year'
  return `${Math.abs(gap).toLocaleString()} ${gap > 0 ? 'ahead of' : 'behind'} last year`
}

export function paceHeadline(now: PacingTotals, then: PacingTotals): string {
  if (now.nights === then.nights) return 'Level with this time last year'
  return `${now.nights > then.nights ? 'Ahead of' : 'Behind'} this time last year`
}

// months with nothing booked in either year say nothing on their own, so they share one line
export function splitQuietMonths(months: PacingMonthSummary[]) {
  const isQuiet = (m: PacingMonthSummary) => m.current.bookedNights === 0 && m.priorAtThisPoint.bookedNights === 0
  return { active: months.filter((m) => !isQuiet(m)), quiet: months.filter(isQuiet) }
}

// "Apr, Sep and Oct"
export function joinMonthNames(months: PacingMonthSummary[]): string {
  const names = months.map((m) => m.label.split(' ')[0])
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : (names[0] ?? '')
}
