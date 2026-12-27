import { useDashboardBatch } from '@/hooks/use-api'
import { useTagIds, usePropertyIds } from '@/hooks/use-dashboard-utils'
import { useOpenPeriod } from '@/hooks/use-open-period'
import { useViewParam } from '@/hooks/use-view-param'
import { useDashboard } from '@/contexts/dashboard'
import { useModal } from '@/contexts/modal'
import { NoBookings } from '@/components/NoBookings'
import { StateWrapper } from '@/components/StateWrapper'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { PLView } from '@/components/financial/PLView'
import { CashFlowView } from '@/components/financial/CashFlowView'
import { TaxCenter } from '@/components/financial/TaxCenter'
import { detectGranularity } from '@/utils/chart-helpers'
import { formatDollars } from '@/utils/formatters'

const VIEWS = ['profit', 'cash-flow', 'taxes'] as const

export const FinancialDashboard = () => {
  const { filters, comparison } = useDashboard()
  const { openModal } = useModal()
  const [view, setView] = useViewParam(VIEWS)
  const tagIds = useTagIds()
  const propertyIds = usePropertyIds()

  const { data, error, isLoading } = useDashboardBatch(
    'financial',
    filters.dateRange.from,
    filters.dateRange.to,
    tagIds,
    comparison?.range.from,
    comparison?.range.to,
    propertyIds,
  )

  // the three views split the dates the same way
  const openPeriod = useOpenPeriod(detectGranularity((data?.pl.monthlyTrend ?? []).map(({ month }: { month: string }) => month)))

  if (isLoading || error || !data) {
    return (
      <StateWrapper
        loading={isLoading}
        error={error}
        empty={!data && !isLoading && !error}
        emptyMessage="No financial data"
        onRetry={() => window.location.reload()}
        minHeight={400}
        className="py-12"
      >
        <div />
      </StateWrapper>
    )
  }

  const { operatingExpenses, performance } = data.pl.metrics
  const noBookings = performance.totalBookings === 0 && (
    <NoBookings note={operatingExpenses.total > 0 && `Operating expenses were ${formatDollars(operatingExpenses.total)}.`} />
  )

  return (
    <Tabs value={view} onValueChange={setView} className="gap-6">
      <TabsList className="w-full sm:w-fit">
        <TabsTrigger value="profit">Profit and loss</TabsTrigger>
        <TabsTrigger value="cash-flow">Cash flow</TabsTrigger>
        <TabsTrigger value="taxes">Taxes</TabsTrigger>
      </TabsList>

      <TabsContent value="profit">{noBookings || <PLView data={data.pl} onPeriodClick={openPeriod} />}</TabsContent>
      <TabsContent value="cash-flow">
        <CashFlowView data={{ ...data.cashflow, byMonth: data.revenue.byMonth }} onPeriodClick={openPeriod} />
      </TabsContent>
      <TabsContent value="taxes">
        {noBookings || (
          <TaxCenter
            data={data.tax}
            onPropertyClick={(propertyId, propertyName) => openModal({ type: 'property', propertyId, propertyName })}
            onPeriodClick={openPeriod}
          />
        )}
      </TabsContent>
    </Tabs>
  )
}
