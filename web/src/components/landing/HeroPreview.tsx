import { useState } from 'react'
import { formatCompactCurrency, formatCurrency, formatPercentage } from '@baileys/utils'
import { chartFormatters } from '@/utils/chart-helpers'
import { SITE_PANEL, TEXT_LINK } from '@/lib/site'
import { CARD_HEADER, CARD_INSET } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { MONTHS, PROPERTIES, SEASON, summarize } from './sample-portfolio'

const ALL = 'all'
const VIEWS = [
  { value: ALL, label: 'All properties' },
  { value: 'eagle-bluff', label: 'Eagle Bluff' },
  { value: 'harbor-light', label: 'Harbor Light' },
] as const

// one scale for every choice, so a single property is seen to be smaller than the portfolio
const CHART_MAX = 90_000
const GRID_LINES = [90_000, 60_000, 30_000, 0]

type View = (typeof VIEWS)[number]['value']

// a small working piece of the product, drawn in plain HTML so the page needs no chart library
export const HeroPreview = ({ onOpen, opening, hasAccount }: { onOpen: () => void; opening: boolean; hasAccount: boolean }) => {
  const [view, setView] = useState<View>(ALL)
  const totals = summarize(view === ALL ? PROPERTIES : PROPERTIES.filter(({ id }) => id === view))
  const figures = [
    { label: 'Revenue', value: formatCompactCurrency(totals.revenue) },
    { label: 'Occupancy', value: formatPercentage(totals.occupancy, 1) },
    { label: 'Operating profit', value: formatCompactCurrency(totals.operatingProfit) },
  ]

  return (
    <figure data-lines-skip className={SITE_PANEL}>
      <div className={cn('flex flex-wrap items-center justify-between gap-3 border-b border-border', CARD_HEADER)}>
        <SegmentedControl label="Property" size="default" value={view} onChange={setView} options={VIEWS} />
        <span className="text-xs text-muted-foreground">Sample data</span>
      </div>

      <div className={CARD_INSET}>
        <dl className="grid grid-cols-3 gap-3" aria-live="polite">
          {figures.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-xs text-muted-foreground sm:text-sm">{label}</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums text-foreground sm:text-3xl">{value}</dd>
            </div>
          ))}
        </dl>

        <h2 className="mt-7 text-sm font-semibold text-foreground">Revenue by month</h2>
        <div
          className="relative mt-4 h-52 pl-10"
          role="img"
          aria-label={`Revenue by month: ${MONTHS.map((month, i) => `${month} ${formatCurrency(totals.revenueByMonth[i])}`).join(', ')}`}
        >
          {GRID_LINES.map((amount) => (
            <div key={amount} className="absolute left-10 right-0 h-px bg-border" style={{ bottom: `${(amount / CHART_MAX) * 100}%` }}>
              <span className="absolute -left-10 -top-2 text-xs leading-4 text-muted-foreground tabular-nums">
                {chartFormatters.currency(amount)}
              </span>
            </div>
          ))}
          <div className="relative flex h-full items-end">
            {MONTHS.map((month, i) => (
              <div key={month} className="flex h-full flex-1 items-end justify-center">
                <div
                  className="w-3/5 rounded-t bg-metric-revenue transition-[height] duration-200 motion-reduce:transition-none"
                  style={{ height: `${(totals.revenueByMonth[i] / CHART_MAX) * 100}%` }}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="mt-2 flex pl-10 text-center text-xs text-muted-foreground" aria-hidden>
          {MONTHS.map((month) => (
            <span key={month} className="flex-1">
              {month}
            </span>
          ))}
        </div>
      </div>

      <figcaption
        className={cn(
          'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border text-sm text-muted-foreground',
          CARD_HEADER,
        )}
      >
        {SEASON}
        <button type="button" onClick={onOpen} disabled={opening} className={cn(TEXT_LINK, 'cursor-pointer disabled:opacity-50')}>
          {hasAccount ? 'Open your dashboard' : opening ? 'Opening the demo' : 'See all of it in the demo'}
        </button>
      </figcaption>
    </figure>
  )
}
