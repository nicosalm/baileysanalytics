import { formatDollars, formatPercentage, sumBy } from '@baileys/utils'
import { Trend } from '@/components/MetricCard'
import { compareStat } from '@/components/lead/compare'
import { CARD, CARD_INSET } from '@/lib/layout'
import { cn } from '@/lib/utils'
import type { PropertyMetrics } from '@/types/api'
import type { Comparison } from '@/utils/comparison'

const PLACES = ['Highest revenue', 'Second', 'Third']

interface TopPropertiesProps {
  properties: PropertyMetrics[]
  previous?: PropertyMetrics[]
  comparison: Comparison | null
  onOpen: (propertyId: string, propertyName: string) => void
}

// the properties that earned the most, the first of them on the brand's navy
export const TopProperties = ({ properties, previous, comparison, onOpen }: TopPropertiesProps) => {
  const total = sumBy(properties, (property) => property.revenue)
  const top = [...properties].sort((a, b) => b.revenue - a.revenue).slice(0, PLACES.length)

  return (
    <ol className="grid gap-4 md:grid-cols-3 md:gap-6">
      {top.map((property, i) => {
        const occupancy = property.occupancyRate * 100
        const { trend, note } = compareStat({
          value: property.revenue,
          previous: previous?.find(({ propertyId }) => propertyId === property.propertyId)?.revenue,
          comparison,
          format: formatDollars,
        })
        return (
          <li key={property.propertyId}>
            <button
              type="button"
              onClick={() => onOpen(property.propertyId, property.propertyName)}
              className={cn(
                CARD,
                CARD_INSET,
                'flex h-full w-full cursor-pointer flex-col text-left outline-none transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring',
                i === 0 && 'dark on-harbor bg-harbor text-foreground',
              )}
            >
              <span className="text-sm text-muted-foreground">{PLACES[i]}</span>
              <span className="mt-1 text-lg font-semibold leading-snug text-balance">{property.propertyName}</span>
              <span className="mt-4 flex flex-wrap items-baseline gap-x-2">
                <span className="text-3xl font-semibold tracking-tight tabular-nums">{formatDollars(property.revenue)}</span>
                {trend && <Trend {...trend} />}
              </span>
              <span className="mt-1 text-sm text-muted-foreground">
                {note ?? `${formatPercentage(total > 0 ? (property.revenue / total) * 100 : 0, 0)} of your revenue`}
              </span>
              <span className="mt-auto block pt-5">
                <span className="flex justify-between text-xs text-muted-foreground">
                  <span>Occupancy</span>
                  <span className="font-medium text-foreground tabular-nums">{formatPercentage(occupancy, 1)}</span>
                </span>
                <span className="mt-1.5 block h-1.5 rounded-full bg-foreground/10" aria-hidden>
                  <span className="block h-full rounded-full bg-metric-occupancy" style={{ width: `${Math.min(occupancy, 100)}%` }} />
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
