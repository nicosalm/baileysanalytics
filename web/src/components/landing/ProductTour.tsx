import { SITE_PANEL, SITE_SPLIT } from '@/lib/site'
import { useState, type KeyboardEvent } from 'react'
import { useTheme } from '@/contexts/theme'
import { cn } from '@/lib/utils'

const FEATURES = [
  {
    id: 'financials',
    label: 'Financials',
    heading: 'See what you keep.',
    text: 'Baileys subtracts platform fees, taxes, and your operating expenses from every booking, and shows the profit for each month and property.',
    alt: 'Revenue from each platform flowing into operating profit, taxes, fees, and expenses.',
  },
  {
    id: 'properties',
    label: 'Properties',
    heading: 'Compare your properties.',
    text: 'Put every property side by side by revenue, profit margin, and occupancy. Open one to see its months, bookings, and platforms.',
    alt: 'Six properties compared by what they earn.',
  },
  {
    id: 'occupancy',
    label: 'Occupancy',
    heading: 'Know if next season is on track.',
    text: 'Compare the nights booked so far with the same day last year, month by month. You can see which nights are still open and act while there is time.',
    alt: 'Booking pace for next season, by month, compared with last year.',
  },
  {
    id: 'guests',
    label: 'Guests',
    heading: 'Find the guests who come back.',
    text: 'Search every guest, see each stay and what they spent, and export the list with email addresses and phone numbers.',
    alt: 'A list of guests with their bookings, revenue, and tags.',
  },
] as const

const STEPS: Record<string, (index: number) => number> = {
  ArrowDown: (i) => (i + 1) % FEATURES.length,
  ArrowRight: (i) => (i + 1) % FEATURES.length,
  ArrowUp: (i) => (i + FEATURES.length - 1) % FEATURES.length,
  ArrowLeft: (i) => (i + FEATURES.length - 1) % FEATURES.length,
  Home: () => 0,
  End: () => FEATURES.length - 1,
}

export function ProductTour() {
  const [active, setActive] = useState(0)
  // a picture loads the first time it is shown, and stays
  const [loaded, setLoaded] = useState(() => new Set([0]))
  const { resolvedTheme } = useTheme()

  const show = (index: number) => {
    setActive(index)
    setLoaded((prev) => (prev.has(index) ? prev : new Set([...prev, index])))
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const step = STEPS[e.key]
    if (!step) return
    e.preventDefault()
    const next = step(active)
    show(next)
    document.getElementById(`tour-tab-${FEATURES[next].id}`)?.focus()
  }

  return (
    <div className={SITE_SPLIT}>
      <div className="flex flex-col gap-6 lg:justify-between">
        <div role="tablist" aria-label="Features" onKeyDown={onKeyDown} className="grid grid-cols-2 gap-1 sm:grid-cols-4 lg:grid-cols-1">
          {FEATURES.map(({ id, label }, i) => (
            <button
              key={id}
              id={`tour-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-controls={`tour-panel-${id}`}
              tabIndex={i === active ? 0 : -1}
              onClick={() => show(i)}
              className={cn(
                'cursor-pointer rounded-md px-3 py-2.5 text-left font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50',
                i === active ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>
        {/* every description shares one cell, so the page keeps its height when the choice changes */}
        <div className="grid border-t border-border pt-6">
          {FEATURES.map(({ id, heading, text }, i) => (
            <div key={id} className={cn('col-start-1 row-start-1', i !== active && 'invisible')} aria-hidden={i !== active}>
              <h3 className="text-xl font-semibold tracking-tight text-foreground">{heading}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </div>

      <div data-lines-skip className={cn(SITE_PANEL, 'relative aspect-[4/5] overflow-hidden sm:aspect-[8/5]')}>
        {FEATURES.map(({ id, alt }, i) => (
          <div
            key={id}
            id={`tour-panel-${id}`}
            role="tabpanel"
            aria-labelledby={`tour-tab-${id}`}
            className={cn('absolute inset-0', i !== active && 'invisible')}
          >
            {loaded.has(i) && (
              <picture>
                <source media="(max-width: 639px)" type="image/avif" srcSet={`/tour/${id}-${resolvedTheme}-phone.avif`} />
                <source media="(max-width: 639px)" type="image/webp" srcSet={`/tour/${id}-${resolvedTheme}-phone.webp`} />
                <source type="image/avif" srcSet={`/tour/${id}-${resolvedTheme}.avif`} />
                <img src={`/tour/${id}-${resolvedTheme}.webp`} alt={alt} className="size-full object-cover object-top" />
              </picture>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
