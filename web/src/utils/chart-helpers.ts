import type { MouseHandlerDataParam } from 'recharts'
import { formatCompactCurrency } from './formatters'
import { differenceInDays, parseISO } from 'date-fns'

// axis ticks fall on round numbers, so $75.0k reads as $75k
export const formatMoneyTick = (value: number) => formatCompactCurrency(value).replace(/\.0(?=[kM]$)/, '')

export type DateGranularity = 'Daily' | 'Weekly' | 'Monthly'

// for titles, as in "Tax by month"
export const GRANULARITY_WORD: Record<DateGranularity, string> = { Daily: 'day', Weekly: 'week', Monthly: 'month' }

const DAYS_IN_WEEK = 7

// how far apart the dates of a chart are. the server writes a month as YYYY-MM, and a week or a day as its first date
export const detectGranularity = (dates: string[]): DateGranularity => {
  const [first, second] = dates
  if (!first || first.length === 'YYYY-MM'.length) return 'Monthly'
  return second && differenceInDays(parseISO(second), parseISO(first)) === DAYS_IN_WEEK ? 'Weekly' : 'Daily'
}

export function formatChartDate(dateStr: string): string {
  if (!dateStr) return dateStr

  // Check if it's a daily format (YYYY-MM-DD)
  if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
    // Parse as local date to avoid timezone shifts
    const [year, month, day] = dateStr.split('-')
    const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day, 10))
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  // Check if it's a monthly format (YYYY-MM)
  if (dateStr.match(/^\d{4}-\d{2}$/)) {
    const [year, month] = dateStr.split('-')
    const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1)
    return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
  }

  // Return as-is if already formatted or unrecognized
  return dateStr
}

// labels for a run of dates; the year is left out when they all share it
export const formatDateLabels = (dates: string[]): string[] => {
  const isOneYear = new Set(dates.map((date) => date.slice(0, 4))).size <= 1
  return dates.map((date) => {
    const label = formatChartDate(date)
    return isOneYear && /^\d{4}-\d{2}$/.test(date) ? label.slice(0, 3) : label
  })
}

// up to a year of months shows every label that fits. a longer run is labeled at an even step
const MAX_FREE_LABELS = 12
export const labelInterval = (count: number) => (count > MAX_FREE_LABELS ? 'equidistantPreserveStart' : 'preserveEnd')

const AXIS_STEPS = [1, 2, 2.5, 5, 10]
const AXIS_INTERVALS = 4
// an axis below this would label cents
const SMALLEST_AMOUNT = 100

// round amounts that hold every value. a small loss dips under the zero line instead of adding a whole empty step
export const moneyAxis = (values: number[]) => {
  const max = Math.max(...values, 0)
  const min = Math.min(...values, 0)
  const rough = Math.max(max, -min, SMALLEST_AMOUNT) / AXIS_INTERVALS
  const size = 10 ** Math.floor(Math.log10(rough))
  const step = size * (AXIS_STEPS.find((n) => n * size >= rough) ?? 10)
  const isSmallLoss = min < 0 && -min < step / 2
  const first = isSmallLoss ? 0 : Math.floor(min / step)
  const last = Math.max(Math.ceil(max / step), 1)
  const ticks = Array.from({ length: last - first + 1 }, (_, i) => (first + i) * step)
  return { ticks, domain: [isSmallLoss ? min * 1.5 : first * step, last * step] as [number, number] }
}

// the row under the pointer when a chart is clicked
export const clickedRow = <T>(rows: T[], event: MouseHandlerDataParam): T | undefined =>
  event?.activeTooltipIndex == null ? undefined : rows[Number(event.activeTooltipIndex)]
