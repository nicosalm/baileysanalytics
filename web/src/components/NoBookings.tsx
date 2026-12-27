import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { useDashboard } from '@/contexts/dashboard'
import { useEarliestBookingDate, useSeasons } from '@/hooks/use-api'
import { CARD, CARD_INSET } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { buildPeriodOptions } from '@/utils/period-options'

const SUGGESTIONS = ['current-season', 'last-season', 'last-year', 'all-time']

const describe = (isNewAccount: boolean, isFiltered: boolean) => {
  if (isNewAccount) return 'No bookings yet'
  return isFiltered ? 'No bookings match these dates and filters' : 'No bookings in these dates'
}

// takes the place of figures that would all be zero, and offers dates that do have bookings
export const NoBookings = ({ note }: { note?: ReactNode }) => {
  const {
    filters: { dateRange, selectedProperties, selectedTags },
    updateDateRange,
    clearFilters,
  } = useDashboard()
  const { data: seasons = [] } = useSeasons()
  const { data: earliestDate } = useEarliestBookingDate()
  const isNewAccount = earliestDate === null
  const isFiltered = selectedProperties.length > 0 || selectedTags.length > 0

  const active = seasons.filter((season) => season.isActive)
  const options = buildPeriodOptions(active, earliestDate)
    .filter(({ id }) => SUGGESTIONS.includes(id))
    .map(({ id, label, getRange }) => ({ id, label, range: getRange(active) }))
    .filter(({ range }) => earliestDate && range.to >= earliestDate && (range.from !== dateRange.from || range.to !== dateRange.to))

  return (
    <section className={cn(CARD, CARD_INSET, 'py-12 text-center sm:py-16')}>
      <h2 className="text-lg font-semibold">{describe(isNewAccount, isFiltered)}</h2>
      {(note || isNewAccount) && (
        <p className="mt-1 text-sm text-muted-foreground">{note || 'They appear here after they sync from OwnerRez.'}</p>
      )}
      {(isFiltered || options.length > 0) && (
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {isFiltered && (
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
          {options.map(({ id, label, range }) => (
            <Button key={id} variant="outline" onClick={() => updateDateRange(range)}>
              {label}
            </Button>
          ))}
        </div>
      )}
    </section>
  )
}
