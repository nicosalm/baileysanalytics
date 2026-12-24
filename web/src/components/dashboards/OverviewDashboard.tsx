import { Dot } from '@/components/Dot'
import { useMemo, useCallback, useState } from 'react'
import { formatStay } from '@/utils/formatters'
import { OwnerRezLink } from '@/components/OwnerRezLink'
import { CARD, CARD_INSET, CARD_SPLIT } from '@/lib/layout'
import { useDashboardBatch, useGoalProgress, usePacing, useSeasons } from '@/hooks/use-api'
import { useTagIds, usePropertyIds, useErrorToast } from '@/hooks/use-dashboard-utils'
import {
  formatCurrency,
  formatCompactCurrency,
  formatPercentage,
  formatDateDisplay,
  formatDateISO,
  subDays,
  startOfYear,
  endOfYear,
  subYears,
} from '@baileys/utils'
import { TrendingUp, DollarSign, Users, Calendar, Clock, Percent, Settings, AlertCircle, LogIn, LogOut, BedDouble } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { MetricCard } from '@/components/MetricCard'
import { PacingSummary } from '@/components/pacing/PacingSummary'
import { ChartWrapper } from '@/components/ChartWrapper'
import { StateWrapper } from '@/components/StateWrapper'
import { XAxis, YAxis, CartesianGrid, Tooltip, AreaChart, Area, ReferenceLine, ResponsiveContainer } from 'recharts'
import type { TooltipContentProps } from 'recharts'
import { useDashboard } from '@/contexts/dashboard'
import { useModal } from '@/contexts/modal'
import { useTheme } from '@/contexts/theme'
import { getPlatformColor, getChartColor, CHART_INFRA } from '@/lib/theme'
import { getMonthlyGoalValue } from '@/utils/goals'
import { cn } from '@/lib/utils'
import { chartFormatters, detectGranularity } from '@/utils/chart-helpers'
import { Button } from '@/components/ui/button'
import { Pagination } from '@/components/Pagination'
import { useNavigate, Link } from 'react-router-dom'
import { RankedBars } from '@/components/charts/RankedBars'
import { ResultPanel } from '@/components/lead/ResultPanel'
import { StatStrip } from '@/components/lead/StatStrip'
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

interface TopProperty {
  name: string
  code?: string
  revenue: number
  [key: string]: unknown
}

interface RevenueLastWeekItem {
  day?: string
  date?: string
  month?: string
  revenue?: number
  propertyName?: string
  property?: string
  propertyId?: string
  name?: string
}

interface RevenueChartLegendItem {
  name: string
  color: string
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

const REVENUE_THRESHOLD_RATIO = 0.2
const MAX_INDIVIDUAL_PROPERTIES = 8
const MIN_OTHER_REVENUE_PORTION = 0.2
const TOP_PROPERTIES_DEFAULT_PORTION = 0.8

const GOAL_METRIC_CONFIG: Record<string, { label: string; icon: LucideIcon; format: string }> = {
  revenue: { label: 'Revenue', icon: DollarSign, format: 'currency' },
  bookings: { label: 'Bookings', icon: Calendar, format: 'number' },
  occupancy: { label: 'Occupancy', icon: Percent, format: 'percent' },
  guests: { label: 'Guests', icon: Users, format: 'number' },
  avgBookingValue: { label: 'Average booking value', icon: DollarSign, format: 'currency' },
  repeatRate: { label: 'Repeat guests', icon: TrendingUp, format: 'percent' },
  avgStayLength: { label: 'Average stay', icon: Clock, format: 'nights' },
}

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

const RevenueChartTooltip = ({ active, payload, label }: Partial<TooltipContentProps<number, string>>) => {
  if (active && payload?.length) {
    const total = payload.reduce((sum, entry) => sum + Number(entry.value ?? 0), 0)
    return (
      <div className="bg-card p-3 rounded-lg shadow-lg border border-border">
        <p className="font-semibold text-sm mb-2">{label}</p>
        <div className="space-y-1 text-xs">
          {payload
            .slice()
            .reverse()
            .map((entry, index) => (
              <div key={index} className="flex justify-between gap-4">
                <div className="flex items-center gap-1">
                  <Dot color={entry.color} />
                  <span className="text-muted-foreground">{entry.name}:</span>
                </div>
                <span className="font-medium">{formatCompactCurrency(Number(entry.value ?? 0))}</span>
              </div>
            ))}
          <div className="pt-1 mt-1 border-t border-border">
            <div className="flex justify-between gap-4 font-semibold">
              <span>Total:</span>
              <span className="text-foreground">{formatCompactCurrency(total)}</span>
            </div>
          </div>
        </div>
      </div>
    )
  }
  return null
}

export const OverviewDashboard = () => {
  const { filters, comparisonRange, comparisonMode, comparisonLabel, updateDateRange } = useDashboard()
  const { openModal } = useModal()
  const { resolvedTheme } = useTheme()
  const tagIds = useTagIds()
  const navigate = useNavigate()

  const { data: seasons = [] } = useSeasons()
  const hasActiveSeasons = seasons.some((s) => s.isActive)

  const handleMetricCardClick = useCallback(
    (tab: string) => {
      const currentParams = new URLSearchParams(window.location.search)
      const newPath = `/dashboard/${tab}${currentParams.toString() ? `?${currentParams.toString()}` : ''}`
      navigate(newPath)
    },
    [navigate],
  )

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
    comparisonRange?.from,
    comparisonRange?.to,
    propertyIds,
  )

  // everything on the page is drawn at once, so nothing arrives late and pushes the rest down
  const pacing = usePacing(tagIds, propertyIds)
  const isSettling = isLoading || (goalsLoading && !goalProgressData) || (pacing.isLoading && !pacing.data)

  useErrorToast(error, 'Failed to load overview data')

  const charts = data?.charts
  const metrics = data?.metrics

  const showEmptyNudge = metrics && Number(metrics.revenue.current) === 0 && metrics.bookings.current === 0

  const handleViewLastYear = useCallback(() => {
    const today = new Date()
    const lastYear = subYears(today, 1)
    updateDateRange({
      from: formatDateISO(startOfYear(lastYear)),
      to: formatDateISO(endOfYear(lastYear)),
    })
  }, [updateDateRange])

  const handleLast12Months = useCallback(() => {
    const today = new Date()
    updateDateRange({
      from: formatDateISO(subDays(today, 365)),
      to: formatDateISO(today),
    })
  }, [updateDateRange])

  const revenueChartData = useMemo(() => {
    if (!charts?.topProperties || !charts?.revenueLastWeek) return []

    const allSortedProps = charts.topProperties || []
    const topRevenue = allSortedProps[0]?.revenue || 0
    const revenueThreshold = topRevenue * REVENUE_THRESHOLD_RATIO

    const significantProps = allSortedProps.filter((p: TopProperty) => p.revenue >= revenueThreshold).slice(0, MAX_INDIVIDUAL_PROPERTIES)

    const topProps = significantProps.length > 0 ? significantProps : allSortedProps.slice(0, 5)
    const topPropsIndexMap = new Map<string, number>(topProps.map((p: TopProperty, i: number) => [p.name, i]))

    if (!charts.revenueLastWeek || charts.revenueLastWeek.length === 0) {
      return []
    }

    const dataByDate: Record<string, Record<string, number | string>> = {}

    charts.revenueLastWeek.forEach((item: RevenueLastWeekItem) => {
      const dateKey = item.date || item.day || item.month || ''
      if (!dataByDate[dateKey]) {
        dataByDate[dateKey] = {
          date: dateKey,
          displayDate: item.day || item.date || item.month || '',
          prop1: 0,
          prop2: 0,
          prop3: 0,
          prop4: 0,
          prop5: 0,
          prop6: 0,
          prop7: 0,
          prop8: 0,
          other: 0,
        }
      }
      dataByDate[dateKey].totalRevenue = (Number(dataByDate[dateKey].totalRevenue) || 0) + (item.revenue || 0)
    })

    const totalPropertyCount = metrics?.properties?.total || 0
    const topPropsRevenue = topProps.reduce((sum: number, p: TopProperty) => sum + (p.revenue || 0), 0)
    const allPropsRevenue = allSortedProps.reduce((sum: number, p: TopProperty) => sum + (p.revenue || 0), 0)
    const hasMoreProperties = totalPropertyCount > topProps.length || allSortedProps.length > topProps.length

    const hasPropertyData = charts.revenueLastWeek.some(
      (item: RevenueLastWeekItem) => item.propertyName || item.property || item.propertyId || item.name,
    )

    if (hasPropertyData) {
      charts.revenueLastWeek.forEach((item: RevenueLastWeekItem) => {
        const dateKey = item.date || item.day || item.month || ''
        const propName = item.propertyName

        if (!dataByDate[dateKey]) {
          dataByDate[dateKey] = {
            date: dateKey,
            displayDate: item.day || item.date || item.month || '',
            prop1: 0,
            prop2: 0,
            prop3: 0,
            prop4: 0,
            prop5: 0,
            prop6: 0,
            prop7: 0,
            prop8: 0,
            other: 0,
          }
        }

        const topIndex = propName != null ? (topPropsIndexMap.get(propName) ?? -1) : -1
        if (topIndex >= 0 && topIndex < MAX_INDIVIDUAL_PROPERTIES) {
          dataByDate[dateKey][`prop${topIndex + 1}`] = (Number(dataByDate[dateKey][`prop${topIndex + 1}`]) || 0) + (item.revenue || 0)
        } else if (propName) {
          dataByDate[dateKey].other = (Number(dataByDate[dateKey].other) || 0) + (item.revenue || 0)
        }
      })
    } else {
      Object.keys(dataByDate).forEach((dateKey) => {
        const periodRevenue = Number(dataByDate[dateKey].totalRevenue) || 0

        if (topPropsRevenue > 0) {
          const topPropsPortion = allPropsRevenue > 0 ? topPropsRevenue / allPropsRevenue : TOP_PROPERTIES_DEFAULT_PORTION
          const otherPortion = 1 - topPropsPortion

          topProps.forEach((prop: TopProperty, index: number) => {
            const propKey = `prop${index + 1}`
            const proportion = (prop.revenue || 0) / topPropsRevenue
            dataByDate[dateKey][propKey] = periodRevenue * proportion * topPropsPortion
          })

          if (hasMoreProperties) {
            const actualOtherPortion = Math.max(otherPortion, MIN_OTHER_REVENUE_PORTION)
            dataByDate[dateKey].other = periodRevenue * actualOtherPortion

            if (otherPortion < MIN_OTHER_REVENUE_PORTION) {
              const adjustmentFactor = (1 - MIN_OTHER_REVENUE_PORTION) / topPropsPortion
              topProps.forEach((_: unknown, index: number) => {
                const propKey = `prop${index + 1}`
                dataByDate[dateKey][propKey] = Number(dataByDate[dateKey][propKey]) * adjustmentFactor
              })
            }
          }
        } else if (periodRevenue > 0) {
          const numSlots = hasMoreProperties ? topProps.length + 1 : topProps.length
          const sharePerProp = periodRevenue / numSlots
          for (let i = 0; i < topProps.length; i++) {
            dataByDate[dateKey][`prop${i + 1}`] = sharePerProp
          }
          if (hasMoreProperties) {
            dataByDate[dateKey].other = sharePerProp
          }
        }
      })
    }

    return Object.values(dataByDate)
      .sort((a: Record<string, number | string>, b: Record<string, number | string>) => {
        return String(a.date).localeCompare(String(b.date))
      })
      .map((item: Record<string, number | string>) => {
        const { date, displayDate, totalRevenue, ...properties } = item
        return {
          week: String(displayDate || date)
            .replace(' 2025', '')
            .replace('2025-', ''),
          fullDate: String(date),
          ...properties,
        }
      })
  }, [charts?.topProperties, charts?.revenueLastWeek, metrics?.properties?.total, resolvedTheme])

  const revenueGranularity = useMemo(() => {
    if (!charts?.revenueLastWeek?.length) return 'Monthly' as const
    return detectGranularity(charts.revenueLastWeek, 'date')
  }, [charts?.revenueLastWeek])

  const handleRevenueChartClick = useCallback(
    (data: { activeLabel?: string | number }) => {
      if (!data?.activeLabel) return
      const clicked = revenueChartData.find((d: Record<string, string | number>) => d.week === data.activeLabel)
      if (!clicked) return

      const rawDate = String(clicked.fullDate)
      let granularity: 'daily' | 'weekly' | 'monthly' = 'monthly'
      if (revenueGranularity === 'Daily') granularity = 'daily'
      else if (revenueGranularity === 'Weekly') granularity = 'weekly'

      const [year, month, day] = rawDate.split('-')
      openModal({
        type: 'period',
        month,
        year,
        day,
        originalDate: rawDate,
        granularity,
      })
    },
    [revenueChartData, revenueGranularity, openModal],
  )

  const revenueChartAreas = useMemo(() => {
    if (!charts?.topProperties) return []

    const allSortedProps = charts.topProperties || []
    const topRevenue = allSortedProps[0]?.revenue || 0
    const revenueThreshold = topRevenue * REVENUE_THRESHOLD_RATIO

    const significantProps = allSortedProps.filter((p: TopProperty) => p.revenue >= revenueThreshold).slice(0, MAX_INDIVIDUAL_PROPERTIES)

    const topProps = significantProps.length > 0 ? significantProps : allSortedProps.slice(0, 5)
    const totalPropertyCount = metrics?.properties?.total || charts.topProperties?.length || 0
    const colors = Array.from({ length: 10 }, (_, i) => getChartColor(i))
    const otherColor = CHART_INFRA.reference

    const areas = []

    for (let i = 0; i < topProps.length && i < MAX_INDIVIDUAL_PROPERTIES; i++) {
      if (topProps[i]) {
        areas.push(
          <Area
            key={`prop${i + 1}`}
            type="monotone"
            dataKey={`prop${i + 1}`}
            stackId="1"
            stroke={colors[i]}
            fill={colors[i]}
            fillOpacity={AREA_OPACITY}
            name={topProps[i].code || topProps[i].name || `Property ${i + 1}`}
          />,
        )
      }
    }

    const otherCount = Math.max(0, totalPropertyCount - topProps.length)
    if (otherCount > 0) {
      areas.push(
        <Area
          key="other"
          type="monotone"
          dataKey="other"
          stackId="1"
          stroke={otherColor}
          fill={otherColor}
          fillOpacity={AREA_OPACITY}
          name={`Other (${otherCount})`}
        />,
      )
    }

    return areas
  }, [charts?.topProperties, charts?.revenueLastWeek, metrics?.properties?.total, resolvedTheme])

  const revenueChartLegendItems = useMemo(() => {
    if (!charts?.topProperties) return []

    const allSortedProps = charts.topProperties || []
    const topRevenue = allSortedProps[0]?.revenue || 0
    const revenueThreshold = topRevenue * REVENUE_THRESHOLD_RATIO

    const significantProps = allSortedProps.filter((p: TopProperty) => p.revenue >= revenueThreshold).slice(0, MAX_INDIVIDUAL_PROPERTIES)

    const topProps = significantProps.length > 0 ? significantProps : allSortedProps.slice(0, 5)
    const totalPropertyCount = metrics?.properties?.total || charts.topProperties?.length || 0
    const colors = Array.from({ length: 10 }, (_, i) => getChartColor(i))

    const items = topProps.slice(0, MAX_INDIVIDUAL_PROPERTIES).map((p: TopProperty, i: number) => ({
      name: p.code || p.name || `Property ${i + 1}`,
      color: colors[i],
    }))

    const otherCount = Math.max(0, totalPropertyCount - topProps.length)
    if (otherCount > 0) {
      items.push({
        name: `Other (${otherCount})`,
        color: CHART_INFRA.reference,
      })
    }

    return items
  }, [charts?.topProperties, charts?.revenueLastWeek, metrics?.properties?.total, resolvedTheme])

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
        emptyMessage="No data for the selected dates"
        onRetry={() => window.location.reload()}
        minHeight={400}
        className="py-12"
      >
        <div />
      </StateWrapper>
    )
  }

  const { recentActivity } = data

  const actualUpcoming = parseInt(metrics.bookings.upcoming, 10) || 0

  return (
    <div className="space-y-6">
      {showEmptyNudge && (
        <div className="bg-warning-subtle border border-warning/30 rounded-lg p-4">
          <div className="flex items-start">
            <AlertCircle className="size-5 text-warning mr-2 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm text-warning-fg">There are no bookings in the selected dates. Try different dates.</p>
              <div className="flex flex-wrap gap-2 mt-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleViewLastYear}
                  className="bg-warning-subtle text-warning-fg hover:bg-warning/20 border-warning/40 text-xs"
                >
                  <Calendar className="size-3.5" />
                  View last year
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLast12Months}
                  className="bg-warning-subtle text-warning-fg hover:bg-warning/20 border-warning/40 text-xs"
                >
                  <Clock className="size-3.5" />
                  Last 12 months
                </Button>
                {!hasActiveSeasons && (
                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="bg-warning-subtle text-warning-fg hover:bg-warning/20 border-warning/40 text-xs"
                  >
                    <Link to="/settings?tab=seasons">
                      <Settings className="size-3.5" />
                      Set up seasons
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className={CARD_SPLIT}>
        <ResultPanel
          result={{
            revenue: Number(metrics.revenue.current) || 0,
            platformFees: metrics.revenue.platformFees,
            taxes: metrics.revenue.taxes,
            operatingExpenses: metrics.revenue.operatingExpenses,
            netRevenue: metrics.revenue.net,
            operatingProfit: metrics.revenue.operatingProfit,
          }}
          previous={
            comparisonMode !== 'none' && metrics.revenue.operatingExpenses > 0 && metrics.revenue.previousOperatingProfit > 0
              ? { value: metrics.revenue.previousOperatingProfit, label: comparisonLabel }
              : undefined
          }
          onOpen={() => handleMetricCardClick('financial')}
        />
        <div className="grid grid-cols-2 gap-3 md:gap-4">
          <MetricCard
            label="Revenue"
            value={Number(metrics.revenue.current) || 0}
            format="currency"
            tooltip={METRIC_DEFINITIONS.revenue}
            subValue={
              comparisonMode !== 'none' && Number(metrics.revenue.previous) > 0 ? (
                <>
                  {comparisonLabel}: {formatCurrency(metrics.revenue.previous)}
                </>
              ) : undefined
            }
            trend={
              comparisonMode !== 'none' && Number(metrics.revenue.previous) > 0 && metrics.revenue.growth !== undefined
                ? {
                    value: metrics.revenue.growth,
                    isPositive: metrics.revenue.growth > 0,
                  }
                : undefined
            }
            onClick={() => handleMetricCardClick('financial')}
          />
          <MetricCard
            label="Bookings"
            value={metrics.bookings.current}
            format="number"
            tooltip={METRIC_DEFINITIONS.bookings}
            subValue={
              comparisonMode !== 'none' && Number(metrics.bookings.previous) > 0 ? (
                <>
                  {comparisonLabel}: {metrics.bookings.previous}
                </>
              ) : actualUpcoming > 0 ? (
                `${actualUpcoming} upcoming`
              ) : undefined
            }
            trend={
              comparisonMode !== 'none' && Number(metrics.bookings.previous) > 0
                ? {
                    value: ((metrics.bookings.current - metrics.bookings.previous) / metrics.bookings.previous) * 100,
                    isPositive: metrics.bookings.current > metrics.bookings.previous,
                  }
                : undefined
            }
            onClick={() => handleMetricCardClick('properties')}
          />
          <MetricCard
            label="Occupancy"
            value={Number(metrics.occupancy.current || 0)}
            format="percent"
            progress={{
              previous:
                comparisonMode !== 'none' && Number(metrics.occupancy.previous) > 0 ? Number(metrics.occupancy.previous) : undefined,
            }}
            tooltip={METRIC_DEFINITIONS.occupancy}
            subValue={
              comparisonMode !== 'none' && Number(metrics.occupancy.previous) > 0 ? (
                <>
                  {comparisonLabel}: {formatPercentage(Number(metrics.occupancy.previous), 1)}
                </>
              ) : undefined
            }
            trend={
              comparisonMode !== 'none' && Number(metrics.occupancy.previous) > 0 && metrics.occupancy.growth !== undefined
                ? {
                    value: metrics.occupancy.growth,
                    isPositive: metrics.occupancy.growth > 0,
                  }
                : undefined
            }
            onClick={() => handleMetricCardClick('occupancy')}
          />
          <MetricCard
            label="Guests"
            value={metrics.guests.total}
            format="number"
            tooltip={METRIC_DEFINITIONS.guests}
            subValue={
              comparisonMode !== 'none' && Number(metrics.guests.previous) > 0 ? (
                <>
                  {comparisonLabel}: {metrics.guests.previous}
                </>
              ) : (
                `${metrics.guests.newThisMonth} ${metrics.guests.newThisMonth === 1 ? 'new guest' : 'new guests'}`
              )
            }
            trend={
              comparisonMode !== 'none' && Number(metrics.guests.previous) > 0 && metrics.guests.growth !== undefined
                ? {
                    value: metrics.guests.growth,
                    isPositive: metrics.guests.growth > 0,
                  }
                : undefined
            }
            onClick={() => handleMetricCardClick('guests')}
          />
        </div>
      </div>

      <StatStrip
        stats={[
          {
            label: 'Average booking value',
            value: formatCurrency(Number(metrics.revenue.avgBookingValue) || 0),
            tooltip: METRIC_DEFINITIONS.avgBookingValue,
          },
          {
            label: 'Average stay',
            value: `${Number(metrics.bookings.avgNights || 0).toFixed(1)} nights`,
            tooltip: METRIC_DEFINITIONS.avgStay,
          },
          {
            label: 'Repeat guests',
            value: formatPercentage(Number(metrics.guests.repeatRate || 0) * 100, 1),
            tooltip: METRIC_DEFINITIONS.repeatGuests,
          },
          {
            label: 'Cancellation rate',
            value: formatPercentage(Number(metrics.bookings.cancellationRate || 0), 1),
            tooltip: METRIC_DEFINITIONS.cancellationRate,
          },
        ]}
      />

      <PacingSummary tagIds={tagIds} propertyIds={propertyIds} onOpen={() => handleMetricCardClick('occupancy')} />

      <div className={CARD_SPLIT}>
        <ChartWrapper
          title="Revenue by property"
          height={384}
          responsive={false}
          noData={revenueChartData.length === 0}
          noDataMessage="No revenue in the selected dates"
        >
          <div className="h-full flex flex-col">
            <div className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueChartData} onClick={handleRevenueChartClick} style={{ cursor: 'pointer' }}>
                  <CartesianGrid vertical={false} stroke={CHART_INFRA.grid} strokeOpacity={0.6} />
                  <XAxis dataKey="week" tick={{ fill: CHART_INFRA.axis, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={chartFormatters.currency}
                    tick={{ fill: CHART_INFRA.axis, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    width={52}
                  />
                  <Tooltip content={<RevenueChartTooltip />} isAnimationActive={false} />
                  {revenueChartAreas}
                  {revenueGoal != null && (
                    <ReferenceLine
                      y={revenueGoal}
                      stroke={CHART_INFRA.goal}
                      strokeDasharray="6 4"
                      strokeWidth={1.5}
                      label={{
                        value: `⬥ Goal: ${formatCompactCurrency(revenueGoal)}`,
                        position: 'insideTopLeft',
                        fill: CHART_INFRA.goal,
                        fontSize: 12,
                        fontWeight: 600,
                        offset: 4,
                      }}
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-3 justify-center text-xs mt-3 px-4">
              {revenueChartLegendItems.map((item: RevenueChartLegendItem) => (
                <div key={item.name} className="flex items-center gap-1.5">
                  <Dot color={item.color} />
                  <span className="text-muted-foreground">{item.name}</span>
                </div>
              ))}
            </div>
          </div>
        </ChartWrapper>

        <ChartWrapper title="Bookings by platform" height="auto" noData={charts.bookingsBySource.length === 0} responsive={false}>
          <RankedBars
            format={(count) => `${count.toLocaleString()} ${count === 1 ? 'booking' : 'bookings'}`}
            rows={charts.bookingsBySource.map((item: BookingSourceItem, index: number) => ({
              name: item.source,
              value: Number(item.count),
              color: getPlatformColor(item.source, index),
              detail: item.revenue ? `${formatCurrency(item.revenue)} in revenue` : undefined,
            }))}
          />
        </ChartWrapper>
      </div>

      <div className={CARD_SPLIT}>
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
                            {formatCurrency(activity.value)}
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
                <p className="py-8 text-center text-sm text-muted-foreground">No bookings or inquiries in the selected dates</p>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-6">
          <div className={cn(CARD, CARD_INSET)}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold">Goals</h2>
              </div>
              {enabledGoals.length > 0 && (
                <Button asChild variant="ghost" size="sm" className="-my-1 text-muted-foreground">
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

// solid enough that each band still matches its legend swatch
const AREA_OPACITY = 0.8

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
                    <span className="text-sm font-medium tabular-nums text-foreground">{formatCurrency(booking.amount)}</span>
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
