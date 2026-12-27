import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { formatDateDisplay } from '@baileys/utils'
import { CollapsibleTags } from '@/components/CollapsibleTags'
import { type Column, DataTable } from '@/components/tables/DataTable'
import { SearchInput } from '@/components/tables/SearchInput'
import type { SortOrder } from '@/components/tables/SortButton'
import { Button } from '@/components/ui/button'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useDashboard } from '@/contexts/dashboard'
import { useModal } from '@/contexts/modal'
import { CARD, CARD_HEADER } from '@/lib/layout'
import { cn } from '@/lib/utils'
import type { GuestListItem } from '@/types/api'
import { downloadCsv, toCsv } from '@/utils/csv'
import { formatDollars } from '@/utils/formatters'
import { filterGuests, type GuestKind, type StayCount } from './filter-guests'

const PAGE_SIZE = 10

const KINDS: { value: GuestKind; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'repeat', label: 'Repeat' },
  { value: 'new', label: 'New' },
  { value: 'top', label: 'Top 20%' },
]

const STAYS: { value: StayCount; label: string }[] = [
  { value: 'any', label: 'Any stays' },
  { value: '1', label: '1 stay' },
  { value: '2-3', label: '2-3 stays' },
  { value: '4+', label: '4+ stays' },
]

const Note = ({ children }: { children: React.ReactNode }) => <span className="block text-xs text-muted-foreground">{children}</span>

const COLUMNS: Column<GuestListItem>[] = [
  {
    key: 'name',
    header: 'Guest',
    sortable: true,
    width: 200,
    render: ({ name, email, phone }) => (
      <>
        <span className="block truncate font-medium">{name}</span>
        {(email || phone) && <span className="block truncate text-xs text-muted-foreground">{email || phone}</span>}
      </>
    ),
  },
  {
    key: 'periodBookings',
    header: 'Bookings',
    sortable: true,
    align: 'right',
    width: 100,
    // the overall figure only shows for a guest with other stays
    render: ({ periodBookings = 0, bookingCount }) => (
      <>
        <span className="font-medium">{periodBookings}</span>
        {bookingCount > periodBookings && <Note>{bookingCount} in all</Note>}
      </>
    ),
  },
  {
    key: 'periodSpent',
    header: 'Revenue',
    sortable: true,
    align: 'right',
    width: 130,
    render: ({ periodSpent = 0, totalSpent }) => (
      <>
        <span className="whitespace-nowrap font-medium">{formatDollars(periodSpent)}</span>
        {Math.round(totalSpent) > Math.round(periodSpent) && <Note>{formatDollars(totalSpent)} in all</Note>}
      </>
    ),
  },
  {
    key: 'avgNightlyRate',
    header: 'Average rate',
    sortable: true,
    align: 'right',
    width: 110,
    render: ({ avgNightlyRate }) => formatDollars(avgNightlyRate),
  },
  {
    key: 'firstVisit',
    header: 'First visit',
    sortable: true,
    width: 120,
    render: ({ firstVisit }) => <span className="whitespace-nowrap text-muted-foreground">{formatDateDisplay(firstVisit)}</span>,
  },
  {
    key: 'lastVisit',
    header: 'Last visit',
    sortable: true,
    width: 120,
    render: ({ lastVisit }) => <span className="whitespace-nowrap text-muted-foreground">{formatDateDisplay(lastVisit)}</span>,
  },
  {
    key: 'tags',
    header: 'Tags',
    width: 200,
    render: ({ tags }) => <CollapsibleTags tags={tags} maxVisible={1} size="sm" />,
  },
]

const CSV_COLUMNS: [header: string, value: (guest: GuestListItem) => string | number | undefined][] = [
  ['Name', (g) => g.name],
  ['Email', (g) => g.email],
  ['Phone', (g) => g.phone],
  ['Bookings in period', (g) => g.periodBookings ?? 0],
  ['Lifetime bookings', (g) => g.bookingCount],
  ['Revenue in period', (g) => g.periodSpent ?? 0],
  ['Lifetime revenue', (g) => g.totalSpent],
  ['First visit', (g) => g.firstVisit],
  ['Last visit', (g) => g.lastVisit],
  ['Properties', (g) => g.properties.join('; ')],
  ['Tags', (g) => g.tags.map(({ name }) => name).join('; ')],
]

const sortGuests = (guests: GuestListItem[], by: keyof GuestListItem, order: SortOrder) => {
  const direction = order === 'asc' ? 1 : -1
  return [...guests].sort((a, b) => {
    const [x, y] = [a[by] ?? '', b[by] ?? '']
    return x === y ? 0 : (x > y ? 1 : -1) * direction
  })
}

export const GuestList = ({ guests }: { guests: GuestListItem[] }) => {
  const {
    filters: { dateRange },
  } = useDashboard()
  const { openModal } = useModal()
  const [kind, setKind] = useState<GuestKind>('all')
  const [stays, setStays] = useState<StayCount>('any')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<{ by: keyof GuestListItem; order: SortOrder }>({ by: 'periodSpent', order: 'desc' })

  const shown = useMemo(
    () => sortGuests(filterGuests(guests, { kind, stays, search, from: dateRange.from }), sort.by, sort.order),
    [guests, kind, stays, search, dateRange.from, sort],
  )

  // exports what the list shows, in the same order
  const downloadList = () =>
    downloadCsv(
      `guests-${dateRange.from}-to-${dateRange.to}.csv`,
      toCsv(
        CSV_COLUMNS.map(([header]) => header),
        shown.map((guest) => CSV_COLUMNS.map(([, value]) => value(guest))),
      ),
    )

  return (
    <div className={CARD}>
      <div className={cn('flex flex-wrap items-center justify-between gap-3 border-b border-border', CARD_HEADER)}>
        <h2 className="text-lg font-semibold">
          Guest list <span className="ml-1 text-sm font-normal text-muted-foreground tabular-nums">{shown.length.toLocaleString()}</span>
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <SearchInput value={search} onChange={setSearch} label="Search guests" className="w-full sm:w-52" />
          <SegmentedControl label="Guest type" value={kind} onChange={setKind} options={KINDS} />
          <Select value={stays} onValueChange={(value) => setStays(value as StayCount)}>
            <SelectTrigger size="sm" className="w-[120px] text-xs" aria-label="Lifetime stays">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STAYS.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="ghost"
            size="sm"
            onClick={downloadList}
            disabled={shown.length === 0}
            className="text-muted-foreground hover:text-foreground"
          >
            <Download className="size-4" />
            Export
          </Button>
        </div>
      </div>

      <DataTable
        bare
        data={shown}
        columns={COLUMNS}
        sortBy={sort.by}
        sortOrder={sort.order}
        onSort={(column) =>
          setSort(({ by, order }) => ({ by: column as keyof GuestListItem, order: by === column && order === 'desc' ? 'asc' : 'desc' }))
        }
        onRowClick={({ id, name }) => openModal({ type: 'guest', guestId: id, guestName: name })}
        getRowId={({ id }) => id}
        pageSize={PAGE_SIZE}
        emptyMessage="No guests match these filters"
      />
    </div>
  )
}
