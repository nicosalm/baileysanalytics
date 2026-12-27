import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { TooltipContentProps } from 'recharts'
import { formatDollars } from '@baileys/utils'
import { ChartWrapper } from '@/components/ChartWrapper'
import { ChartLegend } from '@/components/charts/ChartLegend'
import { FigureTooltip } from '@/components/charts/FigureTooltip'
import { CHART_INFRA, EARLIER_LINE, METRIC_COLORS } from '@/lib/theme'
import { formatMoneyTick, clickedRow, formatDateLabels, moneyAxis, labelInterval } from '@/utils/chart-helpers'

export interface RevenuePoint {
  // the month, or the day or week that starts on this date
  month: string
  revenue: number
  profit: number
  previousRevenue?: number
  previousProfit?: number
}

// room for a whole dot on the edge of the plot, also the larger one under the pointer
const MARGIN = { top: 8, right: 8, bottom: 5, left: 5 }

interface RevenueChartProps {
  title: string
  data: RevenuePoint[]
  // what is left of the revenue: operating profit by month, net revenue by day or week
  profitLabel: string
  // what the earlier lines are called. without it there are none
  earlierLabel?: string
  goal?: number | null
  height: number
  onPeriodClick: (period: string) => void
}

export const RevenueChart = ({ title, data, profitLabel, earlierLabel, goal, height, onPeriodClick }: RevenueChartProps) => {
  const labels = formatDateLabels(data.map(({ month }) => month))
  const rows = data.map((point, i) => ({ ...point, label: labels[i] }))
  const axis = moneyAxis([
    ...data.flatMap(({ revenue, profit, previousRevenue = 0, previousProfit = 0 }) => [
      revenue,
      profit,
      ...(earlierLabel ? [previousRevenue, previousProfit] : []),
    ]),
    goal ?? 0,
  ])

  const renderTooltip = ({ active, payload }: TooltipContentProps) => {
    if (!active || !payload?.length) return null
    const point = payload[0].payload as (typeof rows)[number]
    const figure = (name: string, value: number, color?: string) => ({ name, value: formatDollars(value), color, isNegative: value < 0 })
    const earlier = (value: number | undefined) => (earlierLabel && value !== undefined ? [figure(earlierLabel, value)] : [])
    return (
      <FigureTooltip
        label={point.label}
        figures={[
          figure('Revenue', point.revenue, METRIC_COLORS.revenue),
          ...earlier(point.previousRevenue),
          figure(profitLabel, point.profit, METRIC_COLORS.profit),
          ...earlier(point.previousProfit),
        ]}
      />
    )
  }

  return (
    <ChartWrapper title={title} height={height}>
      <div className="flex h-full flex-col">
        <div className="min-h-0 flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={rows}
              margin={MARGIN}
              onClick={(event) => {
                const row = clickedRow(rows, event)
                if (row) onPeriodClick(row.month)
              }}
              style={{ cursor: 'pointer' }}
            >
              <CartesianGrid vertical={false} stroke={CHART_INFRA.grid} strokeOpacity={0.6} />
              <XAxis
                dataKey="label"
                interval={labelInterval(rows.length)}
                tick={{ fill: CHART_INFRA.axis, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={axis.domain}
                ticks={axis.ticks}
                tickFormatter={formatMoneyTick}
                tick={{ fill: CHART_INFRA.axis, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={renderTooltip} isAnimationActive={false} />
              {/* the earlier dates keep each line's color and are dashed */}
              {earlierLabel && <Line type="linear" dataKey="previousRevenue" stroke={METRIC_COLORS.revenue} {...EARLIER_LINE} />}
              {earlierLabel && <Line type="linear" dataKey="previousProfit" stroke={METRIC_COLORS.profit} {...EARLIER_LINE} />}
              <Line
                type="linear"
                dataKey="revenue"
                stroke={METRIC_COLORS.revenue}
                strokeWidth={2}
                dot={{ fill: METRIC_COLORS.revenue, r: 4 }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="linear"
                dataKey="profit"
                stroke={METRIC_COLORS.profit}
                strokeWidth={2}
                dot={{ fill: METRIC_COLORS.profit, r: 4 }}
                activeDot={{ r: 6 }}
              />
              {goal != null && <ReferenceLine y={goal} stroke={CHART_INFRA.goal} strokeDasharray="6 4" strokeWidth={1.5} />}
            </LineChart>
          </ResponsiveContainer>
        </div>
        <ChartLegend
          className="mt-3"
          items={[
            { label: 'Revenue', color: METRIC_COLORS.revenue },
            { label: profitLabel, color: METRIC_COLORS.profit },
            ...(earlierLabel ? [{ label: earlierLabel, color: CHART_INFRA.comparison, dashed: true }] : []),
            ...(goal != null ? [{ label: `Goal, ${formatDollars(goal)}`, color: CHART_INFRA.goal, dashed: true }] : []),
          ]}
        />
      </div>
    </ChartWrapper>
  )
}
