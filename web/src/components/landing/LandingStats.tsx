import useSWR from 'swr'
import { api } from '@/lib/api'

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

export function LandingStats() {
  const { data } = useSWR('landing-totals', fetchTotals, { revalidateOnFocus: false, shouldRetryOnError: false })
  // no totals is better than wrong ones
  if (!data?.revenue) return null

  const stats = [
    { value: `$${data.revenue / MILLION}M+`, label: 'in booking revenue' },
    { value: `${data.reservations.toLocaleString()}+`, label: 'reservations' },
    { value: `${data.nights.toLocaleString()}+`, label: 'nights' },
    { value: `${data.properties}+`, label: 'properties' },
  ]

  return (
    <section className="landing-section-primary border-y border-landing-fg/5">
      <dl className="max-w-5xl mx-auto px-4 md:px-6 py-10 grid grid-cols-2 md:grid-cols-4 gap-y-8 md:divide-x md:divide-landing-fg/10">
        {stats.map(({ value, label }) => (
          <div key={label} className="flex flex-col-reverse text-center px-4">
            <dt className="mt-1 text-sm text-landing-caption">{label}</dt>
            <dd className="landing-serif text-3xl md:text-4xl font-semibold text-landing-fg tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
