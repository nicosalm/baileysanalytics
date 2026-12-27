import { Dot } from '@/components/Dot'
import { cn } from '@/lib/utils'

export interface Figure {
  name: string
  value: string
  color?: string
  isNegative?: boolean
}

interface FigureTooltipProps {
  label: string
  figures: Figure[]
  // the line the figures add up to
  total?: Figure
}

const Row = ({ name, value, color, isNegative }: Figure) => (
  <>
    <dt className="flex items-center gap-1.5 text-muted-foreground">
      {color && <Dot color={color} />}
      {name}
    </dt>
    <dd className={cn('font-medium tabular-nums', isNegative && 'text-danger-fg')}>{value}</dd>
  </>
)

// what a chart shows for one point, as names and values. every chart uses this pop-up
export const FigureTooltip = ({ label, figures, total }: FigureTooltipProps) => (
  <div className="rounded-lg border border-border bg-card p-3 text-xs shadow-lg">
    <p className="mb-2 text-sm font-semibold">{label}</p>
    <dl className="space-y-1">
      {figures.map((figure, i) => (
        // two lines can share a name, such as last year's revenue and last year's profit
        <div key={`${figure.name}-${i}`} className="flex justify-between gap-4">
          <Row {...figure} />
        </div>
      ))}
      {total && (
        <div className="mt-1 flex justify-between gap-4 border-t border-border pt-1">
          <Row {...total} />
        </div>
      )}
    </dl>
  </div>
)
