import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDateDisplay } from '@baileys/utils'
import { Dot } from '@/components/Dot'
import { OwnerRezLink } from '@/components/OwnerRezLink'
import { StateWrapper } from '@/components/StateWrapper'
import { type Column, DataTable } from '@/components/tables/DataTable'
import { SearchInput } from '@/components/tables/SearchInput'
import { useDashboard } from '@/contexts/dashboard'
import { useDashboardBatch } from '@/hooks/use-api'
import { usePropertyIds } from '@/hooks/use-dashboard-utils'
import { CARD, CARD_HEADER } from '@/lib/layout'
import { getPlatformColor } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { formatStay } from '@/utils/formatters'

interface InquiryItem {
  id: string
  ownerrezInquiryId: number
  guestName: string | null
  guestEmail: string | null
  propertyName: string | null
  arrival: string | null
  departure: string | null
  source: string | null
  listingSite: string | null
  comments: string | null
  guests: number | null
  createdAt: string | null
}

const PAGE_SIZE = 10
const SEARCH_KEYS: (keyof InquiryItem)[] = ['guestName', 'propertyName', 'listingSite', 'comments']

const SOURCE_LABELS: Record<string, string> = {
  channel: 'Channel',
  widget: 'Direct',
  in_person: 'Direct',
}

const platformOf = ({ listingSite, source }: InquiryItem) =>
  listingSite || (source && (SOURCE_LABELS[source] ?? source.charAt(0).toUpperCase() + source.slice(1))) || 'Unknown'

const COLUMNS: Column<InquiryItem>[] = [
  {
    key: 'guestName',
    header: 'Guest',
    sortable: true,
    width: 200,
    render: ({ guestName, guestEmail, guests }) => {
      const detail = guestEmail || (guests && `${guests} ${guests === 1 ? 'guest' : 'guests'}`)
      return (
        <>
          <span className="block truncate font-medium">{guestName || 'Unknown'}</span>
          {detail && <span className="block truncate text-xs text-muted-foreground">{detail}</span>}
        </>
      )
    },
  },
  { key: 'propertyName', header: 'Property', sortable: true, width: 160, render: ({ propertyName }) => propertyName || '–' },
  {
    key: 'arrival',
    header: 'Dates',
    sortable: true,
    width: 200,
    render: ({ arrival, departure }) => (
      <span className="whitespace-nowrap text-muted-foreground">{arrival && departure ? formatStay(arrival, departure) : '–'}</span>
    ),
  },
  {
    key: 'source',
    header: 'Platform',
    sortable: true,
    width: 120,
    render: (inquiry) => (
      <span className="inline-flex items-center gap-1.5">
        <Dot color={getPlatformColor(platformOf(inquiry))} />
        {platformOf(inquiry)}
      </span>
    ),
  },
  {
    key: 'comments',
    header: 'Message',
    width: 320,
    render: ({ comments }) => comments && <p className="min-w-60 whitespace-pre-line text-muted-foreground">{comments}</p>,
  },
  {
    key: 'createdAt',
    header: 'Received',
    sortable: true,
    width: 120,
    render: ({ createdAt }) => (
      <span className="whitespace-nowrap text-muted-foreground">{createdAt ? formatDateDisplay(createdAt.slice(0, 10)) : '–'}</span>
    ),
  },
  {
    key: 'ownerrezInquiryId',
    header: 'OwnerRez',
    align: 'right',
    width: 40,
    render: ({ ownerrezInquiryId }) => ownerrezInquiryId && <OwnerRezLink record="inquiries" id={ownerrezInquiryId} />,
  },
]

export const InquiriesTab = () => {
  const { filters } = useDashboard()
  const [search, setSearch] = useState('')
  const propertyIds = usePropertyIds()

  const { data, error, isLoading } = useDashboardBatch(
    'guests-inquiries',
    filters.dateRange.from,
    filters.dateRange.to,
    undefined,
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

  const inquiries: InquiryItem[] = data.inquiries ?? []

  return (
    <div className={CARD}>
      <div className={cn('flex flex-wrap items-center justify-between gap-3 border-b border-border', CARD_HEADER)}>
        <h2 className="text-lg font-semibold">Inquiries</h2>
        {inquiries.length > 0 && <SearchInput value={search} onChange={setSearch} label="Search inquiries" className="w-full sm:w-52" />}
      </div>
      {inquiries.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-1.5 px-6 py-16 text-center">
          <p className="text-sm font-medium text-muted-foreground">No inquiries in these dates</p>
          <p className="text-xs text-muted-foreground">
            If older inquiries are missing, run a full sync in{' '}
            <Link to="/settings?tab=integrations" className="text-primary underline-offset-2 hover:underline">
              Settings
            </Link>
            .
          </p>
        </div>
      ) : (
        <DataTable
          bare
          data={inquiries}
          columns={COLUMNS}
          getRowId={({ id }) => id}
          pageSize={PAGE_SIZE}
          sortBy="createdAt"
          sortOrder="desc"
          search={search}
          searchKeys={SEARCH_KEYS}
        />
      )}
    </div>
  )
}
