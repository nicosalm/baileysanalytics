import { getDaysInMonth, parseDate } from '@baileys/utils'

// true when the range covers every day of the month, so a season's first and last few days
// are not ranked against full months. dates are YYYY-MM-DD, the month is YYYY-MM or a date in it
export const isWholeMonth = (month: string, range: { from: string; to: string }): boolean => {
  const key = month.slice(0, 7)
  const lastDay = getDaysInMonth(parseDate(`${key}-01`))
  return range.from <= `${key}-01` && range.to >= `${key}-${lastDay}`
}
