import { parseISO } from 'date-fns'
import { MS_PER_DAY } from '@baileys/constants'

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())
const daysInclusive = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / MS_PER_DAY) + 1

// open nights that can still be sold. when the dates have partly passed, the open nights are
// assumed to be spread evenly, because the API reports them for the whole range
export function getOpenNightsLeft(openNights: number, range: { from: string; to: string }, now = new Date()): number {
  const from = parseISO(range.from)
  const to = parseISO(range.to)
  const today = startOfDay(now)
  if (to < today || openNights <= 0) return 0
  const daysLeft = daysInclusive(from < today ? today : from, to)
  return Math.round(openNights * (daysLeft / daysInclusive(from, to)))
}
