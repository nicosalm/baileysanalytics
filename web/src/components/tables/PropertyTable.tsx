import { memo, useState, useMemo, useCallback, useEffect } from 'react'
import { formatCurrency, formatCompactCurrency, formatPercentage } from '@baileys/utils'
import { useHeldHeight } from '@/hooks/use-held-height'
import { CARD_FOOTER } from '@/lib/layout'
import type { PropertyMetrics } from '@/types/api'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { useModal } from '@/contexts/modal'
import { Pagination } from '@/components/Pagination'
import { SortButton, ariaSort, type SortOrder } from './SortButton'
import { tableStyles } from './table-styles'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 15

type ComparisonMode = 'none' | 'previous-period' | 'previous-year'
type SortField = 'name' | 'revenue' | 'revpan' | 'bookings' | 'occupancy' | 'trend' | 'margin'

interface PropertyProfitability {
  propertyId: string
  grossRevenue: number
  netRevenue: number
}

export interface PropertyTableProps {
  properties: PropertyMetrics[]
  previousProperties?: PropertyMetrics[] | null
  comparisonMode: ComparisonMode
  profitability?: PropertyProfitability[]
}

const getTrend = (current: number, previous?: number) => {
  if (!previous) return 0
  return ((current - previous) / previous) * 100
}

export const PropertyTable = memo(({ properties, previousProperties, comparisonMode, profitability }: PropertyTableProps) => {
  const { openModal } = useModal()
  const [sortField, setSortField] = useState<SortField>('revenue')
  const [sortDirection, setSortDirection] = useState<SortOrder>('desc')
  const [currentPage, setCurrentPage] = useState(1)

  // reset page when data or sort changes
  useEffect(() => {
    setCurrentPage(1)
  }, [properties, sortField, sortDirection])

  const handleSort = useCallback((field: SortField) => {
    setSortField((prevField) => {
      if (prevField === field) {
        setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
        return prevField
      }
      setSortDirection('desc')
      return field
    })
  }, [])

  const handlePropertyClick = useCallback(
    (property: PropertyMetrics) => {
      openModal({
        type: 'property',
        propertyId: property.propertyId,
        propertyName: property.propertyName,
      })
    },
    [openModal],
  )

  const profitabilityMap = useMemo(() => new Map(profitability?.map((p) => [p.propertyId, p]) ?? []), [profitability])

  const previousMap = useMemo(() => new Map(previousProperties?.map((p) => [p.propertyId, p]) ?? []), [previousProperties])

  const sortedProperties = useMemo(() => {
    const sorted = [...properties].sort((a, b) => {
      let aValue: string | number, bValue: string | number

      switch (sortField) {
        case 'name':
          aValue = a.propertyName.toLowerCase()
          bValue = b.propertyName.toLowerCase()
          break
        case 'revenue':
          aValue = a.revenue
          bValue = b.revenue
          break
        case 'bookings':
          aValue = a.bookings
          bValue = b.bookings
          break
        case 'occupancy':
          aValue = a.occupancyRate
          bValue = b.occupancyRate
          break
        case 'revpan':
          aValue = a.revenue / Math.max(a.availableNights, 1)
          bValue = b.revenue / Math.max(b.availableNights, 1)
          break
        case 'margin': {
          const aProf = profitabilityMap.get(a.propertyId)
          const bProf = profitabilityMap.get(b.propertyId)
          aValue = aProf && aProf.grossRevenue > 0 ? (aProf.netRevenue / aProf.grossRevenue) * 100 : 0
          bValue = bProf && bProf.grossRevenue > 0 ? (bProf.netRevenue / bProf.grossRevenue) * 100 : 0
          break
        }
        case 'trend': {
          const aPrev = previousMap.get(a.propertyId)
          const bPrev = previousMap.get(b.propertyId)
          aValue = getTrend(a.revenue, aPrev?.revenue)
          bValue = getTrend(b.revenue, bPrev?.revenue)
          break
        }
        default:
          return 0
      }

      if (sortDirection === 'asc') {
        return aValue > bValue ? 1 : -1
      } else {
        return aValue < bValue ? 1 : -1
      }
    })

    return sorted
  }, [properties, profitabilityMap, previousMap, sortField, sortDirection])

  const totalPages = Math.ceil(sortedProperties.length / PAGE_SIZE)
  const heldRef = useHeldHeight<HTMLDivElement>(currentPage, totalPages > 1, sortedProperties.length)
  const paginatedProperties = sortedProperties.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const sortHeader = (field: SortField, label: string) => {
    const order = sortField === field ? sortDirection : null
    return (
      <th className={tableStyles.th} aria-sort={ariaSort(order)}>
        <SortButton order={order} onClick={() => handleSort(field)}>
          {label}
        </SortButton>
      </th>
    )
  }

  return (
    <div className={tableStyles.card}>
      <div ref={heldRef} className="scroll-cue overflow-x-auto">
        <table className={cn(tableStyles.table, 'w-full')}>
          <thead>
            <tr className={tableStyles.headRow}>
              {sortHeader('name', 'Property')}
              {sortHeader('revenue', 'Revenue')}
              {profitability && profitability.length > 0 && sortHeader('margin', 'Margin')}
              {sortHeader('revpan', 'Per available night')}
              {sortHeader('bookings', 'Bookings')}
              {sortHeader('occupancy', 'Occupancy')}
              {comparisonMode !== 'none' && sortHeader('trend', 'Trend')}
            </tr>
          </thead>
          <tbody>
            {paginatedProperties.map((property) => {
              const previousProperty = previousMap.get(property.propertyId)
              const trend = getTrend(property.revenue, previousProperty?.revenue)
              const isPositive = trend > 0

              return (
                <tr
                  key={property.propertyId}
                  className={cn(tableStyles.row, tableStyles.rowInteractive)}
                  tabIndex={0}
                  onClick={() => handlePropertyClick(property)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handlePropertyClick(property)
                  }}
                >
                  <td className={cn(tableStyles.td, 'whitespace-nowrap')}>
                    <div className="text-sm font-medium text-foreground flex items-center gap-2">
                      {property.propertyName}
                      {property.propertyCode && (
                        <span className="text-[10px] font-mono font-medium text-muted-foreground bg-muted/60 px-1.5 py-0.5 rounded">
                          {property.propertyCode}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className={cn(tableStyles.td, 'whitespace-nowrap')}>
                    <div className="text-sm font-semibold text-foreground">{formatCurrency(property.revenue)}</div>
                    {comparisonMode !== 'none' && previousProperty && (
                      <div className="text-xs text-muted-foreground">vs {formatCompactCurrency(previousProperty.revenue)}</div>
                    )}
                  </td>
                  {profitability &&
                    profitability.length > 0 &&
                    (() => {
                      const prof = profitabilityMap.get(property.propertyId)
                      const margin = prof && prof.grossRevenue > 0 ? (prof.netRevenue / prof.grossRevenue) * 100 : 0
                      return (
                        <td className={cn(tableStyles.td, 'whitespace-nowrap')}>
                          <div className={`text-sm font-medium ${margin < 0 ? 'text-danger-fg' : 'text-foreground'}`}>
                            {formatPercentage(margin, 1)}
                          </div>
                          {prof && <div className="text-xs text-muted-foreground">{formatCompactCurrency(prof.netRevenue)} profit</div>}
                        </td>
                      )
                    })()}
                  <td className={cn(tableStyles.td, 'whitespace-nowrap')}>
                    <div className="text-sm text-foreground">
                      {formatCurrency(property.revenue / Math.max(property.availableNights, 1))}
                    </div>
                    {comparisonMode !== 'none' && previousProperty && (
                      <div className="text-xs text-muted-foreground">
                        vs {formatCompactCurrency(previousProperty.revenue / Math.max(previousProperty.availableNights, 1))}
                      </div>
                    )}
                  </td>
                  <td className={cn(tableStyles.td, 'whitespace-nowrap')}>
                    <div className="text-sm text-foreground">{property.bookings}</div>
                    {comparisonMode !== 'none' && previousProperty && (
                      <div className="text-xs text-muted-foreground">vs {previousProperty.bookings}</div>
                    )}
                  </td>
                  <td className={cn(tableStyles.td, 'whitespace-nowrap')}>
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-muted rounded-full h-2">
                        <div className={`h-2 rounded-full ${'bg-primary'}`} style={{ width: `${property.occupancyRate * 100}%` }} />
                      </div>
                      <span className={`text-sm font-medium ${'text-foreground'}`}>
                        {formatPercentage(property.occupancyRate * 100, 1)}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {property.bookedNights} of {property.availableNights} nights
                    </div>
                  </td>
                  {comparisonMode !== 'none' && (
                    <td className={cn(tableStyles.td, 'whitespace-nowrap')}>
                      {previousProperty ? (
                        <div
                          className={`flex items-center gap-1 ${isPositive ? 'text-success-fg' : trend < 0 ? 'text-danger-fg' : 'text-muted-foreground'}`}
                        >
                          {isPositive ? <TrendingUp className="size-4" /> : trend < 0 ? <TrendingDown className="size-4" /> : null}
                          <span className="text-sm font-medium">{trend !== 0 ? `${Math.abs(trend).toFixed(0)}%` : '—'}</span>
                        </div>
                      ) : (
                        <span className="text-sm text-muted-foreground/70">—</span>
                      )}
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className={CARD_FOOTER}>
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={sortedProperties.length}
          pageSize={PAGE_SIZE}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>
  )
})

PropertyTable.displayName = 'PropertyTable'
