import { Dot } from '@/components/Dot'
import type React from 'react'
import { useMemo, useState } from 'react'
import { compareStat } from '@/components/lead/compare'
import { StatStrip } from '@/components/lead/StatStrip'
import { StateWrapper } from '@/components/StateWrapper'
import { RevenueChart } from '@/components/charts/RevenueChart'
import { GuestSpendChart } from '@/components/charts/GuestSpendChart'
import { RevenueFlowList, RevenueFlowSankey } from '@/components/charts/RevenueFlowSankey'
import { ChartWrapper } from '@/components/ChartWrapper'
import { useGoalProgress } from '@/hooks/use-api'
import { getMonthlyGoalValue } from '@/utils/goals'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { authenticatedFetch } from '@/lib/api'
import { getChargeColor, type ChargeKind } from '@/lib/theme'
import { useToast } from '@/contexts/toast'
import { downloadCsv } from '@/utils/csv'
import { formatPercentage, formatCurrency } from '@/utils/formatters'
import { detectGranularity } from '@/utils/chart-helpers'
import { isWholeMonth } from '@/utils/whole-months'
import { useDashboard } from '@/contexts/dashboard'
import { METRIC_DEFINITIONS } from '@/lib/metric-definitions'

interface PlatformEntry {
  platform: string
  grossRevenue: number
}

interface MonthlyTrendEntry {
  month: string
  revenue: number
  hostFees?: number
  taxes?: number
}

interface PreviousPeriodData {
  revenue?: { gross?: number; net?: number; platformFees?: number; hostFees?: number; taxes?: number }
  operatingExpenses?: { total: number; byCategory: Record<string, number> }
  operatingProfit?: number
  monthlyTrend?: MonthlyTrendEntry[]
}

const DETAIL_KINDS: Record<string, ChargeKind> = {
  tax: 'tax',
  fee: 'host_fee',
  discount: 'discount',
  cleaning: 'cleaning',
  pet: 'pet',
  credit_card: 'credit_card',
}

const chargeKindFor = (type: string): ChargeKind => DETAIL_KINDS[type] ?? 'other'

interface ChargeDetail {
  type: string
  description: string
  count: number
  total: number
}

interface ChannelCharges {
  taxes: number
  fees: number
  discounts: number
  cleaningAndLinens: number
  petFees: number
  creditCardFees: number
  otherSurcharges: number
  grossRevenue: number
  guestFees: number
}

interface ChargeComposition {
  taxes: number
  fees: number
  discounts: number
  cleaningAndLinens: number
  petFees: number
  creditCardFees: number
  otherSurcharges: number
  details: ChargeDetail[]
  byChannel?: {
    direct: ChannelCharges
    ota: ChannelCharges
  }
}

interface PLData {
  metrics: {
    revenue: { gross: number; net: number; platformFees: number; hostFees: number; guestFees: number; taxes: number }
    operatingExpenses: { total: number; byCategory: Record<string, number> }
    operatingProfit?: number
  }
  platforms: PlatformEntry[]
  previousPeriod?: PreviousPeriodData
  monthlyTrend: MonthlyTrendEntry[]
  chargeComposition?: ChargeComposition
  effectiveTaxRate?: number
}

interface PLViewProps {
  data: PLData | null
  loading: boolean
  onPeriodClick?: (period: string) => void
  comparisonMode?: 'none' | 'previous-period' | 'previous-year'
}

export const PLView: React.FC<PLViewProps> = ({ data, loading, onPeriodClick, comparisonMode = 'none' }) => {
  const { filters, comparisonLabel } = useDashboard()
  const { addToast } = useToast()
  const { data: goalProgressData } = useGoalProgress()
  const revenueGoal = getMonthlyGoalValue(goalProgressData, 'revenue')
  const [chargesExpanded, setChargesExpanded] = useState(false)

  const handleDownloadCharges = async () => {
    try {
      const response = await authenticatedFetch(`/financial/charges-export?from=${filters.dateRange.from}&to=${filters.dateRange.to}`, {
        method: 'GET',
      })

      if (!response.ok) {
        throw new Error('Failed to download report')
      }

      downloadCsv(`charge-composition-${filters.dateRange.from}-to-${filters.dateRange.to}.csv`, await response.text())
      addToast('success', 'Charge composition exported')
    } catch {
      addToast('error', 'Failed to download charge composition')
    }
  }

  const processedData = useMemo(() => {
    if (!data?.metrics) return null

    const { metrics, platforms, previousPeriod, monthlyTrend } = data

    // Determine granularity based on data format
    const granularity = detectGranularity(monthlyTrend as unknown as Record<string, string | number>[], 'month')

    // Access data exactly as the original did
    const grossRevenue = metrics.revenue?.gross || 0
    const netRevenue = metrics.revenue?.net || 0
    const platformFees = metrics.revenue?.platformFees || 0
    const hostFees = metrics.revenue?.hostFees || 0
    const guestFees = metrics.revenue?.guestFees || 0
    const taxes = metrics.revenue?.taxes || 0
    const operatingExpenses = metrics.operatingExpenses || { total: 0, byCategory: {} }
    const operatingProfit = metrics.operatingProfit ?? netRevenue - operatingExpenses.total

    const totalCosts = hostFees + operatingExpenses.total
    const operatingMargin = grossRevenue > 0 ? (operatingProfit / grossRevenue) * 100 : 0

    const profitMargin = grossRevenue > 0 ? (netRevenue / grossRevenue) * 100 : 0

    const revenueGrowth = previousPeriod?.revenue?.gross
      ? ((grossRevenue - previousPeriod.revenue.gross) / previousPeriod.revenue.gross) * 100
      : 0

    const profitGrowth = previousPeriod?.revenue?.net ? ((netRevenue - previousPeriod.revenue.net) / previousPeriod.revenue.net) * 100 : 0

    const previousOperatingExpenses = previousPeriod?.operatingExpenses || { total: 0, byCategory: {} }
    const previousTotalCosts = (previousPeriod?.revenue?.hostFees || 0) + previousOperatingExpenses.total
    const costsGrowth = previousTotalCosts > 0 ? ((totalCosts - previousTotalCosts) / previousTotalCosts) * 100 : 0

    const previousTaxes = previousPeriod?.revenue?.taxes || 0
    const taxesGrowth = previousTaxes > 0 ? ((taxes - previousTaxes) / previousTaxes) * 100 : 0

    const previousOperatingProfit = previousPeriod?.operatingProfit ?? (previousPeriod?.revenue?.net || 0) - previousOperatingExpenses.total
    const operatingProfitGrowth =
      previousOperatingProfit > 0 ? ((operatingProfit - previousOperatingProfit) / previousOperatingProfit) * 100 : 0

    const prevGross = previousPeriod?.revenue?.gross ?? 0
    const prevNet = previousPeriod?.revenue?.net ?? 0
    const previousProfitMargin = prevGross > 0 ? (prevNet / prevGross) * 100 : 0

    const profitMarginChange = previousProfitMargin > 0 ? profitMargin - previousProfitMargin : 0

    const platformData =
      platforms?.map((p: PlatformEntry) => ({
        name: p.platform || 'Unassigned',
        revenue: p.grossRevenue || 0,
        percentage: grossRevenue > 0 ? (p.grossRevenue / grossRevenue) * 100 : 0,
      })) || []

    const prevTrendMap = new Map((previousPeriod?.monthlyTrend as MonthlyTrendEntry[] | undefined)?.map((pm) => [pm.month, pm]) ?? [])
    const monthlyData =
      monthlyTrend?.map((m: MonthlyTrendEntry, index: number) => {
        const prevData = prevTrendMap.get(m.month) || previousPeriod?.monthlyTrend?.[index]

        const monthRevenue = m.revenue || 0
        const monthFees = m.hostFees ?? monthRevenue * (hostFees / Math.max(grossRevenue, 1))
        const monthTaxes = m.taxes ?? monthRevenue * (taxes / Math.max(grossRevenue, 1))
        const monthProfit = monthRevenue - monthFees - monthTaxes

        return {
          month: m.month,
          revenue: monthRevenue,
          platformFees: monthFees,
          taxes: monthTaxes,
          profit: monthProfit,
          costs: monthFees + monthTaxes,
          previousRevenue: prevData ? prevData.revenue || 0 : undefined,
          previousProfit: prevData
            ? (() => {
                const pr = prevData.revenue || 0
                const pf = prevData.hostFees ?? pr * (hostFees / Math.max(grossRevenue, 1))
                const pt = prevData.taxes ?? pr * (taxes / Math.max(grossRevenue, 1))
                return pr - pf - pt
              })()
            : undefined,
        }
      }) || []

    // aggregate trend entries to actual months before computing highlights
    // (trend data can be daily or weekly, but best/lowest should be per-month)
    const monthAgg = new Map<string, number>()
    for (const m of monthlyData) {
      const monthKey = m.month.substring(0, 7)
      monthAgg.set(monthKey, (monthAgg.get(monthKey) || 0) + (m.revenue || 0))
    }
    const monthEntries = Array.from(monthAgg.entries())
      .map(([month, revenue]) => ({ month, revenue }))
      .filter(({ month }) => isWholeMonth(month, filters.dateRange))
    const monthRevenues = monthEntries.map((m) => m.revenue)
    const avgMonthlyRevenue = monthRevenues.length > 0 ? monthRevenues.reduce((sum, r) => sum + r, 0) / monthRevenues.length : 0
    const bestMonthValue = monthRevenues.length > 0 ? Math.max(...monthRevenues) : 0
    const lowestMonthValue = monthRevenues.length > 0 ? Math.min(...monthRevenues) : 0
    const bestMonth = monthEntries.find((m) => m.revenue === bestMonthValue)
    const lowestMonth = monthEntries.find((m) => m.revenue === lowestMonthValue)

    const formatMonthLabel = (month?: string) => {
      if (!month) return undefined
      const parts = month.split('-')
      if (parts.length < 2) return month
      return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    }

    return {
      revenue: {
        gross: grossRevenue,
        net: netRevenue,
        platformFees,
        hostFees,
        guestFees,
        taxes,
        operatingExpenses,
        operatingProfit,
        totalCosts,
      },
      profitability: {
        marginPercent: profitMargin,
        operatingMargin,
      },
      comparison: {
        revenueGrowth,
        profitGrowth,
        costsGrowth,
        taxesGrowth,
        operatingProfitGrowth,
        profitMarginChange,
        previousRevenue: previousPeriod?.revenue?.gross || 0,
        previousProfit: previousPeriod?.revenue?.net || 0,
        previousTotalCosts,
        previousTaxes,
        previousOperatingProfit,
        previousProfitMargin,
        periodLabel: comparisonLabel,
        hasComparison: comparisonMode !== 'none' && previousPeriod && monthlyData.some((m) => m.previousRevenue !== undefined),
      },
      platforms: platformData,
      monthly: monthlyData,
      granularity,
      revenueFlow: {
        platforms: platformData.map((p) => ({ platform: p.name, grossRevenue: p.revenue })),
        hostFees,
        guestFees,
        taxes,
        operatingExpenses,
        grossRevenue,
        netRevenue,
        operatingProfit,
      },
      highlights: {
        avgMonthlyRevenue,
        bestMonthValue,
        bestMonthLabel: formatMonthLabel(bestMonth?.month),
        lowestMonthValue,
        lowestMonthLabel: formatMonthLabel(lowestMonth?.month),
        monthCount: monthEntries.length,
      },
    }
  }, [data, comparisonMode, comparisonLabel, filters.dateRange])

  if (loading || !processedData) {
    return (
      <StateWrapper
        loading={loading}
        error={null}
        empty={!data && !loading}
        emptyMessage="No financial data"
        emptySubMessage="Choose dates to see your profit and loss"
        minHeight={300}
      >
        <div />
      </StateWrapper>
    )
  }

  const { revenue, profitability, comparison, platforms, monthly, granularity, highlights, revenueFlow } = processedData
  const hasExpenses = revenue.operatingExpenses.total > 0

  return (
    <div className="space-y-6">
      <StatStrip
        stats={[
          {
            label: 'Revenue',
            value: formatCurrency(revenue.gross),
            tooltip: METRIC_DEFINITIONS.revenue,
            ...compareStat({
              value: revenue.gross,
              previous: comparison.previousRevenue,
              label: comparison.periodLabel,
              format: formatCurrency,
            }),
          },
          {
            label: hasExpenses ? 'Fees and expenses' : 'Platform fees',
            value: formatCurrency(revenue.totalCosts),
            tooltip: METRIC_DEFINITIONS.costs,
            ...compareStat({
              value: revenue.totalCosts,
              previous: comparison.previousTotalCosts,
              label: comparison.periodLabel,
              format: formatCurrency,
              isLowerBetter: true,
            }),
          },
          {
            label: 'Taxes',
            value: formatCurrency(revenue.taxes),
            tooltip: METRIC_DEFINITIONS.taxCollected,
            ...compareStat({
              value: revenue.taxes,
              previous: comparison.previousTaxes,
              label: comparison.periodLabel,
              format: formatCurrency,
            }),
          },
          {
            label: hasExpenses ? 'Operating profit' : 'Net revenue',
            value: formatCurrency(revenue.operatingProfit),
            tooltip: hasExpenses ? METRIC_DEFINITIONS.operatingProfit : METRIC_DEFINITIONS.netRevenue,
            isNegative: revenue.operatingProfit < 0,
            ...compareStat({
              value: revenue.operatingProfit,
              previous: comparison.previousOperatingProfit,
              label: comparison.periodLabel,
              format: formatCurrency,
            }),
          },
        ]}
      />

      {platforms.length > 0 && (
        <ChartWrapper
          title="Where your revenue goes"
          height="auto"
          responsive={false}
          actions={
            revenue.operatingProfit > 0 && (
              <p className="text-right text-sm text-muted-foreground">
                You kept <span className="font-semibold text-foreground">{formatPercentage(profitability.operatingMargin, 0)}</span>
              </p>
            )
          }
        >
          <div className="hidden md:block" style={{ height: Math.max(360, platforms.length * 50 + 100) }}>
            <RevenueFlowSankey data={revenueFlow} />
          </div>
          <div className="md:hidden">
            <RevenueFlowList data={revenueFlow} />
          </div>
        </ChartWrapper>
      )}

      {/* P&L Chart - Direct without wrapper */}
      <RevenueChart
        data={monthly}
        title={`${granularity} revenue and profit`}
        showProfit={true}
        showComparison={comparison.hasComparison}
        comparisonLabel={comparisonLabel}
        onPeriodClick={onPeriodClick}
        height={360}
        revenueGoal={revenueGoal}
      />

      {highlights.monthCount > 1 && (
        <StatStrip
          stats={[
            { label: 'Average month', value: formatCurrency(highlights.avgMonthlyRevenue) },
            { label: 'Best month', value: formatCurrency(highlights.bestMonthValue), note: highlights.bestMonthLabel },
            { label: 'Slowest month', value: formatCurrency(highlights.lowestMonthValue), note: highlights.lowestMonthLabel },
          ]}
        />
      )}

      {/* guest charges */}
      {data?.chargeComposition && data.chargeComposition.details.length > 0 && (
        <GuestSpendChart
          grossRevenue={revenue.gross}
          guestFees={revenue.guestFees}
          chargeComposition={data.chargeComposition}
          byChannel={data.chargeComposition.byChannel}
          actions={
            <Button variant="ghost" size="sm" onClick={handleDownloadCharges} className="text-muted-foreground hover:text-foreground">
              <Download className="size-4" />
              Export
            </Button>
          }
        >
          <div className="mt-6 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => setChargesExpanded(!chargesExpanded)}
              aria-expanded={chargesExpanded}
              className="cursor-pointer text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              {chargesExpanded ? 'Hide individual charges' : 'Show individual charges'}
            </button>
            {chargesExpanded && (
              <ul className="mt-3 divide-y divide-border/60">
                {data.chargeComposition.details.map((detail: ChargeDetail) => (
                  <li key={`${detail.type}-${detail.description}`} className="flex items-center gap-2 py-2 text-sm">
                    <Dot color={getChargeColor(chargeKindFor(detail.type))} />
                    <span className="min-w-0 truncate">{detail.description}</span>
                    <span className="mr-auto shrink-0 text-xs text-muted-foreground">
                      {detail.count.toLocaleString()} {detail.count === 1 ? 'booking' : 'bookings'}
                    </span>
                    <span className="shrink-0 font-medium tabular-nums">
                      {detail.type === 'discount' ? '-' : ''}
                      {formatCurrency(Math.abs(detail.total))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </GuestSpendChart>
      )}
    </div>
  )
}
