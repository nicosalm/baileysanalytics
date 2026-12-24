import useSWR from 'swr'
import { api } from '@/lib/api'
import { SITE_BAND_SMALL, SITE_COLUMN, SITE_NAVY } from '@/lib/site'
import { cn } from '@/lib/utils'

// already rounded down by the API
interface LandingTotals {
  revenue: number
  reservations: number
  nights: number
  properties: number
}

const MILLION = 1_000_000

const fetchTotals = async () => {
  const result = await api.request<LandingTotals>('/public/totals')
  if (!result.success) throw new Error(result.error)
  return result.data
}

const STATS: { label: string; format: (totals: LandingTotals) => string }[] = [
  { label: 'in booking revenue', format: ({ revenue }) => `$${revenue / MILLION}M+` },
  { label: 'reservations', format: ({ reservations }) => `${reservations.toLocaleString()}+` },
  { label: 'nights', format: ({ nights }) => `${nights.toLocaleString()}+` },
  { label: 'properties', format: ({ properties }) => `${properties}+` },
]

export function LandingStats() {
  const { data, error } = useSWR('landing-totals', fetchTotals, { revalidateOnFocus: false, shouldRetryOnError: false })
  // no totals is better than wrong ones
  if (error || (data && !data.revenue)) return null

  return (
    <section aria-label="Totals from the hosts who use Baileys" className={SITE_NAVY}>
      <dl className={cn(SITE_COLUMN, SITE_BAND_SMALL, 'relative z-[2] grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4')}>
        {STATS.map(({ label, format }) => (
          <div key={label} className="flex flex-col-reverse justify-end">
            <dt className="mt-1 text-sm text-muted-foreground">{label}</dt>
            {/* the space is held while the totals load, so nothing below moves */}
            <dd className="text-3xl font-semibold tracking-tight tabular-nums text-foreground md:text-4xl">
              {data ? format(data) : '\u00a0'}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
