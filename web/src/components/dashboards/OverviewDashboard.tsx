import { Dot } from '@/components/Dot'
import { useMemo, useCallback, useState } from 'react'
import { formatStay } from '@/utils/formatters'
import { OwnerRezLink } from '@/components/OwnerRezLink'
import { CARD, CARD_INSET, CARD_SPLIT } from '@/lib/layout'
import { NoBookings } from '@/components/NoBookings'
import { useDashboardBatch, useGoalProgress, usePacing } from '@/hooks/use-api'
import { useTagIds, usePropertyIds } from '@/hooks/use-dashboard-utils'
import { useOpenPeriod } from '@/hooks/use-open-period'
import { dashboardLink } from '@/hooks/use-view-param'
import { formatDollars, formatPercentage, formatDateDisplay } from '@baileys/utils'
import { TrendingUp, DollarSign, Users, Calendar, Clock, Percent, LogIn, LogOut, BedDouble } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { MetricCard } from '@/components/MetricCard'
import { PacingSummary } from '@/components/pacing/PacingSummary'
import { ChartWrapper } from '@/components/ChartWrapper'
import { StateWrapper } from '@/components/StateWrapper'
import { RevenueByPropertyChart, type PropertyRevenue } from '@/components/charts/RevenueByPropertyChart'
import { useDashboard } from '@/contexts/dashboard'
import { useModal } from '@/contexts/modal'
import type { DashboardTab } from '@/types/dashboard'
import { getPlatformColor } from '@/lib/theme'
import { getMonthlyGoalValue } from '@/utils/goals'
import { cn } from '@/lib/utils'
import { detectGranularity } from '@/utils/chart-helpers'
import { Button } from '@/components/ui/button'
import { Pagination } from '@/components/Pagination'
import { useNavigate, Link } from 'react-router-dom'
import { RankedBars } from '@/components/charts/RankedBars'
import { ResultPanel } from '@/components/lead/ResultPanel'
import { compareStat } from '@/components/lead/compare'
import { METRIC_DEFINITIONS } from '@/lib/metric-definitions'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Badge } from '@/components/ui/badge'

interface RecentActivity {
  id: string
  type: 'booking' | 'inquiry'
  description: string
  timestamp: string
  value?: number | null
  ownerrezBookingId?: number | null
  ownerrezGuestId?: string | null
  ownerrezInquiryId?: number | null
  guestName?: string | null
  platform?: string | null
  status?: string
  metadata?: { arrival?: string; departure?: string }
}

interface BookingSourceItem {
  source: string
  count: number
  revenue?: number
}

interface RevenueBucket {
  date: string
  revenue: number
}

interface UpcomingBooking {
  id: string
  ownerrezBookingId: string | null
  guestName: string
  propertyName: string
  type: 'check-in' | 'check-out' | 'in-house'
  arrival: string
  departure: string
  amount: number
  isToday: boolean
  isThisWeek: boolean
}

const GOAL_METRIC_CONFIG: Record<string, { label: string; icon: LucideIcon; format: string }> = {
  revenue: { label: 'Revenue', icon: DollarSign, format: 'currency' },
  bookings: { label: 'Bookings', icon: Calendar, format: 'number' },
  occupancy: { label: 'Occupancy', icon: Percent, format: 'percent' },
  guests: { label: 'Guests', icon: Users, format: 'number' },
  avgBookingValue: { label: 'Average booking value', icon: DollarSign, format: 'currency' },
  repeatRate: { label: 'Repeat guests', icon: TrendingUp, format: 'percent' },
  avgStayLength: { label: 'Average stay', icon: Clock, format: 'nights' },
}

const REVENUE_CHART_HEIGHT = 384

const formatCount = (count: number) => count.toLocaleString()

const formatGoalValue = (value: number, format: string) => {
  switch (format) {
    case 'currency':
      return `$${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
    case 'percent':
      return `${value.toFixed(1)}%`
    case 'nights':
      return `${value.toFixed(1)}`
    default:
      return String(Math.round(value))
  }
}

export const OverviewDashboard = () => {
  const { filters, comparison } = useDashboard()
  const { openModal } = useModal()
  const tagIds = useTagIds()
  const navigate = useNavigate()

  const openDashboard = (tab: DashboardTab) => navigate(dashboardLink(tab, window.location.search))

  const handleActivityClick = useCallback(
    (activity: RecentActivity) => {
      if (activity.type === 'booking' && (activity.ownerrezGuestId || activity.guestName)) {
        openModal({
          type: 'guest',
          guestId: activity.ownerrezGuestId ? `or_${activity.ownerrezGuestId}` : `name_${activity.guestName!.toLowerCase().trim()}`,
          guestName: activity.guestName || 'Unknown',
        })
      }
    },
    [openModal],
  )

  const { data: goalProgressData, isLoading: goalsLoading } = useGoalProgress()
  const revenueGoal = getMonthlyGoalValue(goalProgressData, 'revenue')
  const propertyIds = usePropertyIds()

  const { data, error, isLoading } = useDashboardBatch(
    'overview',
    filters.dateRange.from,
    filters.dateRange.to,
    tagIds,
    comparison?.range.from,
    comparison?.range.to,
    propertyIds,
  )

  // everything on the page is drawn at once, so nothing arrives late and pushes the rest down
  const pacing = usePacing(tagIds, propertyIds)
  const isSettling = isLoading || (goalsLoading && !goalProgressData) || (pacing.isLoading && !pacing.data)

  const charts = data?.charts
  const metrics = data?.metrics

  const hasNoBookings = metrics?.bookings.current === 0

  const revenueDates: string[] = useMemo(
    () => (charts?.revenueLastWeek ?? []).map(({ date }: RevenueBucket) => date),
    [charts?.revenueLastWeek],
  )
  // an answer cached before the server sent the split has only the total
  const revenueByProperty: PropertyRevenue[] = useMemo(
    () =>
      charts?.revenueByProperty ?? [
        { propertyName: 'Revenue', amounts: (charts?.revenueLastWeek ?? []).map(({ revenue }: RevenueBucket) => revenue) },
      ],
    [charts?.revenueByProperty, charts?.revenueLastWeek],
  )
  const revenueGranularity = detectGranularity(revenueDates)

  const openPeriod = useOpenPeriod(revenueGranularity)

  const enabledGoals = useMemo(() => {
    if (!goalProgressData) return []
    return goalProgressData
      .map((g) => {
        const config = GOAL_METRIC_CONFIG[g.metricKey]
        if (!config) return null
        return {
          metricKey: g.metricKey,
          current: g.currentValue,
          target: g.targetValue,
          pct: g.progress,
          periodLabel: g.periodLabel,
          config,
        }
      })
      .filter(Boolean) as Array<{
      metricKey: string
      current: number
      target: number
      pct: number
      periodLabel: string
      config: (typeof GOAL_METRIC_CONFIG)[string]
    }>
  }, [goalProgressData])

  if (isSettling || error || !data) {
    return (
      <StateWrapper
        loading={isSettling}
        error={error}
        empty={!data && !isSettling && !error}
        emptyMessage="No data for these dates"
        onRetry={() => window.location.reload()}
        minHeight={400}
        className="py-12"
      >
        <div />
      </StateWrapper>
    )
  }

  const { recentActivity } = data

  return (
    <div className="space-y-6">
      {hasNoBookings ? (
        <NoBookings
          note={metrics.revenue.operatingExpenses > 0 && `Operating expenses were ${formatDollars(metrics.revenue.operatingExpenses)}.`}
        />
      ) : (
        <div className={CARD_SPLIT}>
          <ResultPanel
            result={{
              revenue: metrics.revenue.current,
              platformFees: metrics.revenue.platformFees,
              taxes: metrics.revenue.taxes,
              operatingExpenses: metrics.revenue.operatingExpenses,
              netRevenue: metrics.revenue.net,
              operatingProfit: metrics.revenue.operatingProfit,
            }}
            comparison={comparison}
            previous={metrics.revenue.operatingExpenses > 0 ? metrics.revenue.previousOperatingProfit : undefined}
            onOpen={() => openDashboard('financial')}
          />
          <div className="grid grid-cols-2 gap-3 md:gap-4">
            <MetricCard
              label="Revenue"
              value={formatDollars(metrics.revenue.current)}
              tooltip={METRIC_DEFINITIONS.revenue}
              onClick={() => openDashboard('financial')}
              {...compareStat({
                value: metrics.revenue.current,
                previous: metrics.revenue.previous,
                comparison,
                format: formatDollars,
              })}
            />
            <MetricCard
              label="Bookings"
              value={formatCount(metrics.bookings.current)}
              tooltip={METRIC_DEFINITIONS.bookings}
              note={metrics.bookings.upcoming > 0 && `${formatCount(metrics.bookings.upcoming)} upcoming`}
              onClick={() => openDashboard('properties')}
              {...compareStat({
                value: metrics.bookings.current,
                previous: metrics.bookings.previous,
                comparison,
                format: formatCount,
              })}
            />
            <MetricCard
              label="Occupancy"
              value={formatPercentage(metrics.occupancy.current, 1)}
              share={{
                value: metrics.occupancy.current,
                previous: comparison && metrics.occupancy.previous > 0 ? metrics.occupancy.previous : undefined,
              }}
              tooltip={METRIC_DEFINITIONS.occupancy}
              onClick={() => openDashboard('occupancy')}
              {...compareStat({
                value: metrics.occupancy.current,
                previous: metrics.occupancy.previous,
                comparison,
                format: (rate) => formatPercentage(rate, 1),
              })}
            />
            <MetricCard
              label="Guests"
              value={formatCount(metrics.guests.total)}
              tooltip={METRIC_DEFINITIONS.guests}
              note={`${formatCount(metrics.guests.newThisMonth)} ${metrics.guests.newThisMonth === 1 ? 'new guest' : 'new guests'}`}
              onClick={() => openDashboard('guests')}
              {...compareStat({
                value: metrics.guests.total,
                previous: metrics.guests.previous,
                comparison,
                format: formatCount,
              })}
            />
          </div>
        </div>
      )}

      <PacingSummary tagIds={tagIds} propertyIds={propertyIds} onOpen={() => openDashboard('occupancy')} />

      {!hasNoBookings && (
        <div className={CARD_SPLIT}>
          <ChartWrapper
            title="Revenue by property"
            height={REVENUE_CHART_HEIGHT}
            noData={revenueDates.length === 0}
            noDataMessage="No revenue in these dates"
          >
            <RevenueByPropertyChart
              dates={revenueDates}
              properties={revenueByProperty}
              goal={revenueGranularity === 'Monthly' ? revenueGoal : null}
              onDateClick={openPeriod}
            />
          </ChartWrapper>

          <ChartWrapper title="Bookings by platform" height="auto" noData={charts.bookingsBySource.length === 0}>
            <RankedBars
              format={(count) => `${formatCount(count)} ${count === 1 ? 'booking' : 'bookings'}`}
              rows={charts.bookingsBySource.map((item: BookingSourceItem, index: number) => ({
                name: item.source,
                value: Number(item.count),
                color: getPlatformColor(item.source, index),
                detail: item.revenue ? `${formatDollars(item.revenue)} in revenue` : undefined,
              }))}
            />
          </ChartWrapper>
        </div>
      )}

      <div className={hasNoBookings ? undefined : CARD_SPLIT}>
        {!hasNoBookings && (
          <div className={cn(CARD, CARD_INSET, 'flex flex-col')}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold">Recent activity</h2>
              </div>
            </div>
            <div className="relative min-h-80 flex-1">
              <div className="max-h-96 divide-y divide-border overflow-y-auto overflow-x-hidden px-2 -mx-2 lg:absolute lg:inset-0 lg:max-h-none">
                {recentActivity && recentActivity.length > 0 ? (
                  recentActivity.map((activity: RecentActivity) => {
                    const isCancelled = activity.status === 'canceled'
                    const isInquiry = activity.type === 'inquiry'
                    const isClickable = activity.type === 'booking' && (activity.ownerrezGuestId || activity.guestName)
                    return (
                      <div
                        key={activity.id}
                        className={cn('relative flex items-center justify-between py-3 px-2 -mx-2', isClickable && ROW_HOVER)}
                      >
                        <div className="flex-1 min-w-0 mr-2">
                          <div className="flex items-center gap-2">
                            <RowTitle
                              onClick={isClickable ? () => handleActivityClick(activity) : undefined}
                              className={isCancelled ? 'text-muted-foreground' : undefined}
                            >
                              {activity.description}
                            </RowTitle>
                            {isInquiry && <Badge variant="neutral">Inquiry</Badge>}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 mt-0.5 text-xs text-muted-foreground">
                            <span>{formatDateDisplay(activity.timestamp)}</span>
                            {activity.metadata?.arrival && activity.metadata?.departure && (
                              <>
                                <span>Stay {formatStay(activity.metadata.arrival, activity.metadata.departure)}</span>
                              </>
                            )}
                            {activity.platform && (
                              <span className="inline-flex items-center gap-1">
                                <Dot color={getPlatformColor(activity.platform)} />
                                {activity.platform}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {activity.value != null && activity.value > 0 && (
                            <div className={`text-sm font-medium tabular-nums ${isCancelled ? 'text-muted-foreground line-through' : ''}`}>
                              {formatDollars(activity.value)}
                            </div>
                          )}
                          {activity.ownerrezBookingId ? (
                            <OwnerRezLink record="bookings" id={activity.ownerrezBookingId} />
                          ) : activity.ownerrezInquiryId ? (
                            <OwnerRezLink record="inquiries" id={activity.ownerrezInquiryId} />
                          ) : null}
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <p className="py-8 text-center text-sm text-muted-foreground">No bookings or inquiries in these dates</p>
                )}
              </div>
            </div>
          </div>
        )}
        <div className={hasNoBookings ? 'grid grid-cols-1 items-start gap-6 lg:grid-cols-2' : 'flex flex-col gap-6'}>
          <div className={cn(CARD, CARD_INSET)}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold">Goals</h2>
              </div>
              {enabledGoals.length > 0 && (
                <Button asChild variant="ghost" size="sm" className="-my-1 -mr-3 text-muted-foreground">
                  <Link to="/settings?tab=goals">Edit</Link>
                </Button>
              )}
            </div>
            {enabledGoals.length > 0 ? (
              <ul className="space-y-4 max-h-80 overflow-y-auto">
                {enabledGoals.map((goal) => (
                  <li key={goal.metricKey}>
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="min-w-0 truncate text-sm">
                        <span className="font-medium text-foreground">{goal.config.label}</span>
                        <span className="text-muted-foreground">, {goal.periodLabel}</span>
                      </span>
                      <span className="shrink-0 text-sm tabular-nums">
                        {formatGoalValue(goal.current, goal.config.format)}
                        <span className="text-muted-foreground"> of {formatGoalValue(goal.target, goal.config.format)}</span>
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="h-1.5 flex-1 rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-[width] duration-500"
                          style={{ width: `${Math.min(goal.pct, 100)}%` }}
                        />
                      </div>
                      <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">{Math.round(goal.pct)}%</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="py-8 text-center text-sm text-muted-foreground">
                <p>No goals</p>
                <Link to="/settings?tab=goals" className="mt-1 inline-block text-primary underline-offset-2 hover:underline">
                  Set goals
                </Link>
              </div>
            )}
          </div>
          {data.upcoming && data.upcoming.length > 0 && <UpcomingSection upcoming={data.upcoming} />}
        </div>
      </div>
    </div>
  )
}

const ROW_HOVER = 'hover:bg-muted/50 transition-colors'

// the title's button covers its whole row, so a click anywhere opens it and the keyboard reaches it
const RowTitle = ({ onClick, className, children }: { onClick?: () => void; className?: string; children: React.ReactNode }) => {
  const text = cn('block max-w-full truncate text-left text-sm font-medium', className)
  if (!onClick) return <p className={text}>{children}</p>
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        text,
        'cursor-pointer outline-none after:absolute after:inset-0 focus-visible:after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring',
      )}
    >
      {children}
    </button>
  )
}

const UPCOMING_PAGE_SIZE = 5
// the list keeps room for a full page, so changing the dates doesn't resize the card
const UPCOMING_ROW_HEIGHT = 61

// the icon shape and label tell the three states apart, so they share one neutral treatment
const UPCOMING_TYPE_STYLES: Record<UpcomingBooking['type'], { icon: LucideIcon; label: string }> = {
  'check-in': { icon: LogIn, label: 'Check-in' },
  'in-house': { icon: BedDouble, label: 'Staying until' },
  'check-out': { icon: LogOut, label: 'Check-out' },
}

const UpcomingSection = ({ upcoming }: { upcoming: UpcomingBooking[] }) => {
  const [filter, setFilter] = useState<'all' | 'today' | 'week' | 'month'>('week')
  const [page, setPage] = useState(1)
  const { openModal } = useModal()

  const filtered = useMemo(() => {
    switch (filter) {
      case 'today':
        return upcoming.filter((b: UpcomingBooking) => b.isToday)
      case 'week':
        return upcoming.filter((b: UpcomingBooking) => b.isThisWeek)
      case 'month':
        return upcoming
      default:
        return upcoming
    }
  }, [upcoming, filter])

  // reset page when filter changes
  const handleFilterChange = useCallback((key: typeof filter) => {
    setFilter(key)
    setPage(1)
  }, [])

  const paginated = filtered.slice((page - 1) * UPCOMING_PAGE_SIZE, page * UPCOMING_PAGE_SIZE)

  return (
    <div className={cn(CARD, CARD_INSET)}>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:max-xl:flex-col lg:max-xl:items-start">
        <h2 className="text-lg font-semibold">Arrivals and departures</h2>
        <SegmentedControl
          label="Arrival window"
          value={filter}
          onChange={handleFilterChange}
          options={[
            { value: 'today', label: 'Today' },
            { value: 'week', label: 'Week' },
            { value: 'month', label: 'Month' },
          ]}
        />
      </div>
      <div className="divide-y divide-border" style={{ minHeight: UPCOMING_PAGE_SIZE * UPCOMING_ROW_HEIGHT }}>
        {paginated.length > 0 ? (
          paginated.map((booking: UpcomingBooking) => {
            const style = UPCOMING_TYPE_STYLES[booking.type]
            const Icon = style.icon
            const dateLabel = booking.type === 'check-in' ? booking.arrival : booking.departure
            return (
              <div key={booking.id} className={cn('relative flex items-center justify-between py-3 px-2 -mx-2', ROW_HOVER)}>
                <div className="mr-3 flex min-w-0 items-center gap-3">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-muted">
                    <Icon className="size-4 text-muted-foreground" aria-hidden />
                  </div>
                  <div className="min-w-0">
                    <RowTitle onClick={() => openModal({ type: 'booking', bookingId: booking.id, guestName: booking.guestName })}>
                      {booking.guestName}
                    </RowTitle>
                    <div className="text-xs text-muted-foreground truncate">
                      {style.label} {formatDateDisplay(dateLabel)} at {booking.propertyName}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {booking.amount > 0 && (
                    <span className="text-sm font-medium tabular-nums text-foreground">{formatDollars(booking.amount)}</span>
                  )}
                  {booking.ownerrezBookingId && <OwnerRezLink record="bookings" id={booking.ownerrezBookingId} />}
                </div>
              </div>
            )
          })
        ) : (
          <div className="text-center py-6 text-muted-foreground">
            <p className="text-sm">
              {filter === 'today'
                ? 'No arrivals or departures today'
                : filter === 'week'
                  ? 'No arrivals or departures this week'
                  : 'No arrivals or departures this month'}
            </p>
          </div>
        )}
      </div>
      <div className="min-h-12">
        <Pagination
          currentPage={page}
          totalPages={Math.ceil(filtered.length / UPCOMING_PAGE_SIZE)}
          totalItems={filtered.length}
          pageSize={UPCOMING_PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>
    </div>
  )
}
