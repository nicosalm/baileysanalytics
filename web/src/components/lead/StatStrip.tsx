import type { ReactNode } from 'react'
import { InfoTip } from '@/components/InfoTip'
import { Trend, type TrendProps } from '@/components/MetricCard'
import { CARD, CARD_X } from '@/lib/layout'
import { cn } from '@/lib/utils'

export interface Stat {
  label: string
  value: string
  tooltip?: string
  isNegative?: boolean
  trend?: TrendProps
  note?: ReactNode
}

const COLUMNS: Record<number, string> = { 3: 'sm:grid-cols-3 sm:divide-x', 4: 'grid-cols-2 lg:grid-cols-4 lg:divide-x' }

// a row of figures on one card, so none of them competes with the page's main widget. bare on a dialog's navy
export const StatStrip = ({ stats, isBare = false }: { stats: Stat[]; isBare?: boolean }) => (
  <dl className={cn(!isBare && CARD, 'grid gap-y-5 divide-border', isBare ? 'py-2' : 'py-4', COLUMNS[stats.length])}>
    {stats.map((stat) => (
      <div key={stat.label} className={cn('min-w-0', CARD_X)}>
        <StatItem {...stat} />
      </div>
    ))}
  </dl>
)

export const StatItem = ({ label, value, tooltip, isNegative, trend, note }: Stat) => (
  <>
    <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
      {label}
      {tooltip && <InfoTip label={`About ${label.toLowerCase()}`}>{tooltip}</InfoTip>}
    </dt>
    <dd className="mt-1">
      <span className="flex flex-wrap items-baseline gap-x-2">
        <span className={cn('text-xl font-semibold tracking-tight tabular-nums', isNegative && 'text-danger-fg')}>{value}</span>
        {trend && <Trend {...trend} />}
      </span>
      {note && <span className="mt-0.5 block text-xs text-muted-foreground">{note}</span>}
    </dd>
  </>
)
