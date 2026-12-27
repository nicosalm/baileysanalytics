import { useMemo, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useModal } from '@/contexts/modal'
import { api } from '@/lib/api'
import { CARD, CARD_HEADER, CARD_INSET } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { formatDollars, formatStay } from '@/utils/formatters'
import { findReturningGuests, type SameDatesYear } from './returning-guests'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
// coming back takes at least two years
const YEARS_TO_SEARCH = ['2', '3', '4', '5']

const ROW = 'flex w-full cursor-pointer gap-x-3 gap-y-0.5 rounded-md px-2 py-2 text-left text-sm transition-colors hover:bg-muted/40'

interface DayOfYear {
  month: string
  day: string
}

interface DayFieldProps {
  id: string
  label: string
  value: DayOfYear
  onChange: (value: DayOfYear) => void
}

const DayField = ({ id, label, value, onChange }: DayFieldProps) => (
  <div>
    <Label htmlFor={id} className="mb-1.5 text-xs text-muted-foreground">
      {label}
    </Label>
    <div className="flex gap-1.5">
      <Select value={value.month} onValueChange={(month) => onChange({ ...value, month })}>
        <SelectTrigger id={id} className="h-8 w-20 text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {MONTHS.map((month, i) => (
            <SelectItem key={month} value={String(i + 1)}>
              {month}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        type="number"
        min="1"
        max="31"
        value={value.day}
        onChange={(e) => onChange({ ...value, day: e.target.value })}
        aria-label={`${label}, day`}
        className="h-8 w-16 text-sm tabular-nums"
      />
    </div>
  </div>
)

const Results = ({ results }: { results: SameDatesYear[] }) => {
  const { openModal } = useModal()
  const returning = useMemo(() => findReturningGuests(results), [results])

  return (
    <div className="space-y-6">
      <section>
        <h3 className="font-semibold">
          {returning.length === 0
            ? 'Nobody came back on these dates'
            : `${returning.length} ${returning.length === 1 ? 'guest' : 'guests'} came back on these dates`}
        </h3>
        {returning.length > 0 && (
          <ul className="-mx-2 mt-1">
            {returning.map(({ key, guestId, name, years }) => (
              <li key={key}>
                <button
                  type="button"
                  disabled={!guestId}
                  onClick={() => guestId && openModal({ type: 'guest', guestId, guestName: name })}
                  className={cn(ROW, 'justify-between disabled:cursor-default')}
                >
                  <span className="font-medium">{name}</span>
                  <span className="text-muted-foreground tabular-nums">{years.join(', ')}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="font-semibold">All stays on these dates</h3>
        {results.map(({ year, bookings, totalRevenue }) => (
          <div key={year} className="mt-3 border-t border-border pt-3">
            <h4 className="flex items-baseline justify-between gap-3 text-sm font-semibold tabular-nums">
              {year}
              <span className="font-normal text-muted-foreground">
                {bookings.length === 0
                  ? 'No bookings'
                  : `${bookings.length} ${bookings.length === 1 ? 'booking' : 'bookings'}, ${formatDollars(totalRevenue)}`}
              </span>
            </h4>
            {bookings.length > 0 && (
              <ul className="-mx-2 mt-1">
                {bookings.map(({ id, guestName, propertyName, arrival, departure, amount }) => (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => openModal({ type: 'booking', bookingId: id, guestName })}
                      className={cn(ROW, 'flex-col sm:flex-row sm:items-center sm:justify-between')}
                    >
                      <span className="min-w-0 truncate">
                        <span className="font-medium">{guestName}</span>
                        <span className="text-muted-foreground"> at {propertyName}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-3 tabular-nums">
                        <span className="text-xs text-muted-foreground">{formatStay(arrival, departure)}</span>
                        <span className="font-medium">{formatDollars(amount)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </section>
    </div>
  )
}

export const SameDatesSearch = () => {
  const [isOpen, setIsOpen] = useState(false)
  const [from, setFrom] = useState<DayOfYear>({ month: '7', day: '1' })
  const [to, setTo] = useState<DayOfYear>({ month: '7', day: '7' })
  const [yearsBack, setYearsBack] = useState('4')
  const [results, setResults] = useState<SameDatesYear[] | null>(null)
  const [state, setState] = useState<'idle' | 'searching' | 'failed'>('idle')

  const search = async () => {
    setState('searching')
    const params = new URLSearchParams({
      startMonth: from.month,
      startDay: from.day,
      endMonth: to.month,
      endDay: to.day,
      yearsBack,
    })
    const response = await api.request<{ results: SameDatesYear[] }>(`/guests/recurring-search?${params}`)
    if (response.success) setResults(response.data.results)
    setState(response.success ? 'idle' : 'failed')
  }

  return (
    <section className={CARD}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className={cn('flex w-full cursor-pointer items-center justify-between gap-4 text-left font-semibold', CARD_HEADER)}
      >
        Find guests who come back on the same dates
        <ChevronDown className={cn('size-4 shrink-0 text-muted-foreground transition-transform', !isOpen && '-rotate-90')} aria-hidden />
      </button>

      {isOpen && (
        <div className={cn('space-y-6 border-t border-border', CARD_INSET)}>
          <form
            className="flex flex-wrap items-end gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              search()
            }}
          >
            <DayField id="repeat-from" label="From" value={from} onChange={setFrom} />
            <DayField id="repeat-to" label="To" value={to} onChange={setTo} />
            <div>
              <Label htmlFor="repeat-years" className="mb-1.5 text-xs text-muted-foreground">
                Years to search
              </Label>
              <Select value={yearsBack} onValueChange={setYearsBack}>
                <SelectTrigger id="repeat-years" className="h-8 w-20 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {YEARS_TO_SEARCH.map((years) => (
                    <SelectItem key={years} value={years}>
                      {years}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" loading={state === 'searching'} loadingText="Searching" size="sm">
              Search
            </Button>
          </form>

          {state === 'failed' ? (
            <p role="alert" className="text-sm text-danger-fg">
              The search didn't work. Try again in a moment.
            </p>
          ) : (
            results && <Results results={results} />
          )}
        </div>
      )}
    </section>
  )
}
