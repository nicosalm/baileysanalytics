import { startLabel, type Comparison } from '@/utils/comparison'
import type { Stat } from './StatStrip'

interface CompareOptions {
  value: number
  // nothing is compared when there is no earlier figure to compare with
  previous: number | null | undefined
  comparison: Comparison | null
  format: (value: number) => string
  isLowerBetter?: boolean
  // neither direction is good or bad, such as taxes
  isNeutral?: boolean
}

// a figure's arrow and its "Peak Season 2025: $340,306" line, or neither.
// while the chosen dates aren't over there is only the line
export const compareStat = ({
  value,
  previous,
  comparison,
  format,
  isLowerBetter = false,
  isNeutral = false,
}: CompareOptions): Pick<Stat, 'trend' | 'note'> => {
  if (!comparison || !previous || previous <= 0) return {}
  const note = `${startLabel(comparison.label)}: ${format(previous)}`
  if (comparison.isUnfinished) return { note }
  const change = ((value - previous) / previous) * 100
  return { trend: { value: change, isPositive: isLowerBetter ? change < 0 : change > 0, isNeutral }, note }
}
