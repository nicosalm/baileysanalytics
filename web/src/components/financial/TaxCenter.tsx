import { Download } from 'lucide-react'
import { compareStat } from '@/components/lead/compare'
import { StatStrip } from '@/components/lead/StatStrip'
import { TaxTrendChart, type TaxPoint } from '@/components/charts/TaxTrendChart'
import { DataTable } from '@/components/tables/DataTable'
import { Button } from '@/components/ui/button'
import { useDashboard } from '@/contexts/dashboard'
import { useToast } from '@/contexts/toast'
import { viewParams } from '@/hooks/use-api'
import { usePropertyIds, useTagIds } from '@/hooks/use-dashboard-utils'
import { authenticatedFetch } from '@/lib/api'
import { CARD, CARD_HEADER } from '@/lib/layout'
import { METRIC_DEFINITIONS } from '@/lib/metric-definitions'
import { cn } from '@/lib/utils'
import { detectGranularity, GRANULARITY_WORD } from '@/utils/chart-helpers'
import { downloadCsv } from '@/utils/csv'
import { formatDollars, formatPercentage } from '@/utils/formatters'

interface TaxSummary {
  totalTax: number
  ownerRemitted: number
  platformRemitted: number
  effectiveRate: number
}

interface PropertyTax {
  propertyId: string
  propertyName: string
  totalTax: number
  taxRate: number
}

export interface TaxData {
  summary: TaxSummary
  byProperty: PropertyTax[]
  byMonth: TaxPoint[]
  previousPeriod?: { summary: TaxSummary } | null
}

interface TaxCenterProps {
  data: TaxData
  onPropertyClick: (propertyId: string, propertyName: string) => void
  onPeriodClick: (period: string) => void
}

const PAGE_SIZE = 15

export const TaxCenter = ({ data, onPropertyClick, onPeriodClick }: TaxCenterProps) => {
  const {
    filters: { dateRange },
    comparison,
  } = useDashboard()
  const { addToast } = useToast()
  const tagIds = useTagIds()
  const propertyIds = usePropertyIds()
  const { summary, byMonth, byProperty } = data
  const previous = data.previousPeriod?.summary

  const downloadReport = async () => {
    try {
      const response = await authenticatedFetch(`/tax/export?${viewParams(dateRange.from, dateRange.to, tagIds, propertyIds)}`, {
        method: 'GET',
      })
      if (!response.ok) throw new Error('Export failed')
      downloadCsv(`tax-report-${dateRange.from}-to-${dateRange.to}.csv`, await response.text())
      addToast('success', 'Taxes exported')
    } catch {
      addToast('error', "The export didn't work. Try again in a moment.")
    }
  }

  // more or less tax is neither good nor bad, so its arrow has no color
  const compare = (value: number, earlier: number | undefined) =>
    compareStat({ value, previous: earlier, comparison, format: formatDollars, isNeutral: true })

  return (
    <div className="space-y-6">
      <StatStrip
        stats={[
          {
            label: 'Total tax',
            value: formatDollars(summary.totalTax),
            tooltip: METRIC_DEFINITIONS.taxCollected,
            note: `${formatPercentage(summary.effectiveRate, 1)} tax rate`,
            ...compare(summary.totalTax, previous?.totalTax),
          },
          {
            label: 'Paid by you',
            value: formatDollars(summary.ownerRemitted),
            tooltip: METRIC_DEFINITIONS.taxOwnerRemitted,
            ...compare(summary.ownerRemitted, previous?.ownerRemitted),
          },
          {
            label: 'Paid by platforms',
            value: formatDollars(summary.platformRemitted),
            tooltip: METRIC_DEFINITIONS.taxPlatformRemitted,
            ...compare(summary.platformRemitted, previous?.platformRemitted),
          },
        ]}
      />

      <TaxTrendChart
        title={`Tax by ${GRANULARITY_WORD[detectGranularity(byMonth.map(({ month }) => month))]}`}
        data={byMonth}
        onPeriodClick={onPeriodClick}
      />

      <div className={CARD}>
        <div className={cn('flex items-start justify-between border-b border-border', CARD_HEADER)}>
          <h2 className="text-lg font-semibold">Tax by property</h2>
          <Button variant="ghost" size="sm" onClick={downloadReport} className="text-muted-foreground hover:text-foreground">
            <Download className="size-4" />
            Export
          </Button>
        </div>
        <DataTable
          bare
          data={byProperty}
          getRowId={({ propertyId }) => propertyId}
          onRowClick={({ propertyId, propertyName }) => onPropertyClick(propertyId, propertyName)}
          pageSize={PAGE_SIZE}
          sortBy="totalTax"
          sortOrder="desc"
          columns={[
            {
              key: 'propertyName',
              header: 'Property',
              sortable: true,
              render: ({ propertyName }) => <span className="font-medium">{propertyName}</span>,
            },
            { key: 'totalTax', header: 'Tax', align: 'right', sortable: true, render: ({ totalTax }) => formatDollars(totalTax) },
            { key: 'taxRate', header: 'Tax rate', align: 'right', sortable: true, render: ({ taxRate }) => formatPercentage(taxRate, 2) },
          ]}
        />
      </div>
    </div>
  )
}
