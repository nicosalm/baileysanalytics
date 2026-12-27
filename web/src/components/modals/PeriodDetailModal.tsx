import { useCallback, useMemo } from 'react'
import { formatCurrency, formatPercentage } from '@baileys/utils'
import { addDays, endOfMonth, format, parseISO, startOfMonth } from 'date-fns'
import { ResultShare } from '@/components/lead/ResultPanel'
import { StatStrip } from '@/components/lead/StatStrip'
import { RecordDialog } from '@/components/RecordDialog'
import { OwnerRezLink } from '@/components/OwnerRezLink'
import { StateWrapper } from '@/components/StateWrapper'
import { type Column, DataTable } from '@/components/tables/DataTable'
import { useDashboard } from '@/contexts/dashboard'
import { useModal } from '@/contexts/modal'
import { usePeriodDetail } from '@/hooks/use-api'
import { CARD_FLAT, CARD_HEADER, CARD_INSET } from '@/lib/layout'
import { METRIC_DEFINITIONS } from '@/lib/metric-definitions'
import { cn } from '@/lib/utils'
import type { DateGranularity } from '@/utils/chart-helpers'
import { formatStay } from '@/utils/formatters'

const PAGE_SIZE = 8

interface PeriodProperty {
  propertyId: string
  propertyName: string
  bookings: number
  occupancyRate: number
  revenue: number
}

interface PeriodBooking {
  id: string
  guestId?: string
  guestName: string
  propertyId: string
  propertyName: string
  arrival: string
  departure: string
  totalAmount: number
  ownerrezBookingId?: string
}

const BOOKING_COLUMNS: Column<PeriodBooking>[] = [
  {
    key: 'guestName',
    header: 'Guest',
    render: (booking) => (
      <>
        <span className="block font-medium">{booking.guestName}</span>
        <span className="block text-xs text-muted-foreground">{booking.propertyName}</span>
        <span className="block text-xs text-muted-foreground sm:hidden">{formatStay(booking.arrival, booking.departure)}</span>
      </>
    ),
  },
  {
    key: 'arrival',
    header: 'Dates',
    hideOnPhone: true,
    render: (booking) => <span className="whitespace-nowrap">{formatStay(booking.arrival, booking.departure)}</span>,
  },
  {
    key: 'totalAmount',
    header: 'Amount',
    align: 'right',
    render: (booking) => <span className="font-medium tabular-nums">{formatCurrency(booking.totalAmount)}</span>,
  },
  {
    key: 'ownerrezBookingId',
    header: 'OwnerRez',
    align: 'right',
    render: (booking) => booking.ownerrezBookingId && <OwnerRezLink record="bookings" id={booking.ownerrezBookingId} />,
  },
]

interface PeriodDetailModalProps {
  month: string
  year: string
  day?: string
  granularity: DateGranularity
}

export const PeriodDetailModal = ({ month, year, day, granularity }: PeriodDetailModalProps) => {
  const { closeModal, openModal } = useModal()
  const { filters } = useDashboard()

  // memoized date calculations — clamp to dashboard date range so modal matches chart
  const { displayName, dateRangeStart, dateRangeEnd } = useMemo(() => {
    const clampStart = (d: string) => (d < filters.dateRange.from ? filters.dateRange.from : d)
    const clampEnd = (d: string) => (d > filters.dateRange.to ? filters.dateRange.to : d)

    if (granularity === 'Daily' && day) {
      const dateStr = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
      const date = parseISO(dateStr)
      return {
        displayName: format(date, 'EEEE, MMMM d, yyyy'),
        dateRangeStart: dateStr,
        dateRangeEnd: dateStr,
      }
    } else if (granularity === 'Weekly' && day) {
      const dateStr = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
      const date = parseISO(dateStr)
      return {
        displayName: `Week of ${format(date, 'MMM d, yyyy')}`,
        dateRangeStart: clampStart(dateStr),
        dateRangeEnd: clampEnd(format(addDays(date, 6), 'yyyy-MM-dd')),
      }
    } else {
      const monthDate = new Date(parseInt(year, 10), parseInt(month, 10) - 1)
      const monthStart = format(startOfMonth(monthDate), 'yyyy-MM-dd')
      const monthEnd = format(endOfMonth(monthDate), 'yyyy-MM-dd')
      return {
        displayName: format(monthDate, 'MMMM yyyy'),
        dateRangeStart: clampStart(monthStart),
        dateRangeEnd: clampEnd(monthEnd),
      }
    }
  }, [granularity, day, year, month, filters.dateRange.from, filters.dateRange.to])

  // memoized property click handler
  const handlePropertyClick = useCallback(
    (propertyId: string, propertyName: string) => {
      openModal({ type: 'property', propertyId, propertyName, from: dateRangeStart, to: dateRangeEnd })
    },
    [openModal, dateRangeStart, dateRangeEnd],
  )

  // memoized guest click handler
  const handleGuestClick = useCallback(
    (guestId: string, guestName: string) => {
      openModal({ type: 'guest', guestId, guestName })
    },
    [openModal],
  )

  const { data, isLoading, error } = usePeriodDetail(
    dateRangeStart,
    dateRangeEnd,
    filters.selectedTags.map((t) => t.id),
    filters.selectedProperties,
  )

  // expenses are entered by month, so a day or a week shows net revenue, like the chart it was opened from
  const isPartOfMonth = granularity === 'Daily' || granularity === 'Weekly'
  const operatingExpenses = isPartOfMonth ? 0 : (data?.costs?.operatingExpenses ?? 0)
  const revenueKept = (data?.costs?.netRevenue ?? 0) + (isPartOfMonth ? (data?.costs?.operatingExpenses ?? 0) : 0)

  return (
    <RecordDialog
      onClose={closeModal}
      title={displayName}
      lead={
        data?.metrics && (
          <StatStrip
            isBare
            stats={[
              { label: 'Revenue', value: formatCurrency(data.metrics.revenue || 0), tooltip: METRIC_DEFINITIONS.revenue },
              { label: 'Bookings', value: (data.metrics.bookings || 0).toLocaleString(), tooltip: METRIC_DEFINITIONS.bookings },
              {
                label: 'Occupancy',
                value: formatPercentage((data.metrics.occupancyRate || 0) * 100, 1),
                tooltip: METRIC_DEFINITIONS.occupancy,
              },
              { label: 'Average nightly rate', value: formatCurrency(data.metrics.avgNightlyRate || 0), tooltip: METRIC_DEFINITIONS.adr },
            ]}
          />
        )
      }
    >
      <StateWrapper
        loading={isLoading}
        error={error}
        empty={!data && !isLoading && !error}
        errorMessage="These dates didn't load"
        emptyMessage="No data for these dates"
        minHeight={400}
      >
        <div className="space-y-4">
          {data?.costs && data.metrics.revenue > 0 && (
            <div className={cn(CARD_FLAT, CARD_INSET)}>
              <ResultShare
                result={{
                  revenue: data.metrics.revenue,
                  platformFees: data.costs.platformFees,
                  taxes: data.costs.taxes,
                  operatingExpenses,
                  netRevenue: revenueKept,
                  operatingProfit: revenueKept,
                }}
              />
            </div>
          )}

          <div className={CARD_FLAT}>
            <div className={cn('border-b', CARD_HEADER)}>
              <h3 className="font-semibold">Top properties</h3>
            </div>
            <div className="divide-y">
              {data?.topProperties?.slice(0, 5).map((property: PeriodProperty) => (
                <button
                  key={property.propertyId}
                  type="button"
                  onClick={() => handlePropertyClick(property.propertyId, property.propertyName)}
                  className={cn(
                    'flex w-full cursor-pointer items-center justify-between gap-4 text-left outline-none hover:bg-muted/40 focus-visible:bg-muted/40',
                    CARD_HEADER,
                  )}
                >
                  <div>
                    <div className="font-medium">{property.propertyName}</div>
                    <div className="text-sm text-muted-foreground">
                      {property.bookings} {property.bookings === 1 ? 'booking' : 'bookings'},{' '}
                      {formatPercentage(property.occupancyRate * 100, 1)} occupancy
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-foreground">{formatCurrency(property.revenue)}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className={cn(CARD_FLAT, 'overflow-hidden')}>
            <div className={cn('border-b border-border', CARD_HEADER)}>
              <h3 className="font-semibold">Bookings</h3>
            </div>
            <DataTable
              bare
              data={data?.bookings ?? []}
              columns={BOOKING_COLUMNS}
              getRowId={(booking) => booking.id}
              pageSize={PAGE_SIZE}
              emptyMessage="No bookings in these dates"
              onRowClick={(booking) => booking.guestId && handleGuestClick(booking.guestId, booking.guestName)}
            />
          </div>
        </div>
      </StateWrapper>
    </RecordDialog>
  )
}
