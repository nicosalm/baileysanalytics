import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { TooltipContentProps } from 'recharts'
import { formatCurrency } from '@baileys/utils'
import { ChartWrapper } from '@/components/ChartWrapper'
import { CHART_INFRA, getChargeColor, getChartColor } from '@/lib/theme'
import { formatMoneyTick, clickedRow, formatDateLabels, labelInterval } from '@/utils/chart-helpers'
import { ChartLegend } from './ChartLegend'
import { FigureTooltip } from './FigureTooltip'

export interface TaxPoint {
  month: string
  totalTax: number
  ownerRemitted: number
  platformRemitted: number
}

interface TaxTrendChartProps {
  title: string
  data: TaxPoint[]
  onPeriodClick: (period: string) => void
}

const HEIGHT = 320

const TaxTooltip = ({ active, payload, label }: Partial<TooltipContentProps<number, string>>) => {
  if (!active || !payload?.length) return null
  return (
    <FigureTooltip
      label={String(label)}
      figures={payload.map(({ name, value, color }) => ({ name: String(name), value: formatCurrency(Number(value)), color }))}
    />
  )
}

export const TaxTrendChart = ({ title, data, onPeriodClick }: TaxTrendChartProps) => {
  const labels = formatDateLabels(data.map(({ month }) => month))
  const rows = data.map((point, i) => ({ ...point, label: labels[i] }))
  const lines = [
    { key: 'totalTax', label: 'Total tax', color: getChargeColor('tax') },
    { key: 'ownerRemitted', label: 'Paid by you', color: getChartColor(0) },
    { key: 'platformRemitted', label: 'Paid by platforms', color: getChartColor(4) },
  ] as const

  return (
    <ChartWrapper title={title} height={HEIGHT} noData={data.length === 0} noDataMessage="No tax in these dates">
      <div className="flex h-full flex-col">
        <div className="min-h-0 flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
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
              <YAxis tickFormatter={formatMoneyTick} tick={{ fill: CHART_INFRA.axis, fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip content={<TaxTooltip />} isAnimationActive={false} />
              {lines.map(({ key, label, color }) => (
                <Line
                  key={key}
                  type="linear"
                  dataKey={key}
                  name={label}
                  stroke={color}
                  strokeWidth={2}
                  dot={{ r: 3, strokeWidth: 0, fill: color }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
        <ChartLegend className="mt-3" items={lines.map(({ label, color }) => ({ label, color }))} />
      </div>
    </ChartWrapper>
  )
}
