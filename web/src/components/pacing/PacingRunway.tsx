import { Dot } from '@/components/Dot'
import { useState } from 'react'
import { CARD, CARD_HEADER, CARD_X } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { usePacing } from '@/hooks/use-api'
import { usePropertyIds, useTagIds } from '@/hooks/use-dashboard-utils'
import { StateWrapper } from '@/components/StateWrapper'
import { PaceMonth } from './PaceMonth'
import { PaceSentence } from './PaceSentence'
import { hasPriorYear, joinMonthNames, splitQuietMonths } from './summary'

export const PacingRunway = () => {
  const { data, error, isLoading } = usePacing(useTagIds(), usePropertyIds())
  const [openMonth, setOpenMonth] = useState<string | null>(null)

  const months = data?.months ?? []
  const ready = !isLoading && !error && months.length > 0 && hasPriorYear(months)
  const { active, quiet } = splitQuietMonths(months)

  return (
    <section className={CARD}>
      <div className={cn('flex flex-wrap items-start justify-between gap-x-6 gap-y-3', CARD_HEADER)}>
        <div>
          <h2 className="text-sm font-medium text-muted-foreground">Booking pace</h2>
          {ready && data && active.length > 0 && <PaceSentence months={months} windowLabel={data.window.label} />}
          {ready && data && active.length === 0 && (
            <p className="mt-1 text-sm text-muted-foreground">
              No bookings yet for {data.window.label}. There were none at this time last year either.
            </p>
          )}
        </div>
        {ready && active.length > 0 && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Dot className="bg-primary" />
              Booked now
            </span>
            <span className="flex items-center gap-1.5">
              <Dot className="bg-primary/25" />
              Where last year finished
            </span>
          </div>
        )}
      </div>

      {!ready && (
        <StateWrapper
          loading={isLoading}
          error={error}
          empty={!isLoading && !error}
          emptyMessage={months.length ? 'Not enough booking history yet' : 'No upcoming months to compare'}
          emptySubMessage={months.length ? 'This compares you with the same point last year, so it needs a year of bookings.' : undefined}
          minHeight={100}
          className="pb-8"
        >
          <div />
        </StateWrapper>
      )}

      {ready && active.length > 0 && (
        <ul className="divide-y divide-border border-t border-border">
          {active.map((m) => (
            <PaceMonth
              key={m.month}
              month={m}
              detail={data?.details?.[m.month]}
              open={openMonth === m.month}
              onToggle={() => setOpenMonth((current) => (current === m.month ? null : m.month))}
            />
          ))}
          {quiet.length > 0 && (
            <li className={cn('py-3 text-sm text-muted-foreground', CARD_X)}>
              No bookings yet for {joinMonthNames(quiet)}. There were none at this time last year either.
            </li>
          )}
        </ul>
      )}
    </section>
  )
}
