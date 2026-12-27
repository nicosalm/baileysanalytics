import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { TooltipContentProps } from 'recharts'
import { formatPercentage } from '@baileys/utils'
import { ChartLegend } from '@/components/charts/ChartLegend'
import { FigureTooltip } from '@/components/charts/FigureTooltip'
import { BAR_SPEC, CHART_INFRA, METRIC_COLORS, resolveToken } from '@/lib/theme'
import { formatMoneyTick, clickedRow, moneyAxis } from '@/utils/chart-helpers'
import { formatDollars } from '@/utils/formatters'

export interface PropertyProfitability {
  propertyId: string
  propertyName: string
  grossRevenue: number
  platformFees: number
  taxes: number
  operatingExpenses: number
  netRevenue: number
}

interface ProfitabilityChartProps {
  data: PropertyProfitability[]
  hasExpenses: boolean
  onOpen: (propertyId: string, propertyName: string) => void
}

type Row = PropertyProfitability & { costs: number }

const ROW_HEIGHT = 62
const AXIS_HEIGHT = 30
const MAX_HEIGHT = 600
// room for a name on one line. a longer one wraps instead of pushing the bars aside
const NAME_WIDTH = 170

const marginOf = ({ netRevenue, grossRevenue }: PropertyProfitability) => (grossRevenue > 0 ? (netRevenue / grossRevenue) * 100 : 0)

interface ProfitTooltipProps extends Partial<TooltipContentProps<number, string>> {
  hasExpenses: boolean
}

const ProfitTooltip = ({ active, payload, hasExpenses }: ProfitTooltipProps) => {
  if (!active || !payload?.length) return null
  const row = payload[0].payload as Row
  const cost = (name: string, value: number) => (value > 0 ? [{ name, value: formatDollars(-value) }] : [])
  return (
    <FigureTooltip
      label={row.propertyName}
      figures={[
        { name: 'Revenue', value: formatDollars(row.grossRevenue) },
        ...cost('Platform fees (estimate)', row.platformFees),
        ...cost('Taxes', row.taxes),
        ...cost('Operating expenses', row.operatingExpenses),
      ]}
      total={{
        name: `${hasExpenses ? 'Operating profit' : 'Net revenue'}, ${formatPercentage(marginOf(row), 0)}`,
        value: formatDollars(row.netRevenue),
        isNegative: row.netRevenue < 0,
      }}
    />
  )
}

// what each property kept beside what it cost
export const ProfitabilityChart = ({ data, hasExpenses, onOpen }: ProfitabilityChartProps) => {
  const rows: Row[] = data.map((property) => ({
    ...property,
    costs: property.platformFees + property.taxes + property.operatingExpenses,
  }))
  const axis = moneyAxis(rows.flatMap(({ netRevenue, costs }) => [netRevenue, costs]))
  const profitColor = METRIC_COLORS.profit
  const lossColor = resolveToken('--danger')

  return (
    <>
      <div className="overflow-y-auto" style={{ maxHeight: MAX_HEIGHT }}>
        <div style={{ height: rows.length * ROW_HEIGHT + AXIS_HEIGHT }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={rows}
              layout="vertical"
              margin={{ top: 0, right: 24, left: 0, bottom: 0 }}
              barGap={BAR_SPEC.gap}
              barCategoryGap="25%"
              // the whole highlighted row is the target, not just the bars inside it
              onClick={(event) => {
                const row = clickedRow(rows, event)
                if (row) onOpen(row.propertyId, row.propertyName)
              }}
              style={{ cursor: 'pointer' }}
            >
              <CartesianGrid stroke={CHART_INFRA.grid} strokeOpacity={0.6} horizontal={false} />
              <XAxis
                type="number"
                domain={axis.domain}
                ticks={axis.ticks}
                // a narrow card skips every other label, never just one
                interval="equidistantPreserveStart"
                tickFormatter={formatMoneyTick}
                tick={{ fill: CHART_INFRA.axis, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="propertyName"
                width={NAME_WIDTH}
                tick={{ fill: CHART_INFRA.axis, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={<ProfitTooltip hasExpenses={hasExpenses} />}
                cursor={{ fill: 'var(--muted)', opacity: 0.5 }}
                isAnimationActive={false}
              />
              <Bar dataKey="netRevenue" radius={BAR_SPEC.radiusRight} maxBarSize={BAR_SPEC.maxBarSize} isAnimationActive={false}>
                {rows.map(({ propertyId, netRevenue }) => (
                  <Cell key={propertyId} fill={netRevenue >= 0 ? profitColor : lossColor} />
                ))}
              </Bar>
              <Bar
                dataKey="costs"
                fill={CHART_INFRA.comparison}
                radius={BAR_SPEC.radiusRight}
                maxBarSize={BAR_SPEC.maxBarSize}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <ChartLegend
        className="mt-3"
        items={[
          { label: hasExpenses ? 'Profit' : 'Net revenue', color: profitColor, shape: 'square' },
          { label: hasExpenses ? 'Fees, taxes and expenses' : 'Fees and taxes', color: CHART_INFRA.comparison, shape: 'square' },
        ]}
      />
    </>
  )
}
