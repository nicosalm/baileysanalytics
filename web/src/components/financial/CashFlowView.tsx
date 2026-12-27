import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { TooltipContentProps } from 'recharts'
import { StatStrip } from '@/components/lead/StatStrip'
import { ChartWrapper } from '@/components/ChartWrapper'
import { NoBookings } from '@/components/NoBookings'
import { ChartLegend } from '@/components/charts/ChartLegend'
import { FigureTooltip } from '@/components/charts/FigureTooltip'
import { BAR_SPEC, CHART_INFRA, METRIC_COLORS, resolveToken } from '@/lib/theme'
import { METRIC_DEFINITIONS } from '@/lib/metric-definitions'
import { formatMoneyTick, clickedRow, detectGranularity, formatDateLabels, GRANULARITY_WORD, labelInterval } from '@/utils/chart-helpers'
import { formatDollars } from '@/utils/formatters'

export interface CashFlowData {
  collected: number
  pending: number
  upcoming: { next30Days: number; next90Days: number }
  byMonth: { month: string; amount: number }[]
}

const HEIGHT = 360

const CashFlowTooltip = ({ active, payload, label }: Partial<TooltipContentProps<number, string>>) => {
  if (!active || !payload?.length) return null
  const parts = payload.filter(({ value }) => Number(value) > 0)
  return (
    <FigureTooltip
      label={String(label)}
      figures={(parts.length > 0 ? parts : payload.slice(0, 1)).map(({ name, value, color }) => ({
        name: String(name),
        value: formatDollars(Number(value)),
        color,
      }))}
    />
  )
}

export const CashFlowView = ({ data, onPeriodClick }: { data: CashFlowData; onPeriodClick: (period: string) => void }) => {
  const { collected, pending, upcoming, byMonth } = data
  const labels = formatDateLabels(byMonth.map(({ month }) => month))
  const now = new Date()
  const rows = byMonth.map(({ month, amount }, i) => {
    const [year, monthNumber, day = 1] = month.split('-').map(Number)
    const hasStarted = new Date(year, monthNumber - 1, day) <= now
    return { month, label: labels[i], collected: hasStarted ? amount : 0, pending: hasStarted ? 0 : amount }
  })
  const hasPending = rows.some((row) => row.pending > 0)
  const hasRevenue = byMonth.some(({ amount }) => amount > 0)

  return (
    <div className="space-y-6">
      <StatStrip
        stats={[
          { label: 'Collected', value: formatDollars(collected), tooltip: METRIC_DEFINITIONS.collected },
          { label: 'Pending', value: formatDollars(pending), tooltip: METRIC_DEFINITIONS.pending },
          {
            label: 'Stays in the next 30 days',
            value: formatDollars(upcoming.next30Days),
            tooltip: METRIC_DEFINITIONS.pipeline30,
          },
          {
            label: 'Stays in the next 90 days',
            value: formatDollars(upcoming.next90Days),
            tooltip: METRIC_DEFINITIONS.pipeline90,
          },
        ]}
      />

      {hasRevenue ? (
        <ChartWrapper title={`Revenue by ${GRANULARITY_WORD[detectGranularity(byMonth.map(({ month }) => month))]}`} height={HEIGHT}>
          <div className="flex h-full flex-col">
            <div className="min-h-0 flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={rows}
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
                    tickFormatter={formatMoneyTick}
                    tick={{ fill: CHART_INFRA.axis, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<CashFlowTooltip />} cursor={{ fill: 'var(--muted)', opacity: 0.5 }} isAnimationActive={false} />
                  <Bar
                    dataKey="collected"
                    stackId="revenue"
                    name="Collected"
                    fill={METRIC_COLORS.revenue}
                    radius={BAR_SPEC.radiusUp}
                    maxBarSize={BAR_SPEC.maxColumnSize}
                  />
                  {/* the surface-colored stroke opens the gap between stacked segments */}
                  <Bar
                    dataKey="pending"
                    stackId="revenue"
                    name="Pending"
                    fill={CHART_INFRA.comparison}
                    radius={BAR_SPEC.radiusUp}
                    maxBarSize={BAR_SPEC.maxColumnSize}
                    stroke={resolveToken('--card')}
                    strokeWidth={BAR_SPEC.gap}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            {hasPending && (
              <ChartLegend
                className="mt-3"
                items={[
                  { label: 'Collected', color: METRIC_COLORS.revenue, shape: 'square' },
                  { label: 'Pending', color: CHART_INFRA.comparison, shape: 'square' },
                ]}
              />
            )}
          </div>
        </ChartWrapper>
      ) : (
        <NoBookings />
      )}
    </div>
  )
}
