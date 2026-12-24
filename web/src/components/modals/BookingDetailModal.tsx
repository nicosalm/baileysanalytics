import { Dot } from '@/components/Dot'
import { differenceInDays, formatCurrency, formatDateDisplay, parseISO } from '@baileys/utils'
import { AmountRow } from '@/components/AmountRow'
import { CollapsibleTags } from '@/components/CollapsibleTags'
import { RecordDialog } from '@/components/RecordDialog'
import { OwnerRezLink } from '@/components/OwnerRezLink'
import { StateWrapper } from '@/components/StateWrapper'
import { StatusBadge } from '@/components/StatusBadge'
import { StayLine } from '@/components/StayLine'
import { useModal } from '@/contexts/modal'
import { useBookingDetail } from '@/hooks/use-api'
import { CARD_FLAT, CARD_INSET, CARD_X } from '@/lib/layout'
import { getPlatformColor } from '@/lib/theme'
import { cn } from '@/lib/utils'

interface BookingDetailModalProps {
  bookingId: string
  guestName?: string
}

export const BookingDetailModal = ({ bookingId, guestName }: BookingDetailModalProps) => {
  const { closeModal, openModal } = useModal()
  const { data, isLoading, error } = useBookingDetail(bookingId)

  const booking = data?.booking
  const nights = booking ? differenceInDays(parseISO(booking.departure), parseISO(booking.arrival)) : 0
  const guests = (booking?.adults || 0) + (booking?.children || 0)
  const tags = [...(data?.guestTags ?? []), ...(data?.tags ?? [])].filter((tag, i, all) => all.findIndex(({ id }) => id === tag.id) === i)
  const charges = data?.charges ?? []
  const hostFee = booking?.host_service_fee ?? 0

  const openGuest = () => {
    if (!booking) return
    openModal({
      type: 'guest',
      guestId: booking.ownerrez_guest_id ? `or_${booking.ownerrez_guest_id}` : `name_${(booking.guest_name || '').toLowerCase().trim()}`,
      guestName: booking.guest_name || 'Unknown',
    })
  }

  return (
    <RecordDialog
      onClose={closeModal}
      title={guestName ? `${guestName}'s booking` : 'Booking'}
      subtitle={booking && `Booking ${booking.platform_reservation_number || bookingId}`}
      action={booking?.ownerrez_booking_id && <OwnerRezLink record="bookings" id={booking.ownerrez_booking_id} withLabel />}
      size="md"
      lead={
        booking && (
          <div className={cn(CARD_X, 'pb-3')}>
            <div className="mb-5 flex flex-wrap items-center gap-1.5">
              <StatusBadge status={booking.status ?? 'unknown'} />
              {tags.length > 0 && <CollapsibleTags tags={tags} maxVisible={6} size="sm" />}
            </div>
            <StayLine arrival={booking.arrival} departure={booking.departure} nights={nights} guests={guests} />
          </div>
        )
      }
    >
      <StateWrapper
        loading={isLoading}
        error={error}
        empty={!data && !isLoading && !error}
        errorMessage="Failed to load booking details"
        emptyMessage="This booking could not be loaded"
        minHeight={300}
      >
        {booking && (
          <div className={cn(CARD_FLAT, 'divide-y divide-border overflow-hidden')}>
            <div className="grid divide-y divide-border sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <button
                type="button"
                onClick={openGuest}
                className={cn(
                  CARD_INSET,
                  'min-w-0 cursor-pointer text-left text-sm outline-none transition-colors hover:bg-accent/50 focus-visible:bg-accent',
                )}
              >
                <span className="block text-muted-foreground">Guest</span>
                <span className="mt-1 block text-base font-semibold">{booking.guest_name}</span>
                <span className="block truncate text-muted-foreground">{booking.guest_email}</span>
                <span className="block text-muted-foreground">{booking.guest_phone}</span>
              </button>
              <div className={cn(CARD_INSET, 'min-w-0 text-sm')}>
                <p className="text-muted-foreground">Property</p>
                <p className="mt-1 text-base font-semibold">{booking.property_name}</p>
                <p className="text-muted-foreground">{booking.property_address}</p>
              </div>
            </div>

            <div className={CARD_INSET}>
              <h3 className="mb-4 font-semibold">Payment</h3>
              <dl className="space-y-3">
                {charges.map((charge, i) => (
                  <AmountRow key={charge.id || i} label={charge.description || charge.type}>
                    {formatCurrency(charge.type === 'discount' ? -Math.abs(charge.amount) : charge.amount)}
                  </AmountRow>
                ))}
                <AmountRow label="Total" isTotal={charges.length > 0}>
                  {formatCurrency(booking.total_amount ?? 0)}
                </AmountRow>
              </dl>
            </div>

            <div className={CARD_INSET}>
              <h3 className="mb-4 font-semibold">Details</h3>
              <dl className="space-y-3">
                <AmountRow label="Platform">
                  <span className="inline-flex items-center gap-1.5">
                    {booking.platform && <Dot color={getPlatformColor(booking.platform)} />}
                    {booking.platform || 'Unassigned'}
                  </span>
                </AmountRow>
                {hostFee > 0 && <AmountRow label="Platform fee">{formatCurrency(hostFee)}</AmountRow>}
                <AmountRow label="Average nightly rate">
                  {formatCurrency(booking.avgNightlyRate || (nights > 0 ? (booking.total_amount ?? 0) / nights : 0))}
                </AmountRow>
                {booking.booked_utc && <AmountRow label="Booked on">{formatDateDisplay(booking.booked_utc)}</AmountRow>}
              </dl>
              {booking.notes && (
                <div className="mt-4 border-t border-border pt-4 text-sm">
                  <p className="text-muted-foreground">Notes</p>
                  <p className="mt-1 whitespace-pre-line">{booking.notes}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </StateWrapper>
    </RecordDialog>
  )
}
