import type { ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight, ChevronRight, Minus } from 'lucide-react'
import { clamp, formatPercentage } from '@baileys/utils'
import { CARD } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { InfoTip } from '@/components/InfoTip'

export interface MetricCardProps {
  label: string
  value: string
  tooltip?: string
  trend?: TrendProps
  note?: ReactNode
  // a measure from 0 to 100, such as occupancy, drawn as a bar with a mark for the earlier one
  share?: { value: number; previous?: number }
  // opens the page the figure comes from
  onClick: () => void
}

// a change that rounds to 0.0% reads as flat, not as a colored arrow
const FLAT_BELOW = 0.05

const toPercent = (value: number) => `${clamp(value, 0, 100)}%`

export interface TrendProps {
  value: number
  isPositive: boolean
  // neither direction is good or bad
  isNeutral?: boolean
}

export const Trend = ({ value, isPositive, isNeutral = false }: TrendProps) => {
  const isFlat = Math.abs(value) < FLAT_BELOW
  // the arrow shows the direction of the change; the color shows whether the change is good
  const Icon = isFlat ? Minus : value > 0 ? ArrowUpRight : ArrowDownRight
  return (
    <span
      className={cn(
        'inline-flex items-center text-xs font-medium tabular-nums',
        isFlat || isNeutral ? 'text-muted-foreground' : isPositive ? 'text-success-fg' : 'text-danger-fg',
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {formatPercentage(Math.abs(value))}
      <span className="sr-only">{isFlat ? ' no change' : value > 0 ? ' increase' : ' decrease'}</span>
    </span>
  )
}

// one of the main figures. the button covers the card, so the whole card opens it
export const MetricCard = ({ label, value, tooltip, trend, note, share, onClick }: MetricCardProps) => (
  <div className={cn('relative p-4 transition-colors hover:bg-muted/40 md:p-5', CARD)}>
    <div className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
      {label}
      {tooltip && <InfoTip label={`About ${label.toLowerCase()}`}>{tooltip}</InfoTip>}
      <ChevronRight className="ml-auto size-4 shrink-0" aria-hidden />
    </div>

    <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
      <button
        type="button"
        onClick={onClick}
        className="cursor-pointer text-left text-2xl font-semibold tracking-tight text-foreground tabular-nums outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50 md:text-3xl"
      >
        <span className="sr-only">{label}, </span>
        {value}
        <span className="sr-only">. Open details</span>
      </button>
      {trend && <Trend {...trend} />}
    </div>

    {share && (
      <div className="relative mt-3 h-1.5 rounded-full bg-muted" aria-hidden>
        <span className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: toPercent(share.value) }} />
        {share.previous !== undefined && (
          <span className="absolute -bottom-1 -top-1 w-0.5 rounded-full bg-foreground/60" style={{ left: toPercent(share.previous) }} />
        )}
      </div>
    )}

    {note && <div className="mt-1.5 text-sm text-muted-foreground">{note}</div>}
  </div>
)
