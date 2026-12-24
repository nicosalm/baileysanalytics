import {
  formatCurrency as formatCurrencyBase,
  formatCompactCurrency as formatCompactBase,
  formatPercentage as formatPercentageBase,
} from '@baileys/utils'

export { formatCurrencyBase as formatCurrency, formatCompactBase as formatCompactCurrency }

export const formatPercentage = formatPercentageBase

export const formatNumber = (value: number): string => {
  return new Intl.NumberFormat('en-US').format(value)
}

const parseDay = (day: string) => new Date(`${day.slice(0, 10)}T00:00:00`)

// stay dates drop the repeated year: "Sep 17 – Sep 20, 2026"
export const formatStay = (arrival: string, departure: string) => {
  const from = parseDay(arrival)
  const to = parseDay(departure)
  const short = { month: 'short', day: 'numeric' } as const
  const full = { ...short, year: 'numeric' } as const
  const start = from.toLocaleDateString('en-US', from.getFullYear() === to.getFullYear() ? short : full)
  return `${start} – ${to.toLocaleDateString('en-US', full)}`
}

// a range for the side of a menu row, short enough to sit beside its name: "Apr 25 – Nov 3", "Aug 2022 – Dec 2026"
export const formatRangeShort = ({ from, to }: { from: string; to: string }) => {
  const [start, end] = [parseDay(from), parseDay(to)]
  const options: Intl.DateTimeFormatOptions =
    start.getFullYear() === end.getFullYear() ? { month: 'short', day: 'numeric' } : { month: 'short', year: 'numeric' }
  return `${start.toLocaleDateString('en-US', options)} – ${end.toLocaleDateString('en-US', options)}`
}
