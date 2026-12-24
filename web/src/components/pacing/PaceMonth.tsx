import { ChevronRight } from 'lucide-react'
import { formatCurrency } from '@baileys/utils'
import { CARD_X } from '@/lib/layout'
import type { PacingMonthDetail, PacingMonthSummary } from '@/hooks/use-api'
import { cn } from '@/lib/utils'
import { PaceCurveChart } from './PaceCurveChart'
import { PaceGap } from './PaceGap'
import { PropertyPacingList } from './PropertyPacingList'
import { formatNights } from './summary'

// a curve needs a few points before its shape means anything
const MIN_CURVE_POINTS = 3

const toWidth = (occupancy: number) => `${Math.min(occupancy, 1) * 100}%`

interface PaceMonthProps {
  month: PacingMonthSummary
  detail?: PacingMonthDetail
  open: boolean
  onToggle: () => void
}

export function PaceMonth({ month, detail, open, onToggle }: PaceMonthProps) {
  const { current, priorAtThisPoint, priorFinal } = month
  const panelId = `pace-${month.month}`

  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className={cn(
          'grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto_1rem] items-center gap-x-4 gap-y-2 py-3 text-left transition-colors hover:bg-muted/40 md:grid-cols-[6rem_minmax(0,1fr)_6rem_12rem_1rem]',
          CARD_X,
        )}
      >
        <span className="text-sm font-medium">
          {month.label}
          <span className="ml-2 whitespace-nowrap text-xs font-normal text-muted-foreground tabular-nums md:hidden">
            {formatNights(current.bookedNights)}
          </span>
        </span>
        <span className="relative order-last col-span-3 h-2 overflow-hidden rounded-full bg-muted md:order-none md:col-span-1" aria-hidden>
          <span className="absolute inset-y-0 left-0 bg-primary/25" style={{ width: toWidth(priorFinal.occupancy) }} />
          <span className="absolute inset-y-0 left-0 bg-primary" style={{ width: toWidth(current.occupancy) }} />
        </span>
        <span className="hidden text-right text-sm font-medium tabular-nums md:block">{formatNights(current.bookedNights)}</span>
        <span className="text-right">
          <PaceGap nights={current.bookedNights} priorNights={priorAtThisPoint.bookedNights} available={month.totalAvailableNights} />
        </span>
        <ChevronRight className={cn('size-4 text-muted-foreground transition-transform', open && 'rotate-90')} aria-hidden />
      </button>

      {open && detail && (
        <div id={panelId} className={cn('space-y-5 pb-6 pt-2', CARD_X)}>
          <p className="text-sm text-muted-foreground">
            {formatNights(current.bookedNights)} booked of {month.totalAvailableNights.toLocaleString()} available
            {current.bookedNights > 0 && `, at ${formatCurrency(current.adr)} a night on average`}. Last year finished with{' '}
            {formatNights(priorFinal.bookedNights)}.
          </p>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            {detail.curve.length >= MIN_CURVE_POINTS && (
              <PaceCurveChart month={month} curve={detail.curve} todayDaysOut={detail.todayDaysOut} />
            )}
            {detail.byProperty.length > 0 && <PropertyPacingList properties={detail.byProperty} />}
          </div>
        </div>
      )}
    </li>
  )
}
