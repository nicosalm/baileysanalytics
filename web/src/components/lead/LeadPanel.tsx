import { Dot } from '@/components/Dot'
import type { ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight, ChevronRight } from 'lucide-react'
import { formatPercentage, sumBy } from '@baileys/utils'
import { InfoTip } from '@/components/InfoTip'
import { CARD_INSET } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { startLabel, type Comparison } from '@/utils/comparison'

interface LeadPanelProps {
  label: string
  tooltip?: string
  value: string
  isNegative?: boolean
  // one sentence under the figure, usually how it compares
  note?: ReactNode
  action?: { label: string; onClick: () => void }
  children?: ReactNode
}

// the navy block the Overview opens with: the main answer, then what it is made of. it is that page's own;
// the other dashboards open with whatever shows their subject best
export const LeadPanel = ({ label, tooltip, value, isNegative = false, note, action, children }: LeadPanelProps) => (
  <section
    aria-labelledby="lead-heading"
    className={cn('dark on-harbor flex flex-col rounded-lg bg-harbor text-foreground shadow-sm', CARD_INSET)}
  >
    <div className="flex items-center justify-between gap-4">
      <h2 id="lead-heading" className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
        {label}
        {tooltip && <InfoTip label={`About ${label.toLowerCase()}`}>{tooltip}</InfoTip>}
      </h2>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="-my-1 inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md py-1 text-sm font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          {action.label}
          <ChevronRight className="size-4" aria-hidden />
        </button>
      )}
    </div>
    <p className={cn('mt-3 text-4xl font-semibold tracking-tight text-balance tabular-nums md:text-5xl', isNegative && 'text-danger-fg')}>
      {value}
    </p>
    {/* the line is kept when there is nothing to say, so the panel is one height */}
    <div className="mt-2 min-h-5 text-sm text-muted-foreground">{note}</div>
    {children && <div className="mt-auto pt-8">{children}</div>}
  </section>
)

interface ChangeProps {
  value: number
  previous: number
  comparison: Comparison
  format: (value: number) => string
  // a share is compared by its two values, because a percentage of a percentage is hard to read
  isShare?: boolean
}

// a change that rounds to 0% reads as the same
const FLAT_BELOW = 0.5

// how the main figure compares, as one line: "5% more than Peak Season 2025 ($269,486)"
export const LeadChange = ({ value, previous, comparison: { label, isUnfinished }, format, isShare = false }: ChangeProps) => {
  if (isUnfinished) {
    return (
      <>
        {startLabel(label)}: {format(previous)}
      </>
    )
  }
  const change = ((value - previous) / Math.abs(previous)) * 100
  if (isShare ? format(value) === format(previous) : Math.abs(change) < FLAT_BELOW) return <>The same as {label}</>
  const isUp = change > 0
  const Icon = isUp ? ArrowUpRight : ArrowDownRight
  // past a total loss a percentage says nothing, so the amount is used
  const amount = value < 0 ? format(Math.abs(value - previous)) : `${Math.round(Math.abs(change))}%`
  return (
    <>
      <span className={cn('whitespace-nowrap font-semibold', isUp ? 'text-success-fg' : 'text-danger-fg')}>
        <Icon className="-mt-0.5 mr-0.5 inline size-4" aria-hidden />
        {isShare ? (isUp ? 'Up' : 'Down') : `${amount} ${isUp ? 'more' : 'less'}`}
      </span>{' '}
      {isShare ? (
        <>
          from {format(previous)} for {label}
        </>
      ) : (
        <>
          than {label} ({format(previous)})
        </>
      )}
    </>
  )
}

export interface SharePart {
  label: string
  value: number
  // left out when the amount is already given above
  display?: string
}

interface ShareBarProps {
  heading?: ReactNode
  // the part the page is about comes first and takes the color; the rest are neutral
  parts: SharePart[]
  fill: 'bg-metric-profit' | 'bg-metric-revenue' | 'bg-metric-occupancy'
  hasLead?: boolean
  total?: number
  className?: string
}

const NEUTRALS = ['bg-foreground/60', 'bg-foreground/40', 'bg-foreground/25']

export const ShareBar = ({
  heading,
  parts,
  fill,
  hasLead = true,
  total = sumBy(parts, (part) => part.value),
  className,
}: ShareBarProps) => {
  const fills = hasLead ? [fill, ...NEUTRALS] : NEUTRALS
  const shown = parts.map((part, i) => ({ ...part, fill: fills[Math.min(i, fills.length - 1)] })).filter(({ value }) => value > 0)
  return (
    // the parts line up by the width of the panel, not of the screen
    <div className="@container">
      {heading && <p className="mb-3 text-sm text-muted-foreground">{heading}</p>}
      <div className="flex h-3 gap-[2px] overflow-hidden rounded-full bg-foreground/10" aria-hidden>
        {shown.map((part) => (
          <span key={part.label} className={part.fill} style={{ flexGrow: part.value, flexBasis: 0 }} />
        ))}
      </div>
      <dl className={cn('mt-4 grid grid-cols-2 gap-x-4 gap-y-3', className)}>
        {shown.map((part) => (
          <div key={part.label} className="min-w-0">
            <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Dot className={part.fill} />
              <span className="truncate">{part.label}</span>
            </dt>
            <dd className="mt-1 text-sm font-semibold tabular-nums">
              {part.display}
              <span className={part.display ? 'ml-1.5 font-normal text-muted-foreground' : undefined}>
                {formatPercentage(total > 0 ? (part.value / total) * 100 : 0, 0)}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
