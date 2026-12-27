import { useState } from 'react'
import { formatDateDisplay } from '@baileys/utils'
import { Dot } from '@/components/Dot'
import { StateWrapper } from '@/components/StateWrapper'
import { type Column, DataTable } from '@/components/tables/DataTable'
import { SearchInput } from '@/components/tables/SearchInput'
import { useDashboard } from '@/contexts/dashboard'
import { useModal } from '@/contexts/modal'
import { useDashboardBatch } from '@/hooks/use-api'
import { usePropertyIds, useTagIds } from '@/hooks/use-dashboard-utils'
import { CARD, CARD_HEADER } from '@/lib/layout'
import { getPlatformColor } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { formatDollars, formatPercentage, formatStay } from '@/utils/formatters'

interface CanceledBooking {
  id: string
  guestName: string
  guestEmail?: string
  ownerrezGuestId?: string
  propertyName: string
  arrival: string
  departure: string
  totalAmount: number
  platform: string
  canceledUtc: string | null
  bookedUtc: string | null
}

interface CanceledData {
  bookings: CanceledBooking[]
  totalCount: number
  // left out of answers cached before the server sent it
  bookingCount?: number
}

const PAGE_SIZE = 10
const SEARCH_KEYS: (keyof CanceledBooking)[] = ['guestName', 'guestEmail', 'propertyName']

const formatDay = (timestamp: string | null) => (timestamp ? formatDateDisplay(timestamp.slice(0, 10)) : '–')

const COLUMNS: Column<CanceledBooking>[] = [
  {
    key: 'guestName',
    header: 'Guest',
    sortable: true,
    width: 200,
    render: ({ guestName, guestEmail }) => (
      <>
        <span className="block truncate font-medium">{guestName}</span>
        {guestEmail && <span className="block truncate text-xs text-muted-foreground">{guestEmail}</span>}
      </>
    ),
  },
  { key: 'propertyName', header: 'Property', sortable: true, width: 160 },
  {
    key: 'arrival',
    header: 'Dates',
    sortable: true,
    width: 200,
    render: ({ arrival, departure }) => <span className="whitespace-nowrap text-muted-foreground">{formatStay(arrival, departure)}</span>,
  },
  {
    key: 'platform',
    header: 'Platform',
    sortable: true,
    width: 120,
    render: ({ platform }) => (
      <span className="inline-flex items-center gap-1.5">
        <Dot color={getPlatformColor(platform)} />
        {platform}
      </span>
    ),
  },
  {
    key: 'totalAmount',
    header: 'Amount',
    sortable: true,
    align: 'right',
    width: 100,
    render: ({ totalAmount }) => <span className="font-medium">{totalAmount > 0 ? formatDollars(totalAmount) : '–'}</span>,
  },
  {
    key: 'bookedUtc',
    header: 'Booked',
    sortable: true,
    width: 120,
    render: ({ bookedUtc }) => <span className="whitespace-nowrap text-muted-foreground">{formatDay(bookedUtc)}</span>,
  },
  {
    key: 'canceledUtc',
    header: 'Canceled',
    sortable: true,
    width: 120,
    render: ({ canceledUtc }) => <span className="whitespace-nowrap text-muted-foreground">{formatDay(canceledUtc)}</span>,
  },
]

// "26 of 164 bookings were canceled, a rate of 15.9%."
const describeRate = ({ bookings, totalCount, bookingCount }: CanceledData) => {
  if (!bookingCount) return null
  const rate = formatPercentage((totalCount / bookingCount) * 100, 1)
  const sentence = `${totalCount.toLocaleString()} of ${bookingCount.toLocaleString()} ${bookingCount === 1 ? 'booking' : 'bookings'} ${totalCount === 1 ? 'was' : 'were'} canceled, a rate of ${rate}.`
  return totalCount > bookings.length ? `${sentence} The ${bookings.length} most recent are listed.` : sentence
}

export const CanceledTab = () => {
  const { filters } = useDashboard()
  const { openModal } = useModal()
  const [search, setSearch] = useState('')
  const tagIds = useTagIds()
  const propertyIds = usePropertyIds()

  const { data, error, isLoading } = useDashboardBatch(
    'guests-cancelled',
    filters.dateRange.from,
    filters.dateRange.to,
    tagIds,
    undefined,
    undefined,
    propertyIds,
  )

  if (isLoading || error || !data) {
    return (
      <StateWrapper loading={isLoading} error={error} onRetry={() => window.location.reload()} minHeight={300} className="py-12">
        <div />
      </StateWrapper>
    )
  }

  const canceled = data as CanceledData
  const rate = describeRate(canceled)

  return (
    <div className={CARD}>
      <div className={cn('flex flex-wrap items-center justify-between gap-3 border-b border-border', CARD_HEADER)}>
        <div>
          <h2 className="text-lg font-semibold">Canceled bookings</h2>
          {rate && <p className="mt-0.5 text-sm text-muted-foreground">{rate}</p>}
        </div>
        {canceled.bookings.length > 0 && (
          <SearchInput value={search} onChange={setSearch} label="Search canceled bookings" className="w-full sm:w-52" />
        )}
      </div>
      <DataTable
        bare
        data={canceled.bookings}
        columns={COLUMNS}
        getRowId={({ id }) => id}
        pageSize={PAGE_SIZE}
        sortBy="canceledUtc"
        sortOrder="desc"
        onRowClick={({ ownerrezGuestId, guestName }) =>
          openModal({
            type: 'guest',
            guestId: ownerrezGuestId ? `or_${ownerrezGuestId}` : `name_${guestName.toLowerCase().trim()}`,
            guestName,
          })
        }
        search={search}
        searchKeys={SEARCH_KEYS}
        emptyMessage="No canceled bookings in these dates"
      />
    </div>
  )
}
