import { ChevronRight } from 'lucide-react'
import { CARD, CARD_HEADER } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { usePacing } from '@/hooks/use-api'
import { PaceSentence } from './PaceSentence'
import { hasPriorYear, splitQuietMonths } from './summary'

export function PacingSummary({ tagIds, propertyIds, onOpen }: { tagIds?: string[]; propertyIds?: string[]; onOpen: () => void }) {
  const { data } = usePacing(tagIds, propertyIds)
  const months = data?.months ?? []
  if (!months.length || !hasPriorYear(months)) return null

  // nothing booked this year or last year at this point, so there is nothing to compare or open
  if (splitQuietMonths(months).active.length === 0) {
    return (
      <div className={cn('flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1', CARD, CARD_HEADER)}>
        <span className="text-sm font-semibold">Booking pace</span>
        <span className="text-sm text-muted-foreground">Nothing booked for {data?.window.label} yet</span>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        CARD,
        CARD_HEADER,
        'group flex w-full cursor-pointer items-center gap-4 text-left transition-[background-color,box-shadow] duration-200 hover:bg-muted/30 hover:shadow-md',
      )}
    >
      <span className="mr-auto">
        <span className="block text-sm font-medium text-muted-foreground">Booking pace</span>
        <PaceSentence months={months} windowLabel={data?.window.label ?? ''} />
      </span>

      <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
    </button>
  )
}
