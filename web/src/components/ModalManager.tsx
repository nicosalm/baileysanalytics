import { lazy, Suspense } from 'react'
import { dialogStyles } from '@/components/ui/dialog-styles'
import { useModal } from '@/contexts/modal'
import { cn } from '@/lib/utils'
import { LoadingState } from './LoadingState'

// Lazy load all modals for better performance
const PropertyDetailModal = lazy(() => import('./modals/PropertyDetailModal').then((m) => ({ default: m.PropertyDetailModal })))
const GuestDetailModal = lazy(() => import('./modals/GuestDetailModal').then((m) => ({ default: m.GuestDetailModal })))
const PeriodDetailModal = lazy(() => import('./modals/PeriodDetailModal').then((m) => ({ default: m.PeriodDetailModal })))
const BookingDetailModal = lazy(() => import('./modals/BookingDetailModal').then((m) => ({ default: m.BookingDetailModal })))
const OperatingExpenseEntryModal = lazy(() =>
  import('./modals/OperatingExpenseEntryModal').then((m) => ({ default: m.OperatingExpenseEntryModal })),
)

export const ModalManager = () => {
  const { activeModal } = useModal()

  if (!activeModal) return null

  const renderModal = () => {
    switch (activeModal.type) {
      case 'property':
        return (
          <PropertyDetailModal
            propertyId={activeModal.propertyId}
            propertyName={activeModal.propertyName}
            from={activeModal.from}
            to={activeModal.to}
          />
        )

      case 'guest':
        return <GuestDetailModal guestId={activeModal.guestId} guestName={activeModal.guestName} />

      case 'period':
        return (
          <PeriodDetailModal
            month={activeModal.month}
            year={activeModal.year}
            day={activeModal.day}
            granularity={activeModal.granularity}
          />
        )

      case 'booking':
        return <BookingDetailModal bookingId={activeModal.bookingId} guestName={activeModal.guestName} />

      case 'operating-expense-entry':
        return (
          <OperatingExpenseEntryModal
            propertyId={activeModal.propertyId}
            propertyName={activeModal.propertyName}
            month={activeModal.month}
            templateData={activeModal.templateData}
          />
        )

      default:
        return null
    }
  }

  return (
    <Suspense
      fallback={
        // the same frame the dialog opens in, so a slow connection shows one scrim instead of two colors
        <div className={cn(dialogStyles.scrim, 'grid place-items-center')}>
          <div className={cn(dialogStyles.surface, 'px-12')}>
            <LoadingState />
          </div>
        </div>
      }
    >
      {renderModal()}
    </Suspense>
  )
}
