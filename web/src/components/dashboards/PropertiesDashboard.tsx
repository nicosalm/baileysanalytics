import { ChartWrapper } from '@/components/ChartWrapper'
import { NoBookings } from '@/components/NoBookings'
import { StateWrapper } from '@/components/StateWrapper'
import { PlatformMixBars, type PropertyPlatformMix } from '@/components/charts/PlatformMixBars'
import { ProfitabilityChart, type PropertyProfitability } from '@/components/charts/ProfitabilityChart'
import { TopProperties } from '@/components/properties/TopProperties'
import { PropertyTable } from '@/components/tables/PropertyTable'
import { useDashboard } from '@/contexts/dashboard'
import { useModal } from '@/contexts/modal'
import { useDashboardBatch } from '@/hooks/use-api'
import { useTagIds, usePropertyIds } from '@/hooks/use-dashboard-utils'
import { CARD_SPLIT } from '@/lib/layout'
import type { PropertyMetrics } from '@/types/api'

interface PropertiesData {
  properties: PropertyMetrics[]
  previousProperties?: PropertyMetrics[]
  profitability: PropertyProfitability[]
  platformMix: PropertyPlatformMix[]
}

export const PropertiesDashboard = () => {
  const { filters, comparison } = useDashboard()
  const { openModal } = useModal()

  const { data, error, isLoading } = useDashboardBatch(
    'properties',
    filters.dateRange.from,
    filters.dateRange.to,
    useTagIds(),
    comparison?.range.from,
    comparison?.range.to,
    usePropertyIds(),
  )
  const { properties = [], previousProperties, profitability = [], platformMix = [] } = (data ?? {}) as Partial<PropertiesData>

  if (isLoading || error || properties.length === 0) {
    return (
      <StateWrapper
        loading={isLoading}
        error={error}
        empty
        emptyMessage="No properties"
        emptySubMessage="Your properties appear here after they sync from OwnerRez."
        onRetry={() => window.location.reload()}
        minHeight={400}
        className="py-12"
      >
        <div />
      </StateWrapper>
    )
  }

  if (properties.every(({ bookings }) => bookings === 0)) return <NoBookings />

  const previous = comparison ? previousProperties : undefined
  // as on Overview, there is no profit to speak of before expenses are entered
  const hasExpenses = profitability.some(({ operatingExpenses }) => operatingExpenses > 0)
  const openProperty = (propertyId: string, propertyName: string) => openModal({ type: 'property', propertyId, propertyName })

  return (
    <div className="space-y-6">
      <TopProperties properties={properties} previous={previous} comparison={comparison} onOpen={openProperty} />
      <PropertyTable
        properties={properties}
        previous={previous}
        profitability={profitability}
        hasExpenses={hasExpenses}
        hasChange={!!comparison && !comparison.isUnfinished}
        onOpen={openProperty}
      />
      <div className={CARD_SPLIT}>
        <ChartWrapper
          title={hasExpenses ? 'Profit by property' : 'Net revenue by property'}
          height="auto"
          noData={profitability.length === 0}
        >
          <ProfitabilityChart data={profitability} hasExpenses={hasExpenses} onOpen={openProperty} />
        </ChartWrapper>
        <ChartWrapper title="Revenue by platform" height="auto" noData={platformMix.length === 0}>
          <PlatformMixBars data={platformMix} onOpen={openProperty} />
        </ChartWrapper>
      </div>
    </div>
  )
}
