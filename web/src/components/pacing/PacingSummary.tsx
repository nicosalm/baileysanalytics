import { ChevronRight } from 'lucide-react'
import { formatPercentage } from '@baileys/utils'
import { usePacing } from '@/hooks/use-api'
import { PaceSentence } from './PaceSentence'
import { hasPriorYear, splitQuietMonths } from './summary'

const BAR_HEIGHT = 32

export function PacingSummary({ tagIds, propertyIds, onOpen }: { tagIds?: string[]; propertyIds?: string[]; onOpen: () => void }) {
  const { data } = usePacing(tagIds, propertyIds)
  const months = data?.months ?? []
  if (!months.length || !hasPriorYear(months)) return null

  // nothing booked this year or last year at this point, so there is nothing to compare or open
  if (splitQuietMonths(months).active.length === 0) {
    return (
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 bg-card px-5 py-4 rounded-lg border border-border shadow-sm">
        <span className="text-sm font-semibold">Booking pace</span>
        <span className="text-sm text-muted-foreground">Nothing booked for {data?.window.label} yet</span>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group w-full flex flex-wrap items-center gap-x-8 gap-y-4 bg-card px-5 py-4 rounded-lg border border-border shadow-sm text-left transition-[background-color,box-shadow] duration-200 hover:shadow-md hover:bg-muted/30 cursor-pointer"
    >
      <span className="mr-auto">
        <span className="block text-sm font-medium text-muted-foreground">Booking pace</span>
        <PaceSentence months={months} windowLabel={data?.window.label ?? ''} />
      </span>

      <span className="flex items-end gap-2" aria-hidden>
        {months.map((m) => {
          const current = Math.min(m.current.occupancy, 1)
          const prior = Math.min(m.priorAtThisPoint.occupancy, 1)
          return (
            <span
              key={m.month}
              className="flex flex-col items-center gap-1"
              title={`${m.label}: ${formatPercentage(m.current.occupancy * 100, 1)} booked, ${formatPercentage(m.priorAtThisPoint.occupancy * 100, 1)} last year at this point`}
            >
              <span className="relative w-3 rounded-sm bg-muted" style={{ height: BAR_HEIGHT }}>
                <span className="absolute inset-x-0 bottom-0 rounded-sm bg-primary" style={{ height: current * BAR_HEIGHT }} />
                {prior > 0 && (
                  <span className="absolute -inset-x-1 h-0.5 rounded-full bg-foreground/60" style={{ bottom: prior * BAR_HEIGHT }} />
                )}
              </span>
              <span className="text-[10px] leading-none text-muted-foreground">{m.label.slice(0, 3)}</span>
            </span>
          )
        })}
      </span>

      <ChevronRight className="w-4 h-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
    </button>
  )
}
