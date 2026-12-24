import { useMemo, useState } from 'react'
import { format, formatCurrency, formatPercentage, parseDate } from '@baileys/utils'
import type { TooltipContentProps } from 'recharts'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { FigureTooltip } from '@/components/charts/FigureTooltip'
import { RankedBars } from '@/components/charts/RankedBars'
import { ShareBar } from '@/components/lead/LeadPanel'
import { ResultShare } from '@/components/lead/ResultPanel'
import { StatStrip } from '@/components/lead/StatStrip'
import { RecordDialog } from '@/components/RecordDialog'
import { OwnerRezLink } from '@/components/OwnerRezLink'
import { StateWrapper } from '@/components/StateWrapper'
import { StatusBadge } from '@/components/StatusBadge'
import { type Column, DataTable } from '@/components/tables/DataTable'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useDashboard } from '@/contexts/dashboard'
import { useModal } from '@/contexts/modal'
import { usePropertyDetail } from '@/hooks/use-api'
import { CARD_FLAT, CARD_INSET } from '@/lib/layout'
import { METRIC_DEFINITIONS } from '@/lib/metric-definitions'
import { CHART_INFRA, getPlatformColor, METRIC_COLORS } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { chartFormatters } from '@/utils/chart-helpers'
import { formatStay } from '@/utils/formatters'

const PAGE_SIZE = 8

interface PropertyMonthlyEntry {
  month: string
  revenue: number
  bookings: number
  occupancy: number
}

interface PlatformRevenueEntry {
  platform: string
  revenue: number
}

interface PropertyBooking {
  id: string
  guestId?: string
  guestName: string
  arrival: string
  departure: string
  totalAmount: number
  status: string
}

interface PropertyDetailModalProps {
  propertyId: string
  propertyName: string
  from?: string
  to?: string
}

type Measure = 'revenue' | 'occupancy'

const BOOKING_COLUMNS: Column<PropertyBooking>[] = [
  {
    key: 'guestName',
    header: 'Guest',
    render: (booking) => (
      <>
        <span className="block font-medium">{booking.guestName}</span>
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
  { key: 'status', header: 'Status', hideOnPhone: true, render: (booking) => <StatusBadge status={booking.status} /> },
  {
    key: 'totalAmount',
    header: 'Amount',
    align: 'right',
    render: (booking) => <span className="font-medium tabular-nums">{formatCurrency(booking.totalAmount)}</span>,
  },
]

const MonthTooltip = ({ active, payload, label }: Partial<TooltipContentProps<number, string>>) => {
  if (!active || !payload?.length) return null
  const { revenue, occupancy, bookings } = payload[0].payload as PropertyMonthlyEntry
  return (
    <FigureTooltip
      label={String(label)}
      figures={[
        { name: 'Revenue', value: formatCurrency(revenue) },
        { name: 'Occupancy', value: formatPercentage(occupancy, 1) },
        { name: 'Bookings', value: bookings.toLocaleString() },
      ]}
    />
  )
}

export const PropertyDetailModal = ({ propertyId, propertyName, from, to }: PropertyDetailModalProps) => {
  const { closeModal, openModal } = useModal()
  const { filters } = useDashboard()
  const [measure, setMeasure] = useState<Measure>('revenue')

  const { data, isLoading, error } = usePropertyDetail(
    propertyId,
    from || filters.dateRange.from,
    to || filters.dateRange.to,
    filters.selectedTags.map((t) => t.id),
  )

  const months = useMemo(
    () =>
      data?.monthlyData?.map((entry: PropertyMonthlyEntry) => ({
        ...entry,
        month: format(parseDate(entry.month), 'MMM'),
      })) ?? [],
    [data?.monthlyData],
  )

  const property = data?.property
  const subtitle =
    property &&
    [property.address, `${property.bedrooms} bedrooms`, `${property.bathrooms} bathrooms`, `sleeps ${property.maxGuests}`]
      .filter(Boolean)
      .join(', ')
  const platforms: PlatformRevenueEntry[] = data?.revenueByPlatform ?? []
  const guests = data?.guestStats?.totalGuests ?? 0
  const repeatGuests = data?.guestStats?.repeatGuests ?? 0
  const lineColor = measure === 'revenue' ? METRIC_COLORS.revenue : METRIC_COLORS.occupancy

  return (
    <RecordDialog
      onClose={closeModal}
      title={propertyName}
      lead={
        data && (
          <StatStrip
            isBare
            stats={[
              { label: 'Revenue', value: formatCurrency(data.metrics.totalRevenue), tooltip: METRIC_DEFINITIONS.revenue },
              {
                label: 'Bookings',
                value: data.metrics.totalBookings.toLocaleString(),
                tooltip: METRIC_DEFINITIONS.bookings,
                note: `${(data.metrics.avgStayLength || 0).toFixed(1)} nights on average`,
              },
              {
                label: 'Occupancy',
                value: formatPercentage(data.metrics.occupancyRate * 100, 1),
                tooltip: METRIC_DEFINITIONS.occupancy,
                note: `${data.metrics.totalNights || 0} of ${data.metrics.sellableDays ?? data.metrics.totalDays ?? 0} nights`,
              },
              { label: 'Average nightly rate', value: formatCurrency(data.metrics.avgNightlyRate), tooltip: METRIC_DEFINITIONS.adr },
            ]}
          />
        )
      }
      subtitle={subtitle}
      action={property?.ownerrezId && <OwnerRezLink record="properties" id={property.ownerrezId} withLabel />}
      isTabbed
    >
      <StateWrapper
        loading={isLoading}
        error={error}
        empty={!data && !isLoading && !error}
        errorMessage="Failed to load property details"
        emptyMessage="No property data available"
        minHeight={400}
      >
        {data && (
          <div className="space-y-4">
            {data.metrics.totalRevenue > 0 && (
              <div className={cn(CARD_FLAT, CARD_INSET)}>
                <ResultShare
                  result={{
                    revenue: data.metrics.totalRevenue,
                    platformFees: data.metrics.platformFees,
                    taxes: data.metrics.taxes,
                    operatingExpenses: data.metrics.operatingExpenses,
                    netRevenue: data.metrics.netRevenue,
                    operatingProfit: data.metrics.netRevenue,
                  }}
                />
              </div>
            )}

            <Tabs defaultValue="months">
              <TabsList>
                <TabsTrigger value="months">By month</TabsTrigger>
                <TabsTrigger value="bookings">Bookings</TabsTrigger>
                <TabsTrigger value="guests">Guests</TabsTrigger>
              </TabsList>

              <TabsContent value="months">
                <div className={cn(CARD_FLAT, CARD_INSET)}>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                    <h3 className="font-semibold">{measure === 'revenue' ? 'Revenue by month' : 'Occupancy by month'}</h3>
                    <SegmentedControl
                      label="Measure"
                      value={measure}
                      onChange={setMeasure}
                      options={[
                        { value: 'revenue', label: 'Revenue' },
                        { value: 'occupancy', label: 'Occupancy' },
                      ]}
                    />
                  </div>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={months} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
                        <CartesianGrid vertical={false} stroke={CHART_INFRA.grid} strokeOpacity={0.6} />
                        <XAxis dataKey="month" tick={{ fill: CHART_INFRA.axis, fontSize: 12 }} axisLine={false} tickLine={false} />
                        <YAxis
                          width={52}
                          domain={measure === 'occupancy' ? [0, 100] : [0, 'auto']}
                          tickFormatter={measure === 'revenue' ? chartFormatters.currency : (value: number) => `${value}%`}
                          tick={{ fill: CHART_INFRA.axis, fontSize: 12 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip content={<MonthTooltip />} isAnimationActive={false} />
                        <Line
                          type="monotone"
                          dataKey={measure}
                          stroke={lineColor}
                          strokeWidth={2}
                          dot={{ fill: lineColor, r: 4, strokeWidth: 0 }}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="bookings">
                <div className={cn(CARD_FLAT, 'overflow-hidden')}>
                  <DataTable
                    bare
                    data={data.recentBookings ?? []}
                    columns={BOOKING_COLUMNS}
                    getRowId={(booking) => booking.id}
                    pageSize={PAGE_SIZE}
                    emptyMessage="No bookings in these dates"
                    onRowClick={(booking) =>
                      booking.guestId && openModal({ type: 'guest', guestId: booking.guestId, guestName: booking.guestName })
                    }
                  />
                </div>
              </TabsContent>

              <TabsContent value="guests">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className={cn(CARD_FLAT, CARD_INSET)}>
                    <h3 className="mb-4 font-semibold">Revenue by platform</h3>
                    {platforms.length > 0 ? (
                      <RankedBars
                        format={formatCurrency}
                        rows={platforms.map(({ platform, revenue }, i) => ({
                          name: platform,
                          value: revenue,
                          color: getPlatformColor(platform, i),
                        }))}
                      />
                    ) : (
                      <p className="text-sm text-muted-foreground">No bookings in these dates</p>
                    )}
                  </div>
                  <div className={cn(CARD_FLAT, CARD_INSET, 'self-start')}>
                    <h3 className="font-semibold">Guests</h3>
                    <p className="mb-5 mt-3 text-3xl font-semibold tracking-tight tabular-nums">{guests.toLocaleString()}</p>
                    <ShareBar
                      fill="bg-metric-profit"
                      parts={[
                        { label: 'Repeat guests', value: repeatGuests, display: repeatGuests.toLocaleString() },
                        { label: 'New guests', value: guests - repeatGuests, display: (guests - repeatGuests).toLocaleString() },
                      ]}
                    />
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </StateWrapper>
    </RecordDialog>
  )
}
