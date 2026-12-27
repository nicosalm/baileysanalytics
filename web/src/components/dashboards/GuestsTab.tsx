import { useMemo } from 'react'
import { Dot } from '@/components/Dot'
import { ChartWrapper } from '@/components/ChartWrapper'
import { NoBookings } from '@/components/NoBookings'
import { StateWrapper } from '@/components/StateWrapper'
import { RankedBars } from '@/components/charts/RankedBars'
import { GuestList } from '@/components/guests/GuestList'
import { SameDatesSearch } from '@/components/guests/SameDatesSearch'
import { compareStat } from '@/components/lead/compare'
import { LeadChange, ShareBar } from '@/components/lead/LeadPanel'
import { StatItem } from '@/components/lead/StatStrip'
import { useDashboard } from '@/contexts/dashboard'
import { useTheme } from '@/contexts/theme'
import { useDashboardBatch } from '@/hooks/use-api'
import { usePropertyIds, useTagIds } from '@/hooks/use-dashboard-utils'
import { CARD, CARD_INSET } from '@/lib/layout'
import { METRIC_DEFINITIONS } from '@/lib/metric-definitions'
import { getPlatformColor, getTagColor } from '@/lib/theme'
import { cn } from '@/lib/utils'
import type { GuestSourceData, GuestTagDistribution } from '@/types/api'
import { formatDollars } from '@/utils/formatters'

const MAX_TAGS = 15
const TAGS_HEIGHT = 320

const formatCount = (count: number) => count.toLocaleString()
const formatNights = (nights: number) => `${nights.toFixed(1)} nights`
const countGuests = (count: number) => `${formatCount(count)} ${count === 1 ? 'guest' : 'guests'}`

export const GuestsTab = () => {
  const { filters, comparison, toggleTag } = useDashboard()
  const { resolvedTheme } = useTheme()

  const { data, error, isLoading } = useDashboardBatch(
    'guests',
    filters.dateRange.from,
    filters.dateRange.to,
    useTagIds(),
    comparison?.range.from,
    comparison?.range.to,
    usePropertyIds(),
  )
  const current = data?.current ?? data
  const previous = comparison ? data?.previous?.metrics : null

  // biome-ignore lint/correctness/useExhaustiveDependencies: the colors are read from the theme
  const platforms = useMemo(
    () =>
      (current?.metrics.guestsBySource ?? []).map(({ source, count, revenue }: GuestSourceData, i: number) => ({
        name: source,
        value: count,
        color: getPlatformColor(source, i),
        detail: revenue ? `${formatDollars(revenue)} in revenue` : undefined,
      })),
    [current, resolvedTheme],
  )

  if (isLoading || error || !current) {
    return (
      <StateWrapper
        loading={isLoading}
        error={error}
        empty={!current && !isLoading && !error}
        emptyMessage="No guest data"
        onRetry={() => window.location.reload()}
        minHeight={400}
        className="py-12"
      >
        <div />
      </StateWrapper>
    )
  }

  const { metrics } = current
  if (metrics.totalGuests === 0) return <NoBookings />

  const newGuests = metrics.totalGuests - metrics.repeatGuests
  const tags: GuestTagDistribution[] = (metrics.tagDistribution ?? []).slice(0, MAX_TAGS)

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className={cn(CARD, CARD_INSET, 'flex flex-col')}>
          <h2 className="text-lg font-semibold">Guests</h2>
          <p className="mt-4 text-4xl font-semibold tracking-tight tabular-nums">{formatCount(metrics.totalGuests)}</p>
          <p className="mb-6 mt-1 min-h-5 text-sm text-muted-foreground">
            {comparison && previous?.totalGuests > 0 && (
              <LeadChange value={metrics.totalGuests} previous={previous.totalGuests} comparison={comparison} format={formatCount} />
            )}
          </p>
          <ShareBar
            fill="bg-metric-profit"
            parts={[
              { label: 'Repeat guests', value: metrics.repeatGuests, display: formatCount(metrics.repeatGuests) },
              { label: 'New guests', value: newGuests, display: formatCount(newGuests) },
            ]}
          />
          <div className="mt-auto pt-6">
            <dl className="grid grid-cols-2 gap-4 border-t border-border pt-5">
              <div>
                <StatItem
                  label="Average stay"
                  tooltip={METRIC_DEFINITIONS.avgStay}
                  value={formatNights(metrics.avgStayLength)}
                  {...compareStat({
                    value: metrics.avgStayLength,
                    previous: previous?.avgStayLength,
                    comparison,
                    format: formatNights,
                  })}
                />
              </div>
              <div>
                <StatItem
                  label="Revenue per guest"
                  tooltip={METRIC_DEFINITIONS.revenuePerGuest}
                  value={formatDollars(metrics.avgSpend)}
                  {...compareStat({ value: metrics.avgSpend, previous: previous?.avgSpend, comparison, format: formatDollars })}
                />
              </div>
            </dl>
          </div>
        </section>

        <ChartWrapper title="Guests by platform" height="auto" noData={platforms.length === 0}>
          <RankedBars format={countGuests} rows={platforms} />
        </ChartWrapper>

        <ChartWrapper title="Guest tags" height={TAGS_HEIGHT} noData={tags.length === 0} noDataMessage="No tags">
          <div className="-mx-2 h-full space-y-1 overflow-y-auto">
            {tags.map((tag) => {
              const name = tag.name || 'Unknown'
              const share = Math.min(100, (tag.count / metrics.totalGuests) * 100)
              const isChosen = filters.selectedTags.some(({ id }) => id === tag.id)
              return (
                <button
                  type="button"
                  key={tag.id}
                  aria-pressed={isChosen}
                  className={cn(
                    'block w-full cursor-pointer rounded-lg px-2 py-1.5 text-left transition-colors',
                    isChosen ? 'bg-primary/10 ring-1 ring-inset ring-primary/20' : 'hover:bg-muted/50',
                  )}
                  onClick={() => toggleTag({ id: tag.id, name, type: 'custom', color: tag.color })}
                  title={isChosen ? `Remove "${name}" filter` : `Filter by "${name}"`}
                >
                  <span className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2 font-medium">
                      <Dot color={getTagColor(tag)} />
                      <span className="truncate">{name}</span>
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {countGuests(tag.count)}
                      <span className="ml-2 text-xs text-muted-foreground">{share.toFixed(0)}%</span>
                    </span>
                  </span>
                  <span className="block h-1.5 rounded-full bg-muted" aria-hidden>
                    <span className="block h-full rounded-full bg-primary" style={{ width: `${share}%` }} />
                  </span>
                </button>
              )
            })}
          </div>
        </ChartWrapper>
      </div>

      <SameDatesSearch />
      <GuestList guests={current.guests} />
    </div>
  )
}
