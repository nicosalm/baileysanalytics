import { Dot } from '@/components/Dot'
import { useMemo, useState, useCallback } from 'react'
import { LeadChange } from '@/components/lead/LeadPanel'
import { compareStat } from '@/components/lead/compare'
import { StatStrip } from '@/components/lead/StatStrip'
import { CARD, CARD_HEADER, CARD_INSET, CARD_SPLIT, CARD_X } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { OccupancyHeatmap } from '@/components/OccupancyHeatmap'
import { OccupancyListView } from '@/components/OccupancyListView'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer } from 'recharts'
import { Calendar, List } from 'lucide-react'
import { useDashboard } from '@/contexts/dashboard'
import { useDashboardBatch, usePacing, useGoalProgress } from '@/hooks/use-api'
import { useTagIds, usePropertyIds, useErrorToast } from '@/hooks/use-dashboard-utils'
import { OpenNightsCalculator } from '@/components/OpenNightsCalculator'
import { PacingRunway } from '@/components/pacing/PacingRunway'
import { ChartWrapper } from '@/components/ChartWrapper'
import { ChartLegend } from '@/components/charts/ChartLegend'
import { detectGranularity } from '@/utils/chart-helpers'
import { isWholeMonth } from '@/utils/whole-months'
import { StateWrapper } from '@/components/StateWrapper'
import { formatPercentage, minBy } from '@baileys/utils'
import { METRIC_COLORS, CHART_INFRA } from '@/lib/theme'
import { useModal } from '@/contexts/modal'
import type { OccupancyTrendData, OccupancyByProperty } from '@/types/api'
import type { TooltipContentProps } from 'recharts'
import { METRIC_DEFINITIONS } from '@/lib/metric-definitions'
import { SegmentedControl } from '@/components/ui/segmented-control'

const OccupancyChartTooltip = ({ active, payload, label }: Partial<TooltipContentProps<number, string>>) => {
  if (!active || !payload?.length) return null
  const data = payload[0].payload
  const emptyNights = data.availableNights - data.bookedNights

  return (
    <div className="bg-card p-3 rounded-lg shadow-lg border border-border">
      <p className="font-semibold text-sm mb-2">{label}</p>
      <div className="space-y-1 text-xs">
        <div className="flex justify-between gap-4">
          <div className="flex items-center gap-1">
            <Dot color={METRIC_COLORS.occupancy} />
            <span className="text-muted-foreground">Occupancy:</span>
          </div>
          <span className="font-medium">{data.rate.toFixed(1)}%</span>
        </div>
        {data.previousRate !== undefined && (
          <div className="flex justify-between gap-4">
            <div className="flex items-center gap-1">
              <Dot className="bg-chart-comparison" />
              <span className="text-muted-foreground">Previous:</span>
            </div>
            <span className="font-medium">{data.previousRate.toFixed(1)}%</span>
          </div>
        )}
        <div className="pt-1 mt-1 border-t border-border space-y-1">
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Booked:</span>
            <span className="font-medium">{data.bookedNights.toLocaleString()} nights</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Available:</span>
            <span className="font-medium">{data.availableNights.toLocaleString()} nights</span>
          </div>
          {emptyNights > 0 && (
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Empty:</span>
              <span className="font-medium text-warning-fg">{emptyNights.toLocaleString()} nights</span>
            </div>
          )}
        </div>
        <p className="text-muted-foreground/70 pt-1 mt-1 border-t border-border">Click to view details</p>
      </div>
    </div>
  )
}

const formatCount = (count: number) => count.toLocaleString()

export const OccupancyDashboard = () => {
  const { filters, comparisonRange, comparisonMode, comparisonLabel } = useDashboard()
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
    comparisonRange?.from,
    comparisonRange?.to,
    propertyIds,
  )
  // the pace card is drawn with the rest, so it doesn't arrive late and push the lists down
  const pacing = usePacing(tagIds, propertyIds)
  const isSettling = isLoading || (pacing.isLoading && !pacing.data)

  const currentData = data?.current || data
  const previousData = data?.previous || null

  useErrorToast(error, 'Failed to load occupancy data')

  const timeSeriesData = currentData?.byMonth || []
  const dataGranularity = detectGranularity(timeSeriesData, 'month')

  const prevByMonthMap = useMemo(
    () => new Map(((previousData?.byMonth as OccupancyTrendData[]) ?? []).map((pd) => [pd.month, pd])),
    [previousData?.byMonth],
  )

  const chartData = useMemo(
    () =>
      timeSeriesData.map((dataPoint: OccupancyTrendData, index: number) => {
        const prevDataPoint = prevByMonthMap.get(dataPoint.month) || previousData?.byMonth?.[index]

        let label: string
        if (dataGranularity === 'Daily') {
          const [year, month, day] = dataPoint.month.split('-')
          const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day || '1', 10))
          label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        } else if (dataGranularity === 'Weekly') {
          const [year, month, day] = dataPoint.month.split('-')
          const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day || '1', 10))
          label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        } else {
          const [year, month] = dataPoint.month.split('-')
          const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1)
          const hasMultipleYears = timeSeriesData.some((d: OccupancyTrendData) => {
            const [y] = d.month.split('-')
            return y !== year
          })
          label = hasMultipleYears
            ? date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
            : date.toLocaleDateString('en-US', { month: 'short' })
        }

        return {
          month: label,
          fullMonth: dataPoint.month,
          rate: Math.min(dataPoint.rate * 100, 100),
          previousRate: prevDataPoint ? Math.min(prevDataPoint.rate * 100, 100) : undefined,
          bookedNights: dataPoint.bookedNights,
          availableNights: dataPoint.availableNights,
        }
      }),
    [timeSeriesData, prevByMonthMap, dataGranularity],
  )

  const sortedProperties = useMemo(
    () =>
      (currentData?.byProperty || [])
        .slice()
        .sort((a: OccupancyByProperty, b: OccupancyByProperty) => b.rate - a.rate)
        .slice(0, 10),
    [currentData?.byProperty],
  )

  const prevByPropertyMap = useMemo(
    () => new Map(((previousData?.byProperty as OccupancyByProperty[]) ?? []).map((p) => [p.propertyId, p])),
    [previousData?.byProperty],
  )

  const formatPeriodDisplay = useCallback(
    (dateStr: string): string => {
      if (!dateStr) return 'N/A'

      if (dataGranularity === 'Daily' && dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
        const [year, month, day] = dateStr.split('-')
        const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day, 10))
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      }

      if (dataGranularity === 'Weekly' && dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
        const [year, month, day] = dateStr.split('-')
        const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day, 10))
        return `Week of ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
      }

      const [year, month] = dateStr.split('-')
      const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1)
      return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    },
    [dataGranularity],
  )

  const handlePeriodClick = useCallback(
    (data: { activeLabel?: string | number }) => {
      if (data?.activeLabel) {
        const clickedData = chartData.find((d: { month: string; fullMonth: string }) => d.month === data.activeLabel)
        if (clickedData) {
          let granularity: 'daily' | 'weekly' | 'monthly' = 'monthly'

          switch (dataGranularity) {
            case 'Daily':
              granularity = 'daily'
              break
            case 'Weekly':
              granularity = 'weekly'
              break
            default:
              granularity = 'monthly'
              break
          }

          const [year, month, day] = clickedData.fullMonth.split('-')

          openModal({
            type: 'period',
            month,
            year,
            day,
            originalDate: clickedData.fullMonth,
            granularity,
          })
        }
      }
    },
    [chartData, dataGranularity, openModal],
  )

  const handlePropertyClick = useCallback(
    (property: OccupancyByProperty) => {
      openModal({
        type: 'property',
        propertyId: property.propertyId,
        propertyName: property.propertyName,
      })
    },
    [openModal],
  )

  const xAxisConfig = useMemo(() => {
    const shouldRotate = (dataGranularity === 'Daily' && chartData.length > 15) || (dataGranularity === 'Weekly' && chartData.length > 10)
    return {
      angle: shouldRotate ? -45 : 0,
      textAnchor: shouldRotate ? ('end' as const) : ('middle' as const),
      height: shouldRotate ? 60 : undefined,
      interval:
        dataGranularity === 'Daily' && chartData.length > 30
          ? Math.ceil(chartData.length / 15)
          : dataGranularity === 'Weekly' && chartData.length > 12
            ? 1
            : 0,
    }
  }, [dataGranularity, chartData.length])

  if (isSettling || error || !currentData) {
    return (
      <StateWrapper
        loading={isSettling}
        error={error}
        empty={!currentData && !isSettling && !error}
        emptyMessage="No occupancy data for the selected dates"
        emptySubMessage="Numbers will appear after your bookings sync from OwnerRez."
        onRetry={() => window.location.reload()}
        minHeight={400}
        className="py-12"
      >
        <div />
      </StateWrapper>
    )
  }

  const getChartTitle = () => {
    switch (dataGranularity) {
      case 'Daily':
        return 'Occupancy by day'
      case 'Weekly':
        return 'Occupancy by week'
      default:
        return 'Occupancy by month'
    }
  }

  // `lowestPeriod` is the day/week/month with the lowest occupancy *rate* —
  // the period with the most room to fill relative to its available inventory.
  // Null when there's no trend data at all; the card then hides.
  // A month the range only touches is left out, unless that is all there is.
  const wholePeriods =
    dataGranularity === 'Monthly'
      ? timeSeriesData.filter((d: OccupancyTrendData) => isWholeMonth(d.month, filters.dateRange))
      : timeSeriesData
  const lowestPeriod = minBy(wholePeriods.length > 0 ? wholePeriods : timeSeriesData, (d: OccupancyTrendData) => d.rate) ?? null
  const busiestPeriod = minBy(wholePeriods.length > 0 ? wholePeriods : timeSeriesData, (d: OccupancyTrendData) => -d.rate) ?? null
  const periodWord = dataGranularity === 'Daily' ? 'Day' : dataGranularity === 'Weekly' ? 'Week' : 'Month'
  const periodStat = (label: string, period: OccupancyTrendData | null) => ({
    label,
    value: period ? formatPeriodDisplay(period.month) : 'None',
    note: period ? `${formatPercentage(period.rate * 100, 1)} booked` : undefined,
  })

  return (
    <div className="space-y-6">
      <div className={CARD_SPLIT}>
        <div>
          <ChartWrapper
            title={getChartTitle()}
            height={420}
            responsive={false}
            noData={chartData.length === 0}
            noDataMessage="No occupancy data for the selected dates"
          >
            <div className="h-full flex flex-col">
              <div className="mb-4">
                <p className="text-4xl font-semibold tracking-tight tabular-nums">{formatPercentage(currentData.overall * 100, 1)}</p>
                <p className="mt-1 min-h-5 text-sm text-muted-foreground">
                  {comparisonMode !== 'none' && previousData?.overall > 0 ? (
                    <LeadChange
                      isShare
                      value={currentData.overall}
                      previous={{ value: previousData.overall, label: comparisonLabel }}
                      format={(rate) => formatPercentage(rate * 100, 1)}
                    />
                  ) : (
                    'of available nights booked'
                  )}
                </p>
              </div>
              <div className="flex-1 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartData}
                    onClick={handlePeriodClick}
                    margin={{ top: 8, right: 24, bottom: 0, left: 0 }}
                    style={{ cursor: 'pointer' }}
                  >
                    <CartesianGrid vertical={false} stroke={CHART_INFRA.grid} strokeOpacity={0.6} />
                    <XAxis
                      dataKey="month"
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
                      allowDataOverflow
                      tick={{ fill: CHART_INFRA.axis, fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<OccupancyChartTooltip />} isAnimationActive={false} />
                    {occupancyGoal !== null && (
                      <ReferenceLine
                        y={occupancyGoal}
                        stroke={CHART_INFRA.goal}
                        strokeDasharray="6 4"
                        strokeWidth={1.5}
                        label={{
                          value: `⬥ Goal: ${occupancyGoal}%`,
                          position: 'insideTopLeft',
                          fill: CHART_INFRA.goal,
                          fontSize: 12,
                          fontWeight: 600,
                          offset: 4,
                        }}
                      />
                    )}
                    <Line
                      type="monotone"
                      dataKey="rate"
                      stroke={METRIC_COLORS.occupancy}
                      strokeWidth={2}
                      dot={{ fill: METRIC_COLORS.occupancy, r: 4, strokeWidth: 0 }}
                      style={{ cursor: 'pointer' }}
                      activeDot={{ r: 6, fill: METRIC_COLORS.occupancy }}
                      name="This period"
                    />
                    {comparisonMode !== 'none' && previousData && (
                      <Line
                        type="monotone"
                        dataKey="previousRate"
                        stroke={CHART_INFRA.comparison}
                        strokeWidth={2}
                        strokeDasharray="5 5"
                        dot={false}
                        activeDot={{ r: 4, fill: CHART_INFRA.comparison }}
                        name={comparisonLabel || 'Previous period'}
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
              {comparisonMode !== 'none' && previousData && (
                <ChartLegend
                  className="mt-3"
                  items={[
                    { label: 'This period', color: METRIC_COLORS.occupancy },
                    { label: comparisonLabel || 'Previous period', color: CHART_INFRA.comparison, dashed: true },
                  ]}
                />
              )}
            </div>
          </ChartWrapper>
        </div>

        <div className={cn(CARD, CARD_INSET, 'flex min-h-0 flex-col')}>
          <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">Occupancy by property</h2>
          {sortedProperties.length > 0 ? (
            <ul className="-mx-2 flex-1 overflow-y-auto lg:max-h-[432px]">
              {sortedProperties.map((property: OccupancyByProperty) => {
                const occupancyPercent = property.rate * 100
                const prevProperty = prevByPropertyMap.get(property.propertyId)
                const prevOccupancy = comparisonMode !== 'none' && prevProperty ? prevProperty.rate * 100 : null
                const name = property.propertyName || `Property ${property.propertyId.slice(0, 8)}`

                return (
                  <li key={property.propertyId}>
                    <button
                      type="button"
                      onClick={() => handlePropertyClick(property)}
                      title={`${property.bookedNights} of ${property.availableNights} nights booked`}
                      className="grid w-full grid-cols-[minmax(0,1fr)_6rem_3.5rem] items-center gap-3 rounded-md px-2 py-2 text-left text-sm cursor-pointer transition-colors hover:bg-muted/50"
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
            <p className="py-8 text-center text-sm text-muted-foreground">No properties in the selected dates</p>
          )}
          {comparisonMode !== 'none' && previousData && sortedProperties.length > 0 && (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="inline-block h-2.5 w-0.5 rounded-full bg-foreground/50" aria-hidden />
              {comparisonLabel}
            </p>
          )}
        </div>
      </div>

      <StatStrip
        stats={[
          {
            label: 'Booked nights',
            value: currentData.bookedNights.toLocaleString(),
            tooltip: METRIC_DEFINITIONS.bookedNights,
            ...compareStat({
              value: currentData.bookedNights,
              previous: previousData?.bookedNights,
              label: comparisonLabel,
              format: formatCount,
            }),
          },
          {
            label: 'Available nights',
            value: currentData.availableNights.toLocaleString(),
            tooltip: METRIC_DEFINITIONS.sellableNights,
            note: currentData.blockedNights ? `${currentData.blockedNights.toLocaleString()} blocked by you` : undefined,
          },
          periodStat(`Busiest ${periodWord.toLowerCase()}`, busiestPeriod),
          periodStat(`Slowest ${periodWord.toLowerCase()}`, lowestPeriod),
        ]}
      />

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
            <OccupancyHeatmap dateRange={filters.dateRange} tagIds={filters.selectedTags.map((t) => t.id)} />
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
