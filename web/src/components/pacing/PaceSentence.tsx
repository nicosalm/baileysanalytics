import { formatCurrency } from '@baileys/utils'
import type { PacingMonthSummary } from '@/hooks/use-api'
import { formatNights, paceHeadline, pctChange, sumBuckets } from './summary'

// the whole widget in words: how the window compares, then nights and revenue
export function PaceSentence({ months, windowLabel }: { months: PacingMonthSummary[]; windowLabel: string }) {
  const now = sumBuckets(months, 'current')
  const then = sumBuckets(months, 'priorAtThisPoint')
  const gap = now.nights - then.nights
  const nightsComparison =
    gap === 0
      ? 'the same as this time last year'
      : `${Math.abs(gap).toLocaleString()} ${gap > 0 ? 'more' : 'fewer'} than this time last year`
  const revenueChange = pctChange(now.revenue, then.revenue)
  const rounded = revenueChange === null ? 0 : Math.round(revenueChange)

  return (
    <span className="block">
      <span className="block text-lg font-semibold text-foreground">{paceHeadline(now, then)}</span>
      <span className="mt-1 block text-sm text-muted-foreground">
        {windowLabel} has {formatNights(now.nights)} booked, {nightsComparison}. That's {formatCurrency(now.revenue)} in revenue
        {rounded !== 0 && `, ${rounded > 0 ? 'up' : 'down'} ${Math.abs(rounded)}%`}.
      </span>
    </span>
  )
}
