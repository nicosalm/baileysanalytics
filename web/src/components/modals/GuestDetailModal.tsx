import { useMemo, useState, Fragment } from 'react'
import { formatCurrency, formatDateDisplay, format, parseDate, sumBy } from '@baileys/utils'
import { ChevronDown, Mail, Phone } from 'lucide-react'
import type { TooltipContentProps } from 'recharts'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { FigureTooltip } from '@/components/charts/FigureTooltip'
import { RankedBars } from '@/components/charts/RankedBars'
import { AmountRow } from '@/components/AmountRow'
import { CollapsibleTags } from '@/components/CollapsibleTags'
import { StatStrip } from '@/components/lead/StatStrip'
import { RecordDialog } from '@/components/RecordDialog'
import { OwnerRezLink } from '@/components/OwnerRezLink'
import { Pagination } from '@/components/Pagination'
import { StateWrapper } from '@/components/StateWrapper'
import { StatusBadge } from '@/components/StatusBadge'
import { tableStyles } from '@/components/tables/table-styles'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { useModal } from '@/contexts/modal'
import { useGuestDetail } from '@/hooks/use-api'
import { CARD_FLAT, CARD_FOOTER, CARD_INSET, CARD_X } from '@/lib/layout'
import { BAR_SPEC, CHART_INFRA, getChargeColor, METRIC_COLORS } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { chartFormatters } from '@/utils/chart-helpers'
import { formatStay } from '@/utils/formatters'

const MODAL_PAGE_SIZE = 8

interface BookingCharge {
  type: string
  amount: number
  description?: string
}

interface FeeAnalysis {
  rent: number
  surcharges: number
  taxes: number
  ccFees: number
  // charged to the guest on top of the booking
  guestFees: number
  // taken from the host's payout, so it is not part of what the guest paid
  hostFees: number
}

const GuestSpendingTooltip = ({ active, payload, label }: Partial<TooltipContentProps<number, string>>) => {
  if (!active || !payload?.length) return null
  const { amount, bookings } = payload[0].payload as { amount: number; bookings: number }
  return (
    <FigureTooltip
      label={String(label)}
      figures={[
        { name: 'Spent', value: formatCurrency(amount) },
        { name: 'Bookings', value: bookings.toLocaleString() },
      ]}
    />
  )
}

function categorizeCharges(charges: BookingCharge[]) {
  const isSurcharge = (c: BookingCharge) => c.type === 'surcharge' || c.type === 'surcharge_other'
  const rent = charges.filter((c) => c.type === 'rent')
  const ccFees = charges.filter((c) => isSurcharge(c) && c.description?.toLowerCase().includes('credit card'))
  const surcharges = charges.filter((c) => isSurcharge(c) && !c.description?.toLowerCase().includes('credit card'))
  const taxes = charges.filter((c) => c.type === 'tax')
  const discounts = charges.filter((c) => c.type === 'discount')
  return { rent, surcharges, taxes, ccFees, discounts }
}

function sumCharges(charges: BookingCharge[]) {
  return charges.reduce((s, c) => s + (c.amount || 0), 0)
}

type GuestDetailBooking = NonNullable<ReturnType<typeof useGuestDetail>['data']>['bookings'][number]

const BookingFeeBreakdown = ({ booking }: { booking: GuestDetailBooking }) => {
  const { rent, surcharges, taxes, ccFees, discounts } = categorizeCharges(booking.charges || [])
  const guestFee = booking.guestListingSiteFee || 0
  const hostFee = booking.hostServiceFee || 0
  const lines = [
    ...rent.map(({ amount }) => ({ label: 'Rent', amount })),
    ...surcharges.map(({ description, amount }) => ({ label: description || 'Surcharge', amount })),
    ...discounts.map(({ description, amount }) => ({ label: description || 'Discount', amount: -Math.abs(amount) })),
    ...taxes.map(({ description, amount }) => ({ label: description || 'Tax', amount })),
    ...ccFees.map(({ description, amount }) => ({ label: description || 'Credit card fee', amount })),
  ]

  return (
    <dl className="space-y-2">
      {lines.map(({ label, amount }, i) => (
        <AmountRow key={i} label={label}>
          {formatCurrency(amount)}
        </AmountRow>
      ))}
      <AmountRow label="Booking total" isTotal>
        {formatCurrency(booking.totalAmount)}
      </AmountRow>
      {/* some platforms charge the guest on top of the booking */}
      {guestFee > 0 && (
        <>
          <AmountRow label={`${booking.platform} guest fee (estimate)`}>{formatCurrency(guestFee)}</AmountRow>
          <AmountRow label="Total paid by guest" isTotal>
            {formatCurrency((booking.totalAmount || 0) + guestFee)}
          </AmountRow>
        </>
      )}
      {hostFee > 0 && <AmountRow label={`${booking.platform} fee (estimate), taken from your payout`}>{formatCurrency(hostFee)}</AmountRow>}
    </dl>
  )
}

const BookingHistoryTable = ({ bookingHistory }: { bookingHistory: GuestDetailBooking[] }) => {
  const [expandedBooking, setExpandedBooking] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)

  const totalPages = Math.ceil(bookingHistory.length / MODAL_PAGE_SIZE)
  const paginatedBookings = bookingHistory.slice((currentPage - 1) * MODAL_PAGE_SIZE, currentPage * MODAL_PAGE_SIZE)

  return (
    <div className={cn(CARD_FLAT, 'overflow-hidden')}>
      <div>
        <table className={tableStyles.table}>
          <thead>
            <tr className={tableStyles.headRow}>
              <th className={tableStyles.th}>Property</th>
              <th className={cn(tableStyles.th, 'hidden sm:table-cell')}>Dates</th>
              <th className={cn(tableStyles.th, 'hidden sm:table-cell')}>Status</th>
              <th className={cn(tableStyles.th, 'text-right')}>Amount</th>
              <th className={cn(tableStyles.th, 'w-10')}>
                <span className="sr-only">OwnerRez</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {paginatedBookings.map((booking, idx) => {
              const hasCharges = booking.charges && booking.charges.length > 0
              const bookingKey = booking.id ?? `booking-${idx}`
              const isExpanded = expandedBooking === booking.id

              return (
                <Fragment key={bookingKey}>
                  <tr
                    key={bookingKey}
                    className={cn(tableStyles.row, hasCharges && tableStyles.rowInteractive)}
                    onClick={() => hasCharges && setExpandedBooking(isExpanded ? null : (booking.id ?? null))}
                  >
                    <td className={tableStyles.td}>
                      <div className="flex items-center gap-2">
                        {hasCharges && (
                          // the click carries on to the row, which does the work
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-label={`Charges for ${booking.propertyName}`}
                            className="-m-1 cursor-pointer rounded-md p-1 text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <ChevronDown className={cn('size-4 shrink-0 transition-transform', !isExpanded && '-rotate-90')} aria-hidden />
                          </button>
                        )}
                        <div>
                          <div className="font-medium">{booking.propertyName}</div>
                          <div className="text-xs text-muted-foreground">
                            {booking.nights} {booking.nights === 1 ? 'night' : 'nights'}, {booking.platform}
                          </div>
                          <div className="whitespace-nowrap text-xs text-muted-foreground sm:hidden">
                            {formatStay(booking.arrival, booking.departure)}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className={cn(tableStyles.td, 'hidden whitespace-nowrap sm:table-cell')}>
                      {formatStay(booking.arrival, booking.departure)}
                    </td>
                    <td className={cn(tableStyles.td, 'hidden sm:table-cell')}>
                      <StatusBadge status={booking.status || 'unknown'} />
                    </td>
                    <td className={cn(tableStyles.td, 'text-right font-medium tabular-nums')}>
                      {formatCurrency(booking.totalAmount)}
                      {(booking.guestListingSiteFee ?? 0) > 0 && (
                        <div className="whitespace-nowrap text-xs font-normal text-muted-foreground">
                          +{formatCurrency(booking.guestListingSiteFee!)} guest fee<span className="hidden sm:inline"> (estimate)</span>
                        </div>
                      )}
                    </td>
                    <td className={tableStyles.td}>
                      {booking.ownerrezBookingId && <OwnerRezLink record="bookings" id={booking.ownerrezBookingId} />}
                    </td>
                  </tr>
                  {isExpanded && hasCharges && (
                    <tr className="bg-muted/40">
                      <td colSpan={5} className={cn(CARD_X, 'py-4')}>
                        <BookingFeeBreakdown booking={booking} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
        {totalPages > 1 && (
          <div className={CARD_FOOTER}>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={bookingHistory.length}
              pageSize={MODAL_PAGE_SIZE}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </div>
    </div>
  )
}

const FeeAnalysisTab = ({ feeAnalysis, guestName }: { feeAnalysis: FeeAnalysis; guestName: string }) => {
  const { rent, surcharges, taxes, ccFees, guestFees, hostFees } = feeAnalysis
  const total = rent + surcharges + taxes + ccFees + guestFees
  const rows = [
    { name: 'Rent', value: rent, color: getChargeColor('rent') },
    { name: 'Cleaning and other charges', value: surcharges, color: getChargeColor('cleaning') },
    { name: 'Taxes', value: taxes, color: getChargeColor('tax') },
    { name: 'Credit card fees', value: ccFees, color: getChargeColor('credit_card') },
    { name: 'Guest fees (estimate)', value: guestFees, color: getChargeColor('guest_fee') },
  ].filter(({ value }) => value > 0)

  const fees = [
    { name: 'Guest fees (estimate)', payer: `Paid by ${guestName}`, value: guestFees },
    { name: 'Platform fees (estimate)', payer: 'Taken from your payout', value: hostFees },
    { name: 'Credit card fees', payer: `Paid by ${guestName}`, value: ccFees },
  ].filter(({ value }) => value > 0)

  if (total === 0) {
    return <div className={cn(CARD_FLAT, CARD_INSET, 'text-sm text-muted-foreground')}>No charges to show for this guest</div>
  }

  return (
    <div className={cn('grid gap-4', fees.length > 0 && 'md:grid-cols-2')}>
      <div className={cn(CARD_FLAT, CARD_INSET, 'self-start')}>
        <h3 className="mb-4 flex items-baseline justify-between gap-4 font-semibold">
          What {guestName} paid for
          <span className="tabular-nums">{formatCurrency(total)}</span>
        </h3>
        <RankedBars rows={rows} format={formatCurrency} />
      </div>
      {fees.length > 0 && (
        <div className={cn(CARD_FLAT, CARD_INSET, 'self-start')}>
          <h3 className="mb-4 font-semibold">Platform and card fees</h3>
          <dl className="space-y-3">
            {fees.map(({ name, payer, value }) => (
              <AmountRow key={name} label={name} note={payer}>
                {formatCurrency(value)}
              </AmountRow>
            ))}
            <AmountRow label="Total" isTotal>
              {formatCurrency(sumBy(fees, ({ value }) => value))}
            </AmountRow>
          </dl>
        </div>
      )}
    </div>
  )
}

interface GuestDetailModalProps {
  guestId: string
  guestName: string
  performanceData?: {
    isTopSpender?: boolean
    isFrequent?: boolean
    isNew?: boolean
  }
}

export const GuestDetailModal = ({ guestId, guestName, performanceData }: GuestDetailModalProps) => {
  const { closeModal } = useModal()

  const { data, isLoading, error } = useGuestDetail(guestId)

  const segmentLabel = performanceData?.isTopSpender
    ? 'Top spender'
    : performanceData?.isFrequent
      ? 'Frequent guest'
      : performanceData?.isNew
        ? 'New guest'
        : null

  const guest = data?.guest
  const bookingHistory = data?.bookings || []
  const spendingTrend = data?.spendingTrend || []

  // memoized metrics
  const totalSpent = useMemo(
    () => guest?.totalSpent || bookingHistory.reduce((sum, b) => sum + b.totalAmount, 0),
    [guest?.totalSpent, bookingHistory],
  )

  const avgStayLength = useMemo(
    () =>
      guest?.avgStayLength ||
      (bookingHistory.length > 0 ? bookingHistory.reduce((sum, b) => sum + (b.nights || 0), 0) / bookingHistory.length : 0),
    [guest?.avgStayLength, bookingHistory],
  )

  const chartData = useMemo(
    () =>
      spendingTrend.map((item) => ({
        month: format(parseDate(`${item.month}-01`), 'MMM yyyy'),
        amount: item.amount,
        bookings: item.bookings,
      })),
    [spendingTrend],
  )

  // aggregate fee breakdown across all bookings
  const feeAnalysis = useMemo(() => {
    let rent = 0,
      surcharges = 0,
      taxes = 0,
      ccFees = 0,
      guestFees = 0,
      hostFees = 0
    for (const b of bookingHistory) {
      const cats = categorizeCharges(b.charges || [])
      rent += sumCharges(cats.rent) - cats.discounts.reduce((sum, { amount }) => sum + Math.abs(amount || 0), 0)
      surcharges += sumCharges(cats.surcharges)
      taxes += sumCharges(cats.taxes)
      ccFees += sumCharges(cats.ccFees)
      guestFees += b.guestListingSiteFee || 0
      hostFees += b.hostServiceFee || 0
    }
    return { rent, surcharges, taxes, ccFees, guestFees, hostFees }
  }, [bookingHistory])

  return (
    <RecordDialog
      onClose={closeModal}
      title={guestName}
      lead={
        data && (
          <>
            {(segmentLabel || (guest?.tags && guest.tags.length > 0)) && (
              <div className={cn(CARD_X, 'flex flex-wrap items-center gap-1.5 pb-3')}>
                {segmentLabel && <Badge variant="neutral">{segmentLabel}</Badge>}
                {guest?.tags && guest.tags.length > 0 && <CollapsibleTags tags={guest.tags} maxVisible={5} size="sm" />}
              </div>
            )}
            <StatStrip
              isBare
              stats={[
                { label: 'Stays', value: bookingHistory.length.toLocaleString() },
                { label: 'Total spent', value: formatCurrency(totalSpent) },
                { label: 'Average stay', value: `${avgStayLength.toFixed(1)} nights` },
                { label: 'Average per stay', value: formatCurrency(bookingHistory.length > 0 ? totalSpent / bookingHistory.length : 0) },
              ]}
            />
          </>
        )
      }
      isTabbed
      subtitle={
        guest && (
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {guest?.email && (
              <a href={`mailto:${guest.email}`} className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors">
                <Mail className="size-3.5" aria-hidden />
                {guest.email}
              </a>
            )}
            {guest?.phone && (
              <span className="inline-flex items-center gap-1.5">
                <Phone className="size-3.5" aria-hidden />
                {guest.phone}
              </span>
            )}
            {guest?.firstVisit && <span>First stay {formatDateDisplay(guest.firstVisit)}</span>}
            {guest?.lastVisit && <span>Last stay {formatDateDisplay(guest.lastVisit)}</span>}
          </span>
        )
      }
    >
      <StateWrapper
        loading={isLoading}
        error={error}
        empty={!data && !isLoading && !error}
        errorMessage="Failed to load guest details"
        emptyMessage="No guest data available"
        minHeight={400}
      >
        <div className="space-y-4">
          <Tabs defaultValue="bookings">
            <TabsList>
              <TabsTrigger value="bookings">Stays ({bookingHistory.length})</TabsTrigger>
              <TabsTrigger value="overview">Spending by month</TabsTrigger>
              <TabsTrigger value="fees">Fees</TabsTrigger>
            </TabsList>

            <TabsContent value="bookings">
              <BookingHistoryTable bookingHistory={bookingHistory} />
            </TabsContent>

            <TabsContent value="overview">
              <div className={cn(CARD_FLAT, CARD_INSET)}>
                <h3 className="mb-4 font-semibold">Spending by month</h3>
                {chartData.length > 0 ? (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
                        <CartesianGrid vertical={false} stroke={CHART_INFRA.grid} strokeOpacity={0.6} />
                        <XAxis dataKey="month" tick={{ fill: CHART_INFRA.axis, fontSize: 12 }} axisLine={false} tickLine={false} />
                        <YAxis
                          width={52}
                          tickFormatter={chartFormatters.currency}
                          tick={{ fill: CHART_INFRA.axis, fontSize: 12 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          content={<GuestSpendingTooltip />}
                          cursor={{ fill: 'var(--muted)', opacity: 0.3 }}
                          isAnimationActive={false}
                        />
                        <Bar dataKey="amount" fill={METRIC_COLORS.revenue} radius={BAR_SPEC.radiusUp} maxBarSize={BAR_SPEC.maxBarSize} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No spending to show</p>
                )}
              </div>
            </TabsContent>

            <TabsContent value="fees">
              <FeeAnalysisTab feeAnalysis={feeAnalysis} guestName={guest?.name || guestName} />
            </TabsContent>
          </Tabs>
        </div>
      </StateWrapper>
    </RecordDialog>
  )
}
