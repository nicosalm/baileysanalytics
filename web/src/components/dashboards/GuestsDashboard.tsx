import { Dot } from '@/components/Dot'
import { useState, useMemo, useCallback, useRef, lazy, Suspense } from 'react'
import { LeadChange, ShareBar } from '@/components/lead/LeadPanel'
import { compareStat } from '@/components/lead/compare'
import { StatItem } from '@/components/lead/StatStrip'
import { RankedBars } from '@/components/charts/RankedBars'
import { CARD, CARD_HEADER, CARD_INSET } from '@/lib/layout'
import { useDashboardBatch } from '@/hooks/use-api'
import { useTagIds, usePropertyIds, useErrorToast } from '@/hooks/use-dashboard-utils'
import { formatCurrency, formatDateDisplay, parseISO } from '@baileys/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { ChevronDown, Download } from 'lucide-react'
import { api } from '@/lib/api'
import { DataTable } from '@/components/tables/DataTable'
import { ChartWrapper } from '@/components/ChartWrapper'
import { LoadingState } from '@/components/LoadingState'
import { StateWrapper } from '@/components/StateWrapper'
import { CollapsibleTags } from '@/components/CollapsibleTags'
import { useModal } from '@/contexts/modal'
import { useDashboard } from '@/contexts/dashboard'
import { useTheme } from '@/contexts/theme'
import { getPlatformColor, getTagColor } from '@/lib/theme'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import type { GuestListItem, GuestSourceData, GuestTagDistribution } from '@/types/api'
import { METRIC_DEFINITIONS } from '@/lib/metric-definitions'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { downloadCsv, toCsv } from '@/utils/csv'

const CancelledGuestsTab = lazy(() => import('./CancelledGuestsTab').then((m) => ({ default: m.CancelledGuestsTab })))
const InquiriesTab = lazy(() => import('./InquiriesTab').then((m) => ({ default: m.InquiriesTab })))

type GuestSubTab = 'active' | 'cancelled' | 'inquiries'

const GUEST_VIEWS = [
  { value: 'active', label: 'Guests' },
  { value: 'cancelled', label: 'Canceled' },
  { value: 'inquiries', label: 'Inquiries' },
] as const

interface TagChartItem {
  id: string
  name: string
  size: number
  value: number
  color: string
}

const formatNights = (nights: number) => `${nights.toFixed(1)} nights`

export const GuestsDashboard = () => {
  const { openModal } = useModal()
  const { filters, comparisonRange, comparisonMode, comparisonLabel, toggleTag } = useDashboard()
  const { resolvedTheme } = useTheme()
  const [subTab, setSubTab] = useState<GuestSubTab>('active')

  const tagIds = useTagIds()
  const propertyIds = usePropertyIds()

  const {
    data: rawData,
    error,
    isLoading,
  } = useDashboardBatch(
    'guests',
    filters.dateRange.from,
    filters.dateRange.to,
    tagIds,
    comparisonRange?.from,
    comparisonRange?.to,
    propertyIds,
  )

  const data = rawData?.current || rawData
  const previousData = rawData?.previous || null

  const [sortBy, setSortBy] = useState<string>('periodSpent')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const [viewMode, setViewMode] = useState<'all' | 'repeat' | 'new' | 'top'>('all')
  const [staysFilter, setStaysFilter] = useState<'any' | '1' | '2-3' | '4+'>('any')

  // use ref for date to avoid callback recreation
  const dateRangeFromRef = useRef(filters.dateRange.from)
  dateRangeFromRef.current = filters.dateRange.from

  useErrorToast(error, 'Failed to load guests data')

  const topPerformers = useMemo(() => {
    if (data?.metrics?.topSpenders && data.metrics.topSpenders.length > 0) {
      return {
        spenders: data.metrics.topSpenders.slice(0, 5),
        frequent: data.metrics.topSpenders
          .sort((a: GuestListItem, b: GuestListItem) => (b.periodBookings || b.bookingCount) - (a.periodBookings || a.bookingCount))
          .slice(0, 5),
      }
    }

    if (!data?.guests) return { spenders: [], frequent: [] }

    const sorted = [...data.guests]
    const spenders = sorted.sort((a, b) => (b.periodSpent || b.totalSpent) - (a.periodSpent || a.totalSpent)).slice(0, 5)
    const frequent = sorted.sort((a, b) => (b.periodBookings || b.bookingCount) - (a.periodBookings || a.bookingCount)).slice(0, 5)

    return { spenders, frequent }
  }, [data])

  const filteredGuests = useMemo(() => {
    if (!data) return []

    let filtered = [...data.guests]

    switch (viewMode) {
      case 'repeat':
        filtered = filtered.filter((g) => g.isRepeat)
        break
      case 'new':
        filtered = filtered.filter((g) => {
          const firstVisit = parseISO(g.firstVisit)
          const rangeStart = parseISO(filters.dateRange.from)
          return firstVisit >= rangeStart
        })
        break
      case 'top': {
        const threshold = filtered.map((g) => g.periodSpent || g.totalSpent).sort((a, b) => b - a)[Math.floor(filtered.length * 0.2)]
        filtered = filtered.filter((g) => (g.periodSpent || g.totalSpent) >= threshold)
        break
      }
    }

    if (staysFilter !== 'any') {
      switch (staysFilter) {
        case '1':
          filtered = filtered.filter((g) => g.bookingCount === 1)
          break
        case '2-3':
          filtered = filtered.filter((g) => g.bookingCount >= 2 && g.bookingCount <= 3)
          break
        case '4+':
          filtered = filtered.filter((g) => g.bookingCount >= 4)
          break
      }
    }

    return filtered
  }, [data, viewMode, staysFilter, filters.dateRange.from])

  const sortedGuests = useMemo(() => {
    return [...filteredGuests].sort((a, b) => {
      const aVal = a[sortBy as keyof typeof a]
      const bVal = b[sortBy as keyof typeof b]

      if (aVal === undefined && bVal === undefined) return 0
      if (aVal === undefined) return 1
      if (bVal === undefined) return -1

      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : aVal < bVal ? -1 : 0
      }
      return aVal < bVal ? 1 : aVal > bVal ? -1 : 0
    })
  }, [filteredGuests, sortBy, sortOrder])

  const handleGuestClick = useCallback(
    (guest: GuestListItem) => {
      const isTopSpender = topPerformers.spenders.some((g: GuestListItem) => g.id === guest.id)
      const isFrequent = topPerformers.frequent.some((g: GuestListItem) => g.id === guest.id)
      const isNew = parseISO(guest.firstVisit) >= parseISO(dateRangeFromRef.current)

      openModal({
        type: 'guest',
        guestId: guest.id,
        guestName: guest.name,
        performanceData: {
          isTopSpender,
          isFrequent,
          isNew,
        },
      })
    },
    [openModal, topPerformers],
  )

  // memoized view mode handlers
  const handleViewAll = useCallback(() => setViewMode('all'), [])
  const handleViewRepeat = useCallback(() => setViewMode('repeat'), [])
  const handleViewNew = useCallback(() => setViewMode('new'), [])
  const handleViewTop = useCallback(() => setViewMode('top'), [])

  const handleStaysFilter = useCallback((value: string) => {
    setStaysFilter(value as 'any' | '1' | '2-3' | '4+')
  }, [])

  const viewModes = useMemo(
    () => [
      { key: 'all' as const, label: 'All', handler: handleViewAll },
      { key: 'repeat' as const, label: 'Repeat', handler: handleViewRepeat },
      { key: 'new' as const, label: 'New', handler: handleViewNew },
      { key: 'top' as const, label: 'Top 20%', handler: handleViewTop },
    ],
    [handleViewAll, handleViewRepeat, handleViewNew, handleViewTop],
  )

  const handleSort = useCallback(
    (column: string) => {
      if (column === sortBy) {
        setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
      } else {
        setSortBy(column)
        setSortOrder('desc')
      }
    },
    [sortBy],
  )

  // exports what the list shows: current period, segment and stays filter
  const handleExport = useCallback(() => {
    const csv = toCsv(
      [
        'Name',
        'Email',
        'Phone',
        'Bookings in period',
        'Lifetime bookings',
        'Revenue in period',
        'Lifetime revenue',
        'First visit',
        'Last visit',
        'Properties',
        'Tags',
      ],
      sortedGuests.map((g: GuestListItem) => [
        g.name,
        g.email,
        g.phone,
        g.periodBookings ?? 0,
        g.bookingCount,
        g.periodSpent ?? 0,
        g.totalSpent,
        g.firstVisit,
        g.lastVisit,
        g.properties.join('; '),
        g.tags.map((t) => t.name).join('; '),
      ]),
    )
    downloadCsv(`guests-${filters.dateRange.from}-to-${filters.dateRange.to}.csv`, csv)
  }, [sortedGuests, filters.dateRange.from, filters.dateRange.to])

  const columns = useMemo(
    () => [
      {
        key: 'name',
        header: 'Guest',
        sortable: true,
        width: 200,
        render: (guest: GuestListItem) => {
          return (
            <div>
              <div className="font-medium truncate">{guest.name}</div>
              {guest.email ? (
                <div className="text-xs text-muted-foreground truncate">{guest.email}</div>
              ) : guest.phone ? (
                <div className="text-xs text-muted-foreground truncate">{guest.phone}</div>
              ) : null}
            </div>
          )
        },
      },
      {
        key: 'periodBookings',
        header: 'Bookings',
        sortable: true,
        width: 120,
        render: (guest: GuestListItem) => (
          <div>
            <span className="font-medium">{guest.periodBookings || 0}</span>
            <span className="text-xs text-muted-foreground ml-1">of {guest.bookingCount} total</span>
          </div>
        ),
      },
      {
        key: 'periodSpent',
        header: 'Revenue',
        sortable: true,
        width: 150,
        render: (guest: GuestListItem) => {
          return (
            <div className="min-w-0">
              <span className="font-medium text-foreground text-sm whitespace-nowrap">{formatCurrency(guest.periodSpent || 0)}</span>
              <div className="text-xs text-muted-foreground">{formatCurrency(guest.totalSpent)} lifetime</div>
            </div>
          )
        },
      },
      {
        key: 'avgNightlyRate',
        header: 'Average rate',
        sortable: true,
        width: 110,
        render: (guest: GuestListItem) => <span className="text-sm">{formatCurrency(guest.avgNightlyRate)}</span>,
      },
      {
        key: 'firstVisit',
        header: 'First visit',
        sortable: true,
        width: 110,
        render: (guest: GuestListItem) => <span className="text-sm text-muted-foreground">{formatDateDisplay(guest.firstVisit)}</span>,
      },
      {
        key: 'lastVisit',
        header: 'Last visit',
        sortable: true,
        width: 110,
        render: (guest: GuestListItem) => <span className="text-sm text-muted-foreground">{formatDateDisplay(guest.lastVisit)}</span>,
      },
      {
        key: 'tags',
        header: 'Tags',
        width: 200,
        render: (guest: GuestListItem) => <CollapsibleTags tags={guest.tags} maxVisible={1} size="sm" />,
      },
    ],
    [],
  )

  const sourceChartData = useMemo(() => {
    const sources = data?.metrics?.guestsBySource || []
    return sources.map((source: GuestSourceData, index: number) => ({
      ...source,
      color: getPlatformColor(source.source, index),
    }))
  }, [data?.metrics?.guestsBySource, resolvedTheme])

  const tagDistribution = useMemo(() => {
    if (data?.metrics?.tagDistribution && data.metrics.tagDistribution.length > 0) {
      return data.metrics.tagDistribution
    }

    if (!data?.guests || data.guests.length === 0) {
      return []
    }

    const tagCounts = new Map<string, { id: string; name: string; color?: string; count: number }>()

    data.guests.forEach((guest: GuestListItem) => {
      guest.tags?.forEach((tag) => {
        const existing = tagCounts.get(tag.id) || {
          id: tag.id,
          name: tag.name,
          color: tag.color,
          count: 0,
        }
        existing.count++
        tagCounts.set(tag.id, existing)
      })
    })

    return Array.from(tagCounts.values()).sort((a, b) => b.count - a.count)
  }, [data?.metrics?.tagDistribution, data?.guests])

  const tagChartData = useMemo(
    () =>
      tagDistribution?.slice(0, 15).map((tag: GuestTagDistribution) => ({
        id: tag.id,
        name: tag.name || 'Unknown',
        size: tag.count || 0,
        value: tag.count || 0,
        color: getTagColor(tag),
      })) || [],
    [tagDistribution, resolvedTheme],
  )

  // memoized pie chart totals
  const sourceChartTotal = useMemo(
    () => sourceChartData.reduce((sum: number, item: GuestSourceData) => sum + (item.count || 0), 0),
    [sourceChartData],
  )

  const headerCard = <SegmentedControl value={subTab} onChange={setSubTab} options={GUEST_VIEWS} label="Guest view" size="default" />

  if (subTab === 'cancelled') {
    return (
      <div className="space-y-6">
        {headerCard}
        <Suspense fallback={<LoadingState />}>
          <CancelledGuestsTab />
        </Suspense>
      </div>
    )
  }

  if (subTab === 'inquiries') {
    return (
      <div className="space-y-6">
        {headerCard}
        <Suspense fallback={<LoadingState />}>
          <InquiriesTab />
        </Suspense>
      </div>
    )
  }

  if (isLoading || error || !data) {
    return (
      <div className="space-y-6">
        {headerCard}
        <StateWrapper
          loading={isLoading}
          error={error}
          empty={!data && !isLoading && !error}
          emptyMessage="No guest data"
          emptySubMessage="Guests will appear after your bookings sync from OwnerRez"
          onRetry={() => window.location.reload()}
          minHeight={400}
          className="py-12"
        >
          <div />
        </StateWrapper>
      </div>
    )
  }

  const { metrics } = data
  const previousMetrics = comparisonMode !== 'none' ? previousData?.metrics : null
  const newGuests = metrics.totalGuests - metrics.repeatGuests

  return (
    <div className="space-y-6">
      {headerCard}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className={cn(CARD, CARD_INSET, 'flex flex-col')}>
          <h2 className="text-lg font-semibold">Guests</h2>
          <p className="mt-4 text-4xl font-semibold tracking-tight tabular-nums">{metrics.totalGuests.toLocaleString()}</p>
          <p className="mb-6 mt-1 min-h-5 text-sm text-muted-foreground">
            {previousMetrics?.totalGuests > 0 && (
              <LeadChange
                value={metrics.totalGuests}
                previous={{ value: previousMetrics.totalGuests, label: comparisonLabel }}
                format={(count) => count.toLocaleString()}
              />
            )}
          </p>
          <ShareBar
            fill="bg-metric-profit"
            parts={[
              { label: 'Repeat guests', value: metrics.repeatGuests, display: metrics.repeatGuests.toLocaleString() },
              { label: 'New guests', value: newGuests, display: newGuests.toLocaleString() },
            ]}
          />
          <div className="mt-auto pt-6">
            <dl className="grid grid-cols-2 gap-4 border-t border-border pt-5">
              <div>
                <StatItem
                  label="Average stay"
                  tooltip={METRIC_DEFINITIONS.avgStay}
                  value={formatNights(metrics.avgStayLength)}
                  {...compareStat({
                    value: metrics.avgStayLength,
                    previous: previousMetrics?.avgStayLength,
                    label: comparisonLabel,
                    format: formatNights,
                  })}
                />
              </div>
              <div>
                <StatItem
                  label="Revenue per guest"
                  tooltip={METRIC_DEFINITIONS.revenuePerGuest}
                  value={formatCurrency(metrics.avgSpend)}
                  {...compareStat({
                    value: metrics.avgSpend,
                    previous: previousMetrics?.avgSpend,
                    label: comparisonLabel,
                    format: formatCurrency,
                  })}
                />
              </div>
            </dl>
          </div>
        </section>

        <ChartWrapper title="Guests by platform" height="auto" noData={sourceChartData.length === 0} responsive={false}>
          <RankedBars
            format={(count) => `${count.toLocaleString()} ${count === 1 ? 'guest' : 'guests'}`}
            rows={sourceChartData.map(({ source, count, color, revenue }: GuestSourceData & { color: string }) => ({
              name: source,
              value: count,
              color,
              detail: revenue ? `${formatCurrency(revenue)} in revenue` : undefined,
            }))}
          />
        </ChartWrapper>

        <ChartWrapper
          title="Guest tags"
          height={320}
          noData={!tagChartData || tagChartData.length === 0}
          noDataMessage="No tags"
          responsive={false}
        >
          <div className="-mx-2 max-h-[280px] space-y-1 overflow-y-auto">
            {tagChartData.map((tag: TagChartItem) => {
              const share = sourceChartTotal > 0 ? Math.min(100, (tag.value / sourceChartTotal) * 100) : 0
              const isActive = filters.selectedTags.some((t) => t.id === tag.id)

              return (
                <button
                  type="button"
                  key={tag.name}
                  className={`flex items-center gap-3 w-full text-left rounded-lg px-2 py-1.5 transition-colors cursor-pointer ${
                    isActive ? 'bg-primary/10 ring-1 ring-primary/20' : 'hover:bg-muted/50'
                  }`}
                  onClick={() => toggleTag({ id: tag.id, name: tag.name, type: 'custom', color: tag.color })}
                  title={isActive ? `Remove "${tag.name}" filter` : `Filter by "${tag.name}"`}
                >
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-3 mb-1.5">
                      <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-foreground">
                        <Dot color={getTagColor(tag)} />
                        <span className="truncate">{tag.name}</span>
                      </span>
                      <span className="shrink-0 text-sm tabular-nums">
                        {tag.value} guests<span className="ml-2 text-xs text-muted-foreground">{share.toFixed(0)}%</span>
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-1.5">
                      <div className="h-1.5 rounded-full bg-primary transition-all" style={{ width: `${share}%` }} />
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </ChartWrapper>
      </div>

      <RecurringDateSearch />

      <div className={CARD}>
        <div className={cn('flex flex-wrap items-center justify-between gap-3 border-b border-border', CARD_HEADER)}>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold">Guest list</h2>
            <span className="text-sm text-muted-foreground tabular-nums">{sortedGuests.length}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl
              label="Guest type"
              value={viewMode}
              onChange={(key) => viewModes.find((m) => m.key === key)?.handler()}
              options={viewModes.map((m) => ({ value: m.key, label: m.label }))}
            />
            <Select value={staysFilter} onValueChange={handleStaysFilter}>
              <SelectTrigger className="w-[120px] h-8 text-xs" aria-label="Lifetime stays">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any">Any stays</SelectItem>
                <SelectItem value="1">1 stay</SelectItem>
                <SelectItem value="2-3">2-3 stays</SelectItem>
                <SelectItem value="4+">4+ stays</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleExport}
              disabled={sortedGuests.length === 0}
              className="text-muted-foreground hover:text-foreground"
            >
              <Download className="size-4" />
              Export
            </Button>
          </div>
        </div>

        <DataTable
          data={sortedGuests}
          columns={columns}
          loading={isLoading}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={handleSort}
          onRowClick={handleGuestClick}
          getRowId={(guest) => guest.id}
          pageSize={10}
          enableSearch={true}
          searchKeys={['name', 'email']}
          showRowNumbers={true}
          bare
          emptyMessage="No guests match these filters"
        />
      </div>
    </div>
  )
}

interface RecurringBooking {
  id: string
  guestName: string
  propertyName: string
  arrival: string
  departure: string
  amount: number
}

interface RecurringYearData {
  year: number
  guestCount: number
  bookings: RecurringBooking[]
  totalRevenue: number
}

const RecurringDateSearch = () => {
  const { openModal } = useModal()
  const [isOpen, setIsOpen] = useState(false)
  const [startMonth, setStartMonth] = useState('7')
  const [startDay, setStartDay] = useState('1')
  const [endMonth, setEndMonth] = useState('7')
  const [endDay, setEndDay] = useState('7')
  const [yearsBack, setYearsBack] = useState('4')
  const [results, setResults] = useState<RecurringYearData[] | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSearch = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        startMonth,
        startDay,
        endMonth,
        endDay,
        yearsBack,
      })
      const result = (await api.request(`/guests/recurring-search?${params}`)) as {
        success: boolean
        data: { results: RecurringYearData[] }
      }
      if (result.success) {
        setResults(result.data.results)
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }, [startMonth, startDay, endMonth, endDay, yearsBack])

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

  const dateField = (id: string, month: string, setMonth: (v: string) => void, day: string, setDay: (v: string) => void) => (
    <div className="flex gap-1.5">
      <Select value={month} onValueChange={setMonth}>
        <SelectTrigger id={id} className="h-8 w-20 text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {months.map((m, i) => (
            <SelectItem key={m} value={String(i + 1)}>
              {m}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        type="number"
        min="1"
        max="31"
        value={day}
        onChange={(e) => setDay(e.target.value)}
        aria-label="Day"
        className="h-8 w-16 text-sm tabular-nums"
      />
    </div>
  )

  return (
    <section className={CARD}>
      <button
        type="button"
        onClick={() => {
          setIsOpen((v) => !v)
          if (isOpen) setResults(null)
        }}
        aria-expanded={isOpen}
        className={cn('flex w-full cursor-pointer flex-wrap items-center gap-x-6 gap-y-2 text-left', CARD_HEADER)}
      >
        <span className="flex items-center gap-2 mr-auto">
          <span className="font-semibold">Find guests who come back on the same dates</span>
        </span>
        <ChevronDown className={cn('size-4 text-muted-foreground transition-transform', !isOpen && '-rotate-90')} aria-hidden />
      </button>

      {isOpen && (
        <div className={cn('space-y-4 border-t border-border', CARD_INSET)}>
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <Label htmlFor="repeat-from" className="mb-1.5 text-xs text-muted-foreground">
                From
              </Label>
              {dateField('repeat-from', startMonth, setStartMonth, startDay, setStartDay)}
            </div>
            <div>
              <Label htmlFor="repeat-to" className="mb-1.5 text-xs text-muted-foreground">
                To
              </Label>
              {dateField('repeat-to', endMonth, setEndMonth, endDay, setEndDay)}
            </div>
            <div>
              <Label htmlFor="repeat-years" className="mb-1.5 text-xs text-muted-foreground">
                Years to search
              </Label>
              <Select value={yearsBack} onValueChange={setYearsBack}>
                <SelectTrigger id="repeat-years" className="h-8 w-20 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleSearch} loading={loading} loadingText="Searching" size="sm">
              Search
            </Button>
          </div>

          {results && (
            <div className="space-y-3">
              {results.map((yearData: RecurringYearData) => (
                <div key={yearData.year} className="rounded-lg border border-border">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border px-4 py-2.5">
                    <h3 className="font-semibold text-foreground tabular-nums">{yearData.year}</h3>
                    <span className="flex items-center gap-3 text-xs text-muted-foreground tabular-nums">
                      <span>{yearData.guestCount} guests</span>
                      <span>{yearData.bookings.length} bookings</span>
                      <span className="text-sm font-medium text-foreground">{formatCurrency(yearData.totalRevenue)}</span>
                    </span>
                  </div>
                  {yearData.bookings.length > 0 ? (
                    <div className="divide-y divide-border/60">
                      {yearData.bookings.map((b: RecurringBooking) => (
                        <button
                          type="button"
                          key={b.id}
                          onClick={() => openModal({ type: 'booking', bookingId: b.id, guestName: b.guestName })}
                          className="flex w-full flex-col gap-0.5 px-4 py-2 text-left text-sm cursor-pointer transition-colors hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                        >
                          <span className="min-w-0 truncate">
                            <span className="font-medium text-foreground">{b.guestName}</span>
                            <span className="text-muted-foreground"> at {b.propertyName}</span>
                          </span>
                          <span className="flex shrink-0 items-center gap-3">
                            <span className="text-xs text-muted-foreground">
                              {formatDateDisplay(b.arrival)} – {formatDateDisplay(b.departure)}
                            </span>
                            <span className="font-medium tabular-nums text-foreground">{formatCurrency(b.amount)}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="px-4 py-3 text-sm text-muted-foreground">No bookings on these dates</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
