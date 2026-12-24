import type React from 'react'
import { useMemo, useState, useEffect } from 'react'
import { compareStat } from '@/components/lead/compare'
import { StatStrip } from '@/components/lead/StatStrip'
import { cn } from '@/lib/utils'
import { CARD, CARD_FOOTER, CARD_HEADER } from '@/lib/layout'
import { StateWrapper } from '@/components/StateWrapper'
import { DataTable } from '@/components/tables/DataTable'
import { TaxTrendChart } from '@/components/charts/TaxTrendChart'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatCurrency, formatPercentage } from '@/utils/formatters'
import { useDashboard } from '@/contexts/dashboard'
import { detectGranularity } from '@/utils/chart-helpers'
import { authenticatedFetch } from '@/lib/api'
import { useToast } from '@/contexts/toast'
import { downloadCsv } from '@/utils/csv'
import { Pagination } from '@/components/Pagination'
import { METRIC_DEFINITIONS } from '@/lib/metric-definitions'

interface TaxByPropertyRow {
  propertyId: string
  propertyName: string
  totalTax: number
  taxRate: number
}

interface TaxData {
  tax: {
    summary: { totalTax: number; ownerRemitted: number; platformRemitted: number; effectiveRate?: number }
    byProperty: TaxByPropertyRow[]
    byMonth: { month: string; totalTax: number; ownerRemitted?: number; platformRemitted?: number }[]
  }
  metrics?: { revenue?: { gross?: number } }
  previousPeriod?: { revenue?: { gross?: number; taxes?: number } }
}

interface TaxCenterProps {
  data: TaxData | null
  loading: boolean
  onPropertyClick?: (propertyId: string) => void
  onPeriodClick?: (period: string) => void
  comparisonMode?: 'none' | 'previous-period' | 'previous-year'
}

export const TaxCenter: React.FC<TaxCenterProps> = ({ data, loading, onPropertyClick, onPeriodClick, comparisonMode = 'none' }) => {
  const { filters, comparisonLabel } = useDashboard()
  const { addToast } = useToast()
  const [taxPropertyPage, setTaxPropertyPage] = useState(1)

  const TAX_PAGE_SIZE = 15

  const handleDownloadTaxReport = async () => {
    try {
      const response = await authenticatedFetch(`/tax/export?from=${filters.dateRange.from}&to=${filters.dateRange.to}`, {
        method: 'GET',
      })

      if (!response.ok) {
        throw new Error('Failed to download report')
      }

      downloadCsv(`tax-report-${filters.dateRange.from}-to-${filters.dateRange.to}.csv`, await response.text())
      addToast('success', 'Tax report downloaded')
    } catch {
      addToast('error', 'Failed to download tax report')
    }
  }

  // reset page when data changes
  useEffect(() => {
    setTaxPropertyPage(1)
  }, [data])

  const taxData = useMemo(() => {
    if (!data?.tax) return null

    const { summary, byProperty, byMonth } = data.tax
    const previousPeriod = data.previousPeriod

    // Determine granularity based on data format
    const granularity = detectGranularity(byMonth, 'month')

    const totalTax = summary?.totalTax || 0
    const ownerRemitted = summary?.ownerRemitted || summary?.totalTax || 0
    const platformRemitted = summary?.platformRemitted || 0

    // use backend-computed effective rate (taxable base denominator) when available
    const grossRevenue = data.metrics?.revenue?.gross || 0
    const effectiveTaxRate = summary?.effectiveRate ?? (grossRevenue > 0 ? (totalTax / grossRevenue) * 100 : 0)

    // Calculate comparison metrics
    const previousGross = previousPeriod?.revenue?.gross || 0
    const previousTaxes = previousPeriod?.revenue?.taxes || 0
    const previousEffectiveRate = previousGross > 0 ? (previousTaxes / previousGross) * 100 : 0

    const taxGrowth = previousTaxes > 0 ? ((totalTax - previousTaxes) / previousTaxes) * 100 : 0

    const previousOwnerRemitted = previousTaxes * (ownerRemitted / Math.max(totalTax, 1))
    const ownerRemittedGrowth = previousOwnerRemitted > 0 ? ((ownerRemitted - previousOwnerRemitted) / previousOwnerRemitted) * 100 : 0

    return {
      totalTax,
      ownerRemitted,
      platformRemitted,
      effectiveTaxRate,
      propertyCount: byProperty?.length || 0,
      byProperty: byProperty || [],
      byMonth: byMonth || [],
      granularity,
      comparison: {
        previousTaxes,
        previousOwnerRemitted,
        previousEffectiveRate,
        taxGrowth,
        ownerRemittedGrowth,
        periodLabel: comparisonLabel,
      },
    }
  }, [data, comparisonMode, comparisonLabel])

  if (loading || !taxData) {
    return (
      <StateWrapper
        loading={loading}
        empty={!taxData && !loading}
        emptyMessage="No tax data"
        emptySubMessage="Choose dates to see your taxes"
        minHeight={300}
      >
        <div />
      </StateWrapper>
    )
  }

  return (
    <div className="space-y-6">
      <StatStrip
        stats={[
          {
            label: 'Total tax',
            value: formatCurrency(taxData.totalTax),
            tooltip: METRIC_DEFINITIONS.taxCollected,
            note: `${formatPercentage(taxData.effectiveTaxRate, 1)} tax rate`,
            ...compareStat({
              value: taxData.totalTax,
              previous: taxData.comparison.previousTaxes,
              label: taxData.comparison.periodLabel,
              format: formatCurrency,
            }),
          },
          {
            label: 'Paid by you',
            value: formatCurrency(taxData.ownerRemitted),
            tooltip: METRIC_DEFINITIONS.taxOwnerRemitted,
            ...compareStat({
              value: taxData.ownerRemitted,
              previous: taxData.comparison.previousOwnerRemitted,
              label: taxData.comparison.periodLabel,
              format: formatCurrency,
            }),
          },
          { label: 'Paid by platforms', value: formatCurrency(taxData.platformRemitted), tooltip: METRIC_DEFINITIONS.taxPlatformRemitted },
        ]}
      />

      {/* Tax Trend Chart */}
      <TaxTrendChart data={taxData.byMonth} title={`${taxData.granularity} tax`} onPeriodClick={onPeriodClick} />
      <div className={CARD}>
        <div className={cn('border-b', CARD_HEADER)}>
          <div className="flex items-start justify-between">
            <h2 className="font-semibold text-lg text-foreground">Tax by property</h2>
            <Button variant="ghost" size="sm" onClick={handleDownloadTaxReport} className="text-muted-foreground hover:text-foreground">
              <Download className="size-4" />
              Export
            </Button>
          </div>
        </div>
        <DataTable
          data={taxData.byProperty.slice((taxPropertyPage - 1) * TAX_PAGE_SIZE, taxPropertyPage * TAX_PAGE_SIZE)}
          onRowClick={onPropertyClick ? (row: TaxByPropertyRow) => onPropertyClick(row.propertyId) : undefined}
          bare
          columns={[
            {
              key: 'propertyName',
              header: 'Property',
              render: (row: TaxByPropertyRow) => <span className="font-medium">{row.propertyName}</span>,
            },
            {
              key: 'totalTax',
              header: 'Tax',
              align: 'right',
              render: (row: TaxByPropertyRow) => formatCurrency(row.totalTax),
            },
            {
              key: 'taxRate',
              header: 'Tax rate',
              align: 'right',
              render: (row: TaxByPropertyRow) => formatPercentage(row.taxRate, 2),
            },
          ]}
        />
        <div className={CARD_FOOTER}>
          <Pagination
            currentPage={taxPropertyPage}
            totalPages={Math.ceil(taxData.byProperty.length / TAX_PAGE_SIZE)}
            totalItems={taxData.byProperty.length}
            pageSize={TAX_PAGE_SIZE}
            onPageChange={setTaxPropertyPage}
          />
        </div>
      </div>
    </div>
  )
}
