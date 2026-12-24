import { Dot } from '@/components/Dot'
import { format, parseISO } from '@baileys/utils'

interface StayLineProps {
  arrival: string
  departure: string
  nights: number
  guests: number
}

const End = ({ label, date }: { label: string; date: string }) => {
  const day = parseISO(date)
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1">
        <span className="block text-xl font-semibold tracking-tight whitespace-nowrap tabular-nums">{format(day, 'EEE, MMM d')}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{format(day, 'yyyy')}</span>
      </dd>
    </div>
  )
}

const count = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`

// a stay drawn from the day the guest arrives to the day they leave
export const StayLine = ({ arrival, departure, nights, guests }: StayLineProps) => (
  <dl className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 sm:gap-6">
    <End label="Check-in" date={arrival} />
    <div className="text-center">
      <dt className="sr-only">Length of stay</dt>
      <dd className="text-sm font-medium tabular-nums">{count(nights, 'night')}</dd>
      <div className="my-1.5 flex items-center" aria-hidden>
        <Dot className="bg-foreground" />
        <span className="h-0.5 flex-1 bg-foreground/30" />
        <Dot className="bg-foreground" />
      </div>
      {guests > 0 && <dd className="text-xs text-muted-foreground tabular-nums">{count(guests, 'guest')}</dd>}
    </div>
    <End label="Check-out" date={departure} />
  </dl>
)
