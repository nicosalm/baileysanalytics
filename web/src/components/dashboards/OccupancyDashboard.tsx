import { FigureTooltip } from '@/components/charts/FigureTooltip'
import { useMemo, useState } from 'react'
import { LeadChange } from '@/components/lead/LeadPanel'
import { CARD, CARD_HEADER, CARD_INSET, CARD_SPLIT, CARD_X } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { OccupancyHeatmap } from '@/components/OccupancyHeatmap'
import { OccupancyListView } from '@/components/OccupancyListView'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer } from 'recharts'
import { Calendar, List } from 'lucide-react'
import { useDashboard } from '@/contexts/dashboard'
import { useDashboardBatch, usePacing, useGoalProgress } from '@/hooks/use-api'
import { useTagIds, usePropertyIds } from '@/hooks/use-dashboard-utils'
import { useOpenPeriod } from '@/hooks/use-open-period'
import { OpenNightsCalculator } from '@/components/OpenNightsCalculator'
import { PacingRunway } from '@/components/pacing/PacingRunway'
import { ChartWrapper } from '@/components/ChartWrapper'
import { ChartLegend } from '@/components/charts/ChartLegend'
import { clickedRow, detectGranularity, formatDateLabels, GRANULARITY_WORD } from '@/utils/chart-helpers'
import { startLabel } from '@/utils/comparison'
import { NoBookings } from '@/components/NoBookings'
import { StateWrapper } from '@/components/StateWrapper'
import { formatPercentage } from '@baileys/utils'
import { METRIC_COLORS, CHART_INFRA, EARLIER_LINE } from '@/lib/theme'
import { useModal } from '@/contexts/modal'
import type { OccupancyTrendData, OccupancyByProperty } from '@/types/api'
import type { TooltipContentProps } from 'recharts'
import { SegmentedControl } from '@/components/ui/segmented-control'

const CHART_HEIGHT = 420
const PROPERTY_ROW_HEIGHT = 36
// a longer list is cut through a row, which shows that it goes on
const PROPERTY_LIST_HEIGHT = 11.5 * PROPERTY_ROW_HEIGHT

const granularityOf = (rows: OccupancyTrendData[] = []) => detectGranularity(rows.map(({ month }) => month))
const formatRate = (rate: number) => formatPercentage(rate * 100, 1)

export const OccupancyDashboard = () => {
  const { filters, comparison } = useDashboard()
  const { openModal } = useModal()
  const tagIds = useTagIds()
  const propertyIds = usePropertyIds()
  const [calendarView, setCalendarView] = useState<'calendar' | 'list'>('list')
  const { data: goalProgressData } = useGoalProgress()
  const occupancyGoal = useMemo(() => {
    const goal = goalProgressData?.find((g) => g.metricKey === 'occupancy')
    return goal ? goal.targetValue : null
  }, [goalProgressData])

  const { data, error, isLoading } = useDashboardBatch(
    'occupancy',
    filters.dateRange.from,
    filters.dateRange.to,
    tagIds,
    comparison?.range.from,
    comparison?.range.to,
    propertyIds,
  )
  // the pace card is drawn with the rest, so it doesn't arrive late and push the lists down
  const pacing = usePacing(tagIds, propertyIds)
  const isSettling = isLoading || (pacing.isLoading && !pacing.data)

  const currentData = data?.current || data
  const previousData = (comparison && data?.previous) || null

  const granularity = granularityOf(currentData?.byMonth)
  const openPeriod = useOpenPeriod(granularity)

  const chartData = useMemo(() => {
    const months = (currentData?.byMonth ?? []) as OccupancyTrendData[]
    const labels = formatDateLabels(months.map(({ month }) => month))
    const earlier = (previousData?.byMonth ?? []) as OccupancyTrendData[]
    // two lines can only share an axis when both are split the same way
    const isAligned = granularityOf(previousData?.byMonth) === granularity
    return months.map(({ month, rate, bookedNights, availableNights }, i) => ({
      month,
      label: labels[i],
      rate: Math.min(rate * 100, 100),
      previousRate: isAligned && earlier[i] ? Math.min(earlier[i].rate * 100, 100) : undefined,
      bookedNights,
      availableNights,
    }))
  }, [currentData?.byMonth, previousData?.byMonth, granularity])
  const hasEarlierLine = chartData.some(({ previousRate }) => previousRate !== undefined)

  const sortedProperties = useMemo(
    () => [...(currentData?.byProperty ?? [])].sort((a: OccupancyByProperty, b: OccupancyByProperty) => b.rate - a.rate),
    [currentData?.byProperty],
  )

  const prevByPropertyMap = useMemo(
    () => new Map(((previousData?.byProperty as OccupancyByProperty[]) ?? []).map((p) => [p.propertyId, p])),
    [previousData?.byProperty],
  )

  const xAxisConfig = useMemo(() => {
    const shouldRotate = (granularity === 'Daily' && chartData.length > 15) || (granularity === 'Weekly' && chartData.length > 10)
    return {
      angle: shouldRotate ? -45 : 0,
      textAnchor: shouldRotate ? ('end' as const) : ('middle' as const),
      height: shouldRotate ? 60 : undefined,
      interval:
        granularity === 'Daily' && chartData.length > 30
          ? Math.ceil(chartData.length / 15)
          : granularity === 'Weekly' && chartData.length > 12
            ? 1
            : 0,
    }
  }, [granularity, chartData.length])

  if (isSettling || error || !currentData) {
    return (
      <StateWrapper
        loading={isSettling}
        error={error}
        empty={!currentData && !isSettling && !error}
        emptyMessage="No occupancy data for these dates"
        emptySubMessage="Numbers will appear after your bookings sync from OwnerRez."
        onRetry={() => window.location.reload()}
        minHeight={400}
        className="py-12"
      >
        <div />
      </StateWrapper>
    )
  }

  const booked = `${currentData.bookedNights.toLocaleString()} of ${currentData.availableNights.toLocaleString()} available nights booked`
  const nightsBooked =
    currentData.blockedNights > 0 ? `${booked}, not counting ${currentData.blockedNights.toLocaleString()} you blocked` : booked
  const earlierLabel = comparison ? startLabel(comparison.label) : ''

  const renderTooltip = ({ active, payload }: TooltipContentProps) => {
    if (!active || !payload?.length) return null
    const point = payload[0].payload as (typeof chartData)[number]
    return (
      <FigureTooltip
        label={point.label}
        figures={[
          { name: 'Occupancy', value: formatPercentage(point.rate, 1), color: METRIC_COLORS.occupancy },
          ...(point.previousRate !== undefined ? [{ name: earlierLabel, value: formatPercentage(point.previousRate, 1) }] : []),
          { name: 'Nights booked', value: `${point.bookedNights.toLocaleString()} of ${point.availableNights.toLocaleString()}` },
        ]}
      />
    )
  }

  return (
    <div className="space-y-6">
      {currentData.bookedNights === 0 ? (
        <NoBookings
          note={currentData.availableNights === 0 && currentData.blockedNights > 0 && 'You blocked every night in these dates.'}
        />
      ) : (
        <div className={CARD_SPLIT}>
          <ChartWrapper title={`Occupancy by ${GRANULARITY_WORD[granularity]}`} height={CHART_HEIGHT}>
            <div className="flex h-full flex-col">
              <div className="mb-4">
                <p className="text-4xl font-semibold tracking-tight tabular-nums">{formatRate(currentData.overall)}</p>
                <div className="mt-1 text-sm text-muted-foreground">
                  {comparison && previousData?.overall > 0 && (
                    <p>
                      <LeadChange
                        isShare
                        value={currentData.overall}
                        previous={previousData.overall}
                        comparison={comparison}
                        format={formatRate}
                      />
                    </p>
                  )}
                  <p>{nightsBooked}</p>
                </div>
              </div>
              <div className="min-h-0 flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartData}
                    onClick={(event) => {
                      const row = clickedRow(chartData, event)
                      if (row) openPeriod(row.month)
                    }}
                    margin={{ top: 8, right: 24, bottom: 0, left: 0 }}
                    style={{ cursor: 'pointer' }}
                  >
                    <CartesianGrid vertical={false} stroke={CHART_INFRA.grid} strokeOpacity={0.6} />
                    <XAxis
                      dataKey="label"
                      angle={xAxisConfig.angle}
                      textAnchor={xAxisConfig.textAnchor}
                      height={xAxisConfig.height}
                      interval={xAxisConfig.interval}
                      tick={{ fill: CHART_INFRA.axis, fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(value: number) => `${Math.round(value)}%`}
                      domain={[0, 100]}
                      tick={{ fill: CHART_INFRA.axis, fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={renderTooltip} isAnimationActive={false} />
                    {occupancyGoal !== null && (
                      <ReferenceLine y={occupancyGoal} stroke={CHART_INFRA.goal} strokeDasharray="6 4" strokeWidth={1.5} />
                    )}
                    {hasEarlierLine && <Line type="linear" dataKey="previousRate" stroke={METRIC_COLORS.occupancy} {...EARLIER_LINE} />}
                    <Line
                      type="linear"
                      dataKey="rate"
                      stroke={METRIC_COLORS.occupancy}
                      strokeWidth={2}
                      dot={{ fill: METRIC_COLORS.occupancy, r: 4, strokeWidth: 0 }}
                      activeDot={{ r: 6, fill: METRIC_COLORS.occupancy }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              {(hasEarlierLine || occupancyGoal !== null) && (
                <ChartLegend
                  className="mt-3"
                  items={[
                    { label: 'Occupancy', color: METRIC_COLORS.occupancy },
                    ...(hasEarlierLine ? [{ label: earlierLabel, color: METRIC_COLORS.occupancy, dashed: true }] : []),
                    ...(occupancyGoal !== null ? [{ label: `Goal, ${occupancyGoal}%`, color: CHART_INFRA.goal, dashed: true }] : []),
                  ]}
                />
              )}
            </div>
          </ChartWrapper>

          <div className={cn(CARD, CARD_INSET, 'flex min-h-0 flex-col')}>
            <h2 className="mb-4 text-lg font-semibold">Occupancy by property</h2>
            {sortedProperties.length > 0 ? (
              <ul className="-mx-2 overflow-y-auto" style={{ maxHeight: PROPERTY_LIST_HEIGHT }}>
                {sortedProperties.map((property: OccupancyByProperty) => {
                  const occupancyPercent = property.rate * 100
                  const prevProperty = prevByPropertyMap.get(property.propertyId)
                  const prevOccupancy = prevProperty ? prevProperty.rate * 100 : null
                  const name = property.propertyName || `Property ${property.propertyId.slice(0, 8)}`

                  return (
                    <li key={property.propertyId}>
                      <button
                        type="button"
                        onClick={() => openModal({ type: 'property', propertyId: property.propertyId, propertyName: name })}
                        title={`${property.bookedNights} of ${property.availableNights} nights booked`}
                        className="grid w-full grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)_3.5rem] items-center gap-3 rounded-md px-2 py-2 text-left text-sm cursor-pointer transition-colors hover:bg-muted/50"
                      >
                        <span className="truncate font-medium">{name}</span>
                        <span className="relative h-1.5 rounded-full bg-muted" aria-hidden>
                          <span
                            className="absolute inset-y-0 left-0 rounded-full bg-primary"
                            style={{ width: `${Math.min(occupancyPercent, 100)}%` }}
                          />
                          {prevOccupancy !== null && prevOccupancy > 0 && (
                            <span
                              className="absolute -top-1 -bottom-1 w-0.5 rounded-full bg-foreground/50"
                              style={{ left: `${Math.min(prevOccupancy, 100)}%` }}
                            />
                          )}
                        </span>
                        <span className="text-right font-semibold tabular-nums">{formatPercentage(occupancyPercent, 1)}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">No properties in these dates</p>
            )}
            {previousData && sortedProperties.length > 0 && (
              <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="inline-block h-2.5 w-0.5 rounded-full bg-foreground/50" aria-hidden />
                {earlierLabel}
              </p>
            )}
          </div>
        </div>
      )}

      <PacingRunway />

      <section className={cn(CARD, 'overflow-hidden')}>
        <div className={cn('flex flex-wrap items-center justify-between gap-3', CARD_HEADER)}>
          <h2 className="text-lg font-semibold flex items-center">
            {calendarView === 'calendar' ? 'Occupancy calendar' : 'Upcoming bookings'}
          </h2>
          <SegmentedControl
            label="Booking view"
            value={calendarView}
            onChange={setCalendarView}
            options={[
              { value: 'list', label: 'List', icon: List },
              { value: 'calendar', label: 'Calendar', icon: Calendar },
            ]}
          />
        </div>
        {calendarView === 'calendar' ? (
          <div className={cn(CARD_X, 'pb-4 sm:pb-6')}>
            <OccupancyHeatmap dateRange={filters.dateRange} tagIds={tagIds} propertyIds={propertyIds} />
          </div>
        ) : (
          <OccupancyListView
            properties={(currentData.byProperty || []).map((p: OccupancyByProperty) => ({
              propertyId: p.propertyId,
              propertyName: p.propertyName,
            }))}
          />
        )}
      </section>

      <OpenNightsCalculator byProperty={currentData.byProperty} dateRange={filters.dateRange} />
    </div>
  )
}
