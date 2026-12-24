import { useRef, useState, type ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight, Check, Copy, Minus } from 'lucide-react'
import { clamp, formatCompactCurrency, formatCurrency, formatPercentage } from '@baileys/utils'
import { CARD } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { InfoTip } from '@/components/InfoTip'

type MetricFormat = 'currency' | 'percent' | 'number' | 'custom'

export interface MetricCardProps {
  label: string
  value: number | string
  format?: MetricFormat
  subValue?: ReactNode
  tooltip?: string
  trend?: TrendProps
  // a bounded 0-100 measure such as occupancy; previous draws a tick for the comparison period
  progress?: { previous?: number }
  // negative values that are bad by definition, such as a loss
  tone?: 'negative'
  // main figures lead a page; secondary ones support them
  size?: 'main' | 'secondary'
  // opens the figure's own page. without it, a click copies the exact figure
  onClick?: () => void
  className?: string
}

const SIZES = {
  main: { card: 'p-4 md:p-5', label: 'text-sm', value: 'text-2xl md:text-3xl', sub: 'text-sm' },
  secondary: { card: 'p-4 md:px-5', label: 'text-xs', value: 'text-xl', sub: 'text-xs' },
}

// currency from here up is shown short ($12.3k), with the exact figure under the pointer
const SHORTEN_FROM = 10_000
// a change that rounds to 0.0% reads as flat, not as a colored arrow
const FLAT_BELOW = 0.05
const COPIED_MS = 1500

const formatExact = (value: number | string, format: MetricFormat) => {
  if (typeof value === 'string') return value
  if (format === 'currency') return formatCurrency(value)
  if (format === 'percent') return formatPercentage(value, 1)
  return value.toLocaleString()
}

const formatShort = (value: number | string, format: MetricFormat) =>
  typeof value === 'number' && format === 'currency' && Math.abs(value) >= SHORTEN_FROM
    ? formatCompactCurrency(value)
    : formatExact(value, format)

const toPercent = (value: number) => `${clamp(value, 0, 100)}%`

export interface TrendProps {
  value: number
  isPositive: boolean
}

export const Trend = ({ value, isPositive }: TrendProps) => {
  const isFlat = Math.abs(value) < FLAT_BELOW
  // the arrow shows the direction of the change; the color shows whether the change is good
  const Icon = isFlat ? Minus : value > 0 ? ArrowUpRight : ArrowDownRight
  return (
    <span
      className={cn(
        'inline-flex items-center text-xs font-medium tabular-nums',
        isFlat ? 'text-muted-foreground' : isPositive ? 'text-success-fg' : 'text-danger-fg',
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {formatPercentage(Math.abs(value))}
      <span className="sr-only">{isFlat ? ' no change' : value > 0 ? ' increase' : ' decrease'}</span>
    </span>
  )
}

export const MetricCard = ({
  label,
  value,
  format = 'custom',
  subValue,
  tooltip,
  trend,
  progress,
  tone,
  size = 'main',
  onClick,
  className,
}: MetricCardProps) => {
  const [copied, setCopied] = useState(false)
  const copiedTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const styles = SIZES[size]
  const short = formatShort(value, format)
  const exact = formatExact(value, format)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(exact)
    } catch {
      return
    }
    setCopied(true)
    clearTimeout(copiedTimer.current)
    copiedTimer.current = setTimeout(() => setCopied(false), COPIED_MS)
  }

  const CopyIcon = copied ? Check : Copy

  return (
    <div className={cn('relative', CARD, onClick && 'transition-colors hover:bg-muted/40', styles.card, className)}>
      <div className={cn('flex items-center gap-1.5 font-medium text-muted-foreground', styles.label)}>
        {label}
        {tooltip && <InfoTip label={`About ${label.toLowerCase()}`}>{tooltip}</InfoTip>}
      </div>

      <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
        <button
          type="button"
          onClick={onClick ?? copy}
          className={cn(
            'group/value cursor-pointer rounded-sm text-left font-semibold tracking-tight tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
            tone === 'negative' ? 'text-danger-fg' : 'text-foreground',
            // the figure's button covers the card, so the whole card opens it
            onClick && 'after:absolute after:inset-0 after:rounded-lg',
            styles.value,
          )}
        >
          <span className="sr-only">{label}, </span>
          <span className={cn(short !== exact && 'group-hover/value:hidden group-focus-visible/value:hidden')}>{short}</span>
          {short !== exact && <span className="sr-only group-hover/value:not-sr-only group-focus-visible/value:not-sr-only"> {exact}</span>}
          <span className="sr-only">. {onClick ? 'Open details' : copied ? 'Copied' : 'Copy'}</span>
          {!onClick && (
            <CopyIcon
              className={cn('ml-1.5 size-3.5 text-muted-foreground', copied ? 'inline' : 'hidden group-hover/value:inline')}
              aria-hidden
            />
          )}
        </button>
        {trend && <Trend {...trend} />}
      </div>

      {progress && typeof value === 'number' && (
        <div className="relative mt-3 h-1.5 rounded-full bg-muted" aria-hidden>
          <span className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: toPercent(value) }} />
          {progress.previous !== undefined && (
            <span
              className="absolute -bottom-1 -top-1 w-0.5 rounded-full bg-foreground/60"
              style={{ left: toPercent(progress.previous) }}
            />
          )}
        </div>
      )}

      {subValue && <div className={cn('mt-1.5 text-muted-foreground', styles.sub)}>{subValue}</div>}
    </div>
  )
}
