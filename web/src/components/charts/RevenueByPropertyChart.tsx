import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { TooltipContentProps } from 'recharts'
import { formatDollars, sumBy } from '@baileys/utils'
import { ChartLegend } from '@/components/charts/ChartLegend'
import { FigureTooltip } from '@/components/charts/FigureTooltip'
import { BAR_SPEC, CHART_INFRA, getChartColor, resolveToken } from '@/lib/theme'
import { formatMoneyTick, clickedRow, formatDateLabels, labelInterval } from '@/utils/chart-helpers'

export interface PropertyRevenue {
  propertyName: string
  // one amount for each date in `dates`
  amounts: number[]
}

interface RevenueByPropertyChartProps {
  dates: string[]
  properties: PropertyRevenue[]
  goal?: number | null
  onDateClick: (date: string) => void
}

// one color each. past this many, the smallest are added up
const MAX_SERIES = 8

const toSeries = (properties: PropertyRevenue[]): PropertyRevenue[] => {
  const sorted = [...properties].sort((a, b) => sumBy(b.amounts, Number) - sumBy(a.amounts, Number))
  if (sorted.length <= MAX_SERIES) return sorted
  const rest = sorted.slice(MAX_SERIES - 1)
  return [
    ...sorted.slice(0, MAX_SERIES - 1),
    { propertyName: `${rest.length} others`, amounts: rest[0].amounts.map((_, i) => sumBy(rest, ({ amounts }) => amounts[i])) },
  ]
}

export const RevenueByPropertyChart = ({ dates, properties, goal, onDateClick }: RevenueByPropertyChartProps) => {
  const series = useMemo(
    () =>
      toSeries(properties).map(({ propertyName, amounts }, i) => ({
        key: `series${i}`,
        name: propertyName,
        amounts,
        color: getChartColor(i),
      })),
    [properties],
  )
  const rows = useMemo(() => {
    const labels = formatDateLabels(dates)
    return dates.map((date, i) => ({
      date,
      label: labels[i],
      ...Object.fromEntries(series.map(({ key, amounts }) => [key, amounts[i]])),
    }))
  }, [dates, series])

  const renderTooltip = ({ active, payload, label }: TooltipContentProps) => {
    if (!active || !payload?.length) return null
    const figures = payload.filter(({ value }) => Number(value) > 0).reverse()
    return (
      <FigureTooltip
        label={String(label)}
        figures={figures.map(({ name, value, color }) => ({ name: String(name), value: formatDollars(Number(value)), color }))}
        total={{ name: 'Total', value: formatDollars(sumBy(figures, ({ value }) => Number(value))) }}
      />
    )
  }

  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={rows}
            onClick={(event) => {
              const row = clickedRow(rows, event)
              if (row) onDateClick(row.date)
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
              width={52}
            />
            <Tooltip content={renderTooltip} cursor={{ fill: 'var(--muted)', opacity: 0.5 }} isAnimationActive={false} />
            {series.map(({ key, name, color }) => (
              <Bar
                key={key}
                dataKey={key}
                name={name}
                stackId="revenue"
                fill={color}
                stroke={resolveToken('--card')}
                strokeWidth={1}
                maxBarSize={BAR_SPEC.maxColumnSize}
                isAnimationActive={false}
              />
            ))}
            {goal != null && <ReferenceLine y={goal} stroke={CHART_INFRA.goal} strokeDasharray="6 4" strokeWidth={1.5} />}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ChartLegend
        className="mt-3"
        items={[
          ...series.map(({ name, color }) => ({ label: name, color, shape: 'square' as const })),
          ...(goal != null ? [{ label: `Goal, ${formatDollars(goal)}`, color: CHART_INFRA.goal, dashed: true }] : []),
        ]}
      />
    </div>
  )
}
