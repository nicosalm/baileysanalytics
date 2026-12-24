import type { Stat } from './StatStrip'

interface CompareOptions {
  value: number
  // nothing is compared when there is no earlier figure to compare with
  previous: number | null | undefined
  label: string
  format: (value: number) => string
  isLowerBetter?: boolean
}

// a figure's arrow and its "Peak Season 2025: $340,306" line, or neither
export const compareStat = ({ value, previous, label, format, isLowerBetter = false }: CompareOptions): Pick<Stat, 'trend' | 'note'> => {
  if (!label || !previous || previous <= 0) return {}
  const change = ((value - previous) / previous) * 100
  return { trend: { value: change, isPositive: isLowerBetter ? change < 0 : change > 0 }, note: `${label}: ${format(previous)}` }
}
