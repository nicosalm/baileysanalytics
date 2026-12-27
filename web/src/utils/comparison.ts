import { differenceInDays, formatDateISO, parseDate, subDays, subYears } from '@baileys/utils'
import type { DateRange } from '@/types/dashboard'
import type { Season } from '@/types/season'
import { formatStay } from './formatters'
import { isValidDateString } from './validation'

export type ComparisonChoice =
  | { type: 'none' }
  | { type: 'previous' }
  | { type: 'years'; years: number }
  | { type: 'custom'; range: DateRange }

export interface Comparison {
  range: DateRange
  // what the dates are called inside a sentence: "Peak Season 2025", or "the same dates in 2025"
  label: string
  // the chosen dates aren't over, so a rise or a fall says nothing yet
  isUnfinished: boolean
}

export const MAX_YEARS_BACK = 3

const A_YEAR_EARLIER: ComparisonChoice = { type: 'years', years: 1 }

// the dates a choice stands for. they always run for as many days as the dates they are compared with,
// unless the owner picked them by hand
export const getComparedDates = ({ from, to }: DateRange, choice: ComparisonChoice): DateRange | null => {
  const [start, end] = [parseDate(from), parseDate(to)]
  switch (choice.type) {
    case 'none':
      return null
    case 'previous': {
      const lastDay = subDays(start, 1)
      return { from: formatDateISO(subDays(lastDay, differenceInDays(end, start))), to: formatDateISO(lastDay) }
    }
    case 'years':
      return { from: formatDateISO(subYears(start, choice.years)), to: formatDateISO(subYears(end, choice.years)) }
    case 'custom':
      return choice.range
  }
}

const twoDigits = (value: number) => String(value).padStart(2, '0')
const isOn = (date: string, month: number, day: number) => date.slice(5) === `${twoDigits(month)}-${twoDigits(day)}`

const isWholeSeason = ({ from, to }: DateRange, season: Season) =>
  isOn(from, season.startMonth, season.startDay) && isOn(to, season.endMonth, season.endDay)

const isWholeYear = ({ from, to }: DateRange) => isOn(from, 1, 1) && isOn(to, 12, 31) && from.slice(0, 4) === to.slice(0, 4)

export const nameComparison = (range: DateRange, choice: ComparisonChoice, season?: Season): string => {
  const compared = getComparedDates(range, choice)
  if (!compared) return ''
  if (choice.type === 'previous') return 'the previous period'
  if (choice.type !== 'years') return formatStay(compared.from, compared.to)
  const year = compared.from.slice(0, 4)
  if (season && isWholeSeason(range, season)) return `${season.name} ${year}`
  if (isWholeYear(range)) return year
  if (compared.to.startsWith(year)) return `the same dates in ${year}`
  return `the same dates ${choice.years === 1 ? 'a year' : `${choice.years} years`} earlier`
}

// the same name where it starts a line: "Same dates in 2025"
export const startLabel = (label: string) => {
  const text = label.replace(/^the /, '')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

interface ComparisonContext {
  season?: Season
  earliestBooking?: string | null
  today: string
}

// with nothing chosen the dashboards compare with a year earlier, once there are bookings from then
export const getComparison = (
  range: DateRange,
  choice: ComparisonChoice | null,
  { season, earliestBooking, today }: ComparisonContext,
): Comparison | null => {
  const compared = getComparedDates(range, choice ?? A_YEAR_EARLIER)
  if (!compared) return null
  if (!choice && (!earliestBooking || earliestBooking > compared.to)) return null
  return { range: compared, label: nameComparison(range, choice ?? A_YEAR_EARLIER, season), isUnfinished: range.to > today }
}

// in the URL: "none", "previous", "2y", or the two dates
export const writeChoice = (choice: ComparisonChoice): string => {
  if (choice.type === 'years') return `${choice.years}y`
  return choice.type === 'custom' ? `${choice.range.from}_${choice.range.to}` : choice.type
}

export const readChoice = (param: string | null): ComparisonChoice | null => {
  if (!param) return null
  if (param === 'none' || param === 'previous') return { type: param }
  const years = Number(/^(\d)y$/.exec(param)?.[1])
  if (years >= 1 && years <= MAX_YEARS_BACK) return { type: 'years', years }
  const [from = '', to = ''] = param.split('_')
  return isValidDateString(from) && isValidDateString(to) && from <= to ? { type: 'custom', range: { from, to } } : null
}
