import { useState } from 'react'
import { Download } from 'lucide-react'
import { Dot } from '@/components/Dot'
import { compareStat } from '@/components/lead/compare'
import { StatStrip } from '@/components/lead/StatStrip'
import { RevenueChart } from '@/components/charts/RevenueChart'
import { GuestSpendChart } from '@/components/charts/GuestSpendChart'
import type { GuestSpendInput } from '@/components/charts/guest-spend'
import { RevenueFlowList, RevenueFlowSankey } from '@/components/charts/RevenueFlowSankey'
import { ChartWrapper } from '@/components/ChartWrapper'
import { Button } from '@/components/ui/button'
import { useDashboard } from '@/contexts/dashboard'
import { useToast } from '@/contexts/toast'
import { useGoalProgress, viewParams } from '@/hooks/use-api'
import { usePropertyIds, useTagIds } from '@/hooks/use-dashboard-utils'
import { authenticatedFetch } from '@/lib/api'
import { CARD_SPLIT } from '@/lib/layout'
import { METRIC_DEFINITIONS } from '@/lib/metric-definitions'
import { getChargeColor, type ChargeKind } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { detectGranularity, GRANULARITY_WORD } from '@/utils/chart-helpers'
import { startLabel } from '@/utils/comparison'
import { downloadCsv } from '@/utils/csv'
import { formatDollars, formatPercentage } from '@/utils/formatters'
import { getMonthlyGoalValue } from '@/utils/goals'

interface TrendRow {
  month: string
  revenue: number
  hostFees: number
  taxes: number
  // month rows only, because expenses are entered by month
  operatingExpenses?: number
}

interface ChargeDetail {
  type: string
  description: string
  count: number
  total: number
}

export interface PLData {
  metrics: {
    revenue: { gross: number; net: number; hostFees: number; guestFees: number; taxes: number }
    operatingExpenses: { total: number; byCategory: Record<string, number> }
    operatingProfit: number
  }
  platforms: { platform: string; grossRevenue: number }[]
  monthlyTrend: TrendRow[]
  chargeComposition?: Omit<GuestSpendInput, 'grossRevenue' | 'guestFees'> & {
    details: ChargeDetail[]
    byChannel?: { direct: GuestSpendInput; ota: GuestSpendInput }
  }
  previousPeriod?: {
    revenue: { gross: number; hostFees: number; taxes: number }
    operatingExpenses: { total: number }
    operatingProfit: number
    monthlyTrend: TrendRow[]
  } | null
}

const DETAIL_KINDS: Record<string, ChargeKind> = {
  tax: 'tax',
  fee: 'host_fee',
  discount: 'discount',
  cleaning: 'cleaning',
  pet: 'pet',
  credit_card: 'credit_card',
}

const CHART_HEIGHT = 460
const FLOW_HEIGHT = { min: 360, perPlatform: 50, base: 100 }

const granularityOf = (rows: TrendRow[]) => detectGranularity(rows.map(({ month }) => month))
const profitOf = ({ revenue, hostFees, taxes, operatingExpenses = 0 }: TrendRow) => revenue - hostFees - taxes - operatingExpenses

const IndividualCharges = ({ details }: { details: ChargeDetail[] }) => {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <div className="mt-6 border-t border-border pt-4">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="cursor-pointer text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        {isOpen ? 'Hide individual charges' : 'Show individual charges'}
      </button>
      {isOpen && (
        <ul className="mt-3 divide-y divide-border/60">
          {details.map(({ type, description, count, total }) => (
            <li key={`${type}-${description}`} className="flex items-center gap-2 py-2 text-sm">
              <Dot color={getChargeColor(DETAIL_KINDS[type] ?? 'other')} />
              <span className="min-w-0 truncate">{description}</span>
              <span className="mr-auto shrink-0 text-xs text-muted-foreground">
                {count.toLocaleString()} {count === 1 ? 'booking' : 'bookings'}
              </span>
              <span className="shrink-0 font-medium tabular-nums">
                {formatDollars(type === 'discount' ? -Math.abs(total) : Math.abs(total))}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export const PLView = ({ data, onPeriodClick }: { data: PLData; onPeriodClick: (period: string) => void }) => {
  const {
    filters: { dateRange },
    comparison,
  } = useDashboard()
  const { addToast } = useToast()
  const tagIds = useTagIds()
  const propertyIds = usePropertyIds()
  const { data: goalProgress } = useGoalProgress()

  const { metrics, platforms, monthlyTrend, chargeComposition, previousPeriod: previous } = data
  const { revenue, operatingExpenses, operatingProfit } = metrics
  const hasExpenses = operatingExpenses.total > 0
  const profitMargin = revenue.gross > 0 ? (operatingProfit / revenue.gross) * 100 : 0

  const granularity = granularityOf(monthlyTrend)
  const isMonthly = granularity === 'Monthly'
  const hasMonthlyExpenses = hasExpenses && monthlyTrend.some((row) => row.operatingExpenses !== undefined)
  // two lines can only share an axis when both are split the same way
  const earlierRows = previous && granularityOf(previous.monthlyTrend) === granularity ? previous.monthlyTrend : null

  const downloadCharges = async () => {
    try {
      const response = await authenticatedFetch(
        `/financial/charges-export?${viewParams(dateRange.from, dateRange.to, tagIds, propertyIds)}`,
        { method: 'GET' },
      )
      if (!response.ok) throw new Error('Export failed')
      downloadCsv(`charge-composition-${dateRange.from}-to-${dateRange.to}.csv`, await response.text())
      addToast('success', 'Charges exported')
    } catch {
      addToast('error', "The export didn't work. Try again in a moment.")
    }
  }

  const flow = {
    platforms,
    hostFees: revenue.hostFees,
    guestFees: revenue.guestFees,
    taxes: revenue.taxes,
    operatingExpenses,
    grossRevenue: revenue.gross,
    netRevenue: revenue.net,
    operatingProfit,
  }

  return (
    <div className="space-y-6">
      <StatStrip
        stats={[
          {
            label: 'Revenue',
            value: formatDollars(revenue.gross),
            tooltip: METRIC_DEFINITIONS.revenue,
            ...compareStat({ value: revenue.gross, previous: previous?.revenue.gross, comparison, format: formatDollars }),
          },
          {
            label: hasExpenses ? 'Fees and expenses' : 'Platform fees',
            value: formatDollars(revenue.hostFees + operatingExpenses.total),
            tooltip: METRIC_DEFINITIONS.costs,
            ...compareStat({
              value: revenue.hostFees + operatingExpenses.total,
              previous: previous && previous.revenue.hostFees + previous.operatingExpenses.total,
              comparison,
              format: formatDollars,
              isLowerBetter: true,
            }),
          },
          {
            label: 'Taxes',
            value: formatDollars(revenue.taxes),
            tooltip: METRIC_DEFINITIONS.taxCollected,
            ...compareStat({
              value: revenue.taxes,
              previous: previous?.revenue.taxes,
              comparison,
              format: formatDollars,
              isNeutral: true,
            }),
          },
          {
            label: hasExpenses ? 'Operating profit' : 'Net revenue',
            value: formatDollars(operatingProfit),
            tooltip: hasExpenses ? METRIC_DEFINITIONS.operatingProfit : METRIC_DEFINITIONS.netRevenue,
            isNegative: operatingProfit < 0,
            ...compareStat({ value: operatingProfit, previous: previous?.operatingProfit, comparison, format: formatDollars }),
          },
        ]}
      />

      {platforms.length > 0 && (
        <ChartWrapper
          title="Where your revenue goes"
          height="auto"
          actions={
            operatingProfit > 0 && (
              <p className="text-right text-sm text-muted-foreground">
                You kept <span className="font-semibold text-foreground">{formatPercentage(profitMargin, 0)}</span>
              </p>
            )
          }
        >
          <div
            className="hidden md:block"
            style={{ height: Math.max(FLOW_HEIGHT.min, platforms.length * FLOW_HEIGHT.perPlatform + FLOW_HEIGHT.base) }}
          >
            <RevenueFlowSankey data={flow} />
          </div>
          <div className="md:hidden">
            <RevenueFlowList data={flow} />
          </div>
        </ChartWrapper>
      )}

      <div className={cn(CARD_SPLIT, 'items-start')}>
        <RevenueChart
          title={`Revenue and profit by ${GRANULARITY_WORD[granularity]}`}
          data={monthlyTrend.map((row, i) => ({
            month: row.month,
            revenue: row.revenue,
            profit: profitOf(row),
            previousRevenue: earlierRows?.[i]?.revenue,
            previousProfit: earlierRows?.[i] && profitOf(earlierRows[i]),
          }))}
          profitLabel={hasMonthlyExpenses ? 'Operating profit' : 'Net revenue'}
          earlierLabel={comparison && earlierRows ? startLabel(comparison.label) : undefined}
          goal={isMonthly ? getMonthlyGoalValue(goalProgress, 'revenue') : null}
          height={CHART_HEIGHT}
          onPeriodClick={onPeriodClick}
        />
        {chargeComposition && chargeComposition.details.length > 0 && (
          <GuestSpendChart
            grossRevenue={revenue.gross}
            guestFees={revenue.guestFees}
            chargeComposition={chargeComposition}
            byChannel={chargeComposition.byChannel}
            actions={
              <Button variant="ghost" size="sm" onClick={downloadCharges} className="text-muted-foreground hover:text-foreground">
                <Download className="size-4" />
                Export
              </Button>
            }
          >
            <IndividualCharges details={chargeComposition.details} />
          </GuestSpendChart>
        )}
      </div>
    </div>
  )
}
