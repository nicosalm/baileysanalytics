import { type ReactNode, useMemo, useState } from 'react'
import { formatPercentage, sumBy } from '@baileys/utils'
import { Trend } from '@/components/MetricCard'
import { Pagination } from '@/components/Pagination'
import type { PropertyProfitability } from '@/components/charts/ProfitabilityChart'
import { useHeldHeight } from '@/hooks/use-held-height'
import { CARD_FOOTER } from '@/lib/layout'
import { cn } from '@/lib/utils'
import type { PropertyMetrics } from '@/types/api'
import { formatDollars } from '@/utils/formatters'
import { ariaSort, SortButton, type SortOrder } from './SortButton'
import { tableStyles } from './table-styles'

const PAGE_SIZE = 15

interface PropertyTableProps {
  properties: PropertyMetrics[]
  previous?: PropertyMetrics[]
  profitability: PropertyProfitability[]
  hasExpenses: boolean
  // the change since the dates compared with. left out while the chosen dates aren't over
  hasChange: boolean
  onOpen: (propertyId: string, propertyName: string) => void
}

type Counts = Pick<PropertyMetrics, 'revenue' | 'bookings' | 'bookedNights' | 'availableNights'>

interface Row extends Counts {
  id: string
  name: string
  before?: Counts
  profit?: number
}

const perNight = ({ revenue, availableNights }: Counts) => revenue / Math.max(availableNights, 1)
const occupancy = ({ bookedNights, availableNights }: Counts) => (availableNights > 0 ? (bookedNights / availableNights) * 100 : 0)
const margin = ({ revenue, profit = 0 }: Row) => (revenue > 0 ? (profit / revenue) * 100 : 0)
const change = ({ revenue, before }: Row) => (before?.revenue ? ((revenue - before.revenue) / before.revenue) * 100 : null)

const SORT_VALUE = {
  name: ({ name }: Row) => name.toLowerCase(),
  revenue: ({ revenue }: Row) => revenue,
  change: (row: Row) => change(row) ?? Number.NEGATIVE_INFINITY,
  margin,
  perNight,
  bookings: ({ bookings }: Row) => bookings,
  occupancy,
}
type SortField = keyof typeof SORT_VALUE

const sumCounts = (rows: Counts[]): Counts => ({
  revenue: sumBy(rows, (row) => row.revenue),
  bookings: sumBy(rows, (row) => row.bookings),
  bookedNights: sumBy(rows, (row) => row.bookedNights),
  availableNights: sumBy(rows, (row) => row.availableNights),
})

const describeResult = (amount: number, hasExpenses: boolean) =>
  hasExpenses ? `${formatDollars(Math.abs(amount))} ${amount < 0 ? 'loss' : 'profit'}` : `${formatDollars(amount)} net revenue`

const Cell = ({ children, note }: { children: ReactNode; note?: ReactNode }) => (
  <td className={cn(tableStyles.td, 'whitespace-nowrap text-right tabular-nums')}>
    <span className="block font-medium">{children}</span>
    {note && <span className="block text-xs text-muted-foreground">{note}</span>}
  </td>
)

export const PropertyTable = ({ properties, previous, profitability, hasExpenses, hasChange, onOpen }: PropertyTableProps) => {
  const [sort, setSort] = useState<{ field: SortField; order: SortOrder }>({ field: 'revenue', order: 'desc' })
  const [chosenPage, setPage] = useState(1)
  const hasProfit = profitability.length > 0

  const { rows, total } = useMemo(() => {
    const before = new Map(previous?.map((property) => [property.propertyId, property]))
    const profit = new Map(profitability.map(({ propertyId, netRevenue }) => [propertyId, netRevenue]))
    const rows: Row[] = properties.map((property) => ({
      ...property,
      id: property.propertyId,
      name: property.propertyName,
      before: before.get(property.propertyId),
      profit: profit.get(property.propertyId),
    }))
    const total: Row = {
      ...sumCounts(properties),
      id: 'total',
      name: 'All properties',
      before: previous && sumCounts(previous),
      profit: sumBy(profitability, ({ netRevenue }) => netRevenue),
    }
    return { rows, total }
  }, [properties, previous, profitability])

  const sorted = useMemo(() => {
    const value = SORT_VALUE[sort.field]
    const direction = sort.order === 'asc' ? 1 : -1
    return [...rows].sort((a, b) => {
      const [x, y] = [value(a), value(b)]
      return x === y ? 0 : (x > y ? 1 : -1) * direction
    })
  }, [rows, sort])

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const page = Math.min(chosenPage, totalPages)
  const heldRef = useHeldHeight<HTMLDivElement>(page, totalPages > 1, sorted.length)

  const heading = (field: SortField, label: string) => {
    const order = sort.field === field ? sort.order : null
    const align = field === 'name' ? 'left' : 'right'
    return (
      <th className={cn(tableStyles.th, align === 'right' && 'text-right')} aria-sort={ariaSort(order)}>
        <SortButton
          order={order}
          align={align}
          onClick={() => {
            setSort({ field, order: order === 'desc' ? 'asc' : 'desc' })
            setPage(1)
          }}
        >
          {label}
        </SortButton>
      </th>
    )
  }

  // a property's row and the total are read the same way
  const figures = (row: Row) => {
    const { before, profit = 0 } = row
    const difference = change(row)
    return (
      <>
        <Cell note={before && `vs ${formatDollars(before.revenue)}`}>{formatDollars(row.revenue)}</Cell>
        {hasChange && <Cell>{difference === null ? '–' : <Trend value={difference} isPositive={difference > 0} />}</Cell>}
        {hasProfit && (
          <Cell note={describeResult(profit, hasExpenses)}>
            <span className={profit < 0 ? 'text-danger-fg' : undefined}>{formatPercentage(margin(row), 1)}</span>
          </Cell>
        )}
        <Cell note={before && `vs ${formatDollars(perNight(before))}`}>{formatDollars(perNight(row))}</Cell>
        <Cell note={before && `vs ${before.bookings.toLocaleString()}`}>{row.bookings.toLocaleString()}</Cell>
        <Cell note={`${row.bookedNights.toLocaleString()} of ${row.availableNights.toLocaleString()} nights`}>
          <span className="flex items-center justify-end gap-2">
            <span className="h-1.5 w-16 rounded-full bg-muted" aria-hidden>
              <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.min(occupancy(row), 100)}%` }} />
            </span>
            <span className="w-12">{formatPercentage(occupancy(row), 1)}</span>
          </span>
        </Cell>
      </>
    )
  }

  return (
    <section aria-label="All properties" className={tableStyles.card}>
      <div ref={heldRef} className="scroll-cue overflow-x-auto">
        <table className={tableStyles.table}>
          <thead>
            <tr className={tableStyles.headRow}>
              {heading('name', 'Property')}
              {heading('revenue', 'Revenue')}
              {hasChange && heading('change', 'Change')}
              {hasProfit && heading('margin', 'Margin')}
              {heading('perNight', 'Per available night')}
              {heading('bookings', 'Bookings')}
              {heading('occupancy', 'Occupancy')}
            </tr>
          </thead>
          <tbody>
            {sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((row) => (
              <tr
                key={row.id}
                className={cn(tableStyles.row, tableStyles.rowInteractive)}
                tabIndex={0}
                onClick={() => onOpen(row.id, row.name)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onOpen(row.id, row.name)
                }}
              >
                <td className={cn(tableStyles.td, 'whitespace-nowrap font-medium')}>{row.name}</td>
                {figures(row)}
              </tr>
            ))}
          </tbody>
          {rows.length > 1 && (
            <tfoot>
              <tr className="border-t border-border bg-muted/30">
                <th scope="row" className={cn(tableStyles.td, 'whitespace-nowrap text-left font-medium')}>
                  {total.name}
                </th>
                {figures(total)}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {totalPages > 1 && (
        <div className={CARD_FOOTER}>
          <Pagination currentPage={page} totalPages={totalPages} totalItems={sorted.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
        </div>
      )}
    </section>
  )
}
