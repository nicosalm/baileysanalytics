import { useEffect, useMemo, useState } from 'react'
import { Calendar, ChevronDown, GitCompare } from 'lucide-react'
import { getDaysInRange } from '@baileys/utils'
import { cn } from '@/lib/utils'
import { useDashboard } from '@/contexts/dashboard'
import { useSeasons, useEarliestBookingDate } from '@/hooks/use-api'
import type { DateRange } from '@/types/dashboard'
import { InlineDateRangePicker } from './InlineDateRangePicker'
import { Modal } from './Modal'
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover'
import { MenuOption } from '@/components/ui/menu-option'
import { menuStyles } from '@/components/ui/menu-styles'
import { Button } from '@/components/ui/button'
import { formatRangeShort, formatStay } from '@/utils/formatters'
import { buildPeriodOptions } from '@/utils/period-options'
import { getComparedDates, MAX_YEARS_BACK, nameComparison, type ComparisonChoice } from '@/utils/comparison'

const MAX_RANGE_DAYS = 1825

const YEAR_CHOICES: ComparisonChoice[] = Array.from({ length: MAX_YEARS_BACK }, (_, i) => ({ type: 'years', years: i + 1 }))

const asOption = (label: string) => `vs ${label.replace(/^the /, '')}`

// what the calendar has so far, beside the buttons that use it
const RangeSummary = ({ range }: { range: DateRange }) => {
  const days = range.to ? getDaysInRange(range.from, range.to) : 0
  return (
    <p className="text-sm max-sm:order-last max-sm:mb-1 sm:mr-auto" aria-live="polite">
      {range.to ? (
        <>
          <span className="font-semibold">{formatStay(range.from, range.to)}</span>
          <span className="ml-2 text-muted-foreground tabular-nums">
            {days.toLocaleString()} {days === 1 ? 'day' : 'days'}
          </span>
        </>
      ) : (
        <span className="text-muted-foreground">{range.from ? 'Choose the last day' : 'Choose the first day'}</span>
      )}
    </p>
  )
}

interface RangeDialogProps {
  title: string
  // the dates the calendar opens on
  initial: DateRange
  onApply: (range: DateRange) => void
  onClose: () => void
}

const RangeDialog = ({ title, initial, onApply, onClose }: RangeDialogProps) => {
  const [range, setRange] = useState(initial)
  return (
    <Modal
      isOpen
      onClose={onClose}
      title={title}
      size="md"
      footer={
        <>
          <RangeSummary range={range} />
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              onApply(range)
              onClose()
            }}
            disabled={!range.from || !range.to}
          >
            Apply
          </Button>
        </>
      }
    >
      <InlineDateRangePicker value={range} onChange={setRange} maxDays={MAX_RANGE_DAYS} className="w-full" />
    </Modal>
  )
}

type OpenPart = 'dates' | 'comparison' | 'custom dates' | 'custom comparison'

export const SmartPeriodSelector = ({ className }: { className?: string }) => {
  const {
    filters: { dateRange },
    comparison,
    comparisonChoice,
    updateDateRange,
    setComparison,
  } = useDashboard()
  const [open, setOpen] = useState<OpenPart | null>(null)
  const { data: seasons = [] } = useSeasons()
  const { data: earliestDate } = useEarliestBookingDate()
  const activeSeasons = useMemo(() => seasons.filter((s) => s.isActive), [seasons])
  const [season] = activeSeasons

  const isMenuOpen = open === 'dates' || open === 'comparison'
  // close the menus on scroll so they don't cover the sticky header
  useEffect(() => {
    if (!isMenuOpen) return
    const onScroll = () => setOpen(null)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [isMenuOpen])

  const periods = useMemo(
    () => buildPeriodOptions(activeSeasons, earliestDate).map(({ id, label, getRange }) => ({ id, label, range: getRange(activeSeasons) })),
    [activeSeasons, earliestDate],
  )
  const chosenPeriod = periods.find(({ range }) => range.from === dateRange.from && range.to === dateRange.to)

  // with nothing chosen, the menu marks whatever the dashboards opened with
  const currentChoice: ComparisonChoice = comparisonChoice ?? (comparison ? YEAR_CHOICES[0] : { type: 'none' })
  const isCurrent = (choice: ComparisonChoice) =>
    choice.type === currentChoice.type &&
    (choice.type !== 'years' || (currentChoice.type === 'years' && choice.years === currentChoice.years))

  const comparisonOption = (choice: ComparisonChoice, key?: number) => {
    const compared = getComparedDates(dateRange, choice)
    return (
      <MenuOption
        key={key}
        onClick={() => {
          setComparison(choice)
          setOpen(null)
        }}
        label={compared ? asOption(nameComparison(dateRange, choice, season)) : 'No comparison'}
        detail={compared ? formatRangeShort(compared) : undefined}
        isSelected={isCurrent(choice)}
      />
    )
  }

  return (
    <div className={cn('relative', className)}>
      <div className="flex items-center gap-2 min-w-0">
        <Popover open={open === 'dates'} onOpenChange={(isOpen) => setOpen(isOpen ? 'dates' : null)}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn('min-w-0 flex-1 md:flex-none justify-start text-sm font-medium', open === 'dates' && 'bg-muted/50')}
            >
              <Calendar className="size-4 shrink-0 text-muted-foreground" />
              <span className="truncate">{chosenPeriod?.label ?? formatStay(dateRange.from, dateRange.to)}</span>
              {chosenPeriod && (
                <span className="hidden shrink-0 font-normal text-muted-foreground lg:inline">{formatRangeShort(dateRange)}</span>
              )}
              <ChevronDown
                className={cn('ml-auto size-4 shrink-0 text-muted-foreground transition-transform', open === 'dates' && 'rotate-180')}
              />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className={cn('w-80 overflow-hidden', menuStyles.inset)}>
            {periods.map(({ id, label, range }) => (
              <MenuOption
                key={id}
                onClick={() => {
                  updateDateRange(range)
                  setOpen(null)
                }}
                label={label}
                detail={formatRangeShort(range)}
                isSelected={chosenPeriod?.id === id}
              />
            ))}
            <div className={menuStyles.separator} />
            <button type="button" onClick={() => setOpen('custom dates')} className={menuStyles.item}>
              Custom range...
            </button>
          </PopoverContent>
        </Popover>

        <Popover open={open === 'comparison'} onOpenChange={(isOpen) => setOpen(isOpen ? 'comparison' : null)}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn('min-w-0 max-w-[50%] md:max-w-none justify-start text-sm font-medium', open === 'comparison' && 'bg-muted/50')}
            >
              <GitCompare className="size-4 shrink-0 text-muted-foreground" />
              {/* icon only on phones, so the period keeps the room; the cards name what they compare with */}
              <span className="sr-only truncate sm:not-sr-only">{comparison ? asOption(comparison.label) : 'No comparison'}</span>
              <ChevronDown
                className={cn('ml-auto size-4 shrink-0 text-muted-foreground transition-transform', open === 'comparison' && 'rotate-180')}
              />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className={cn('w-80', menuStyles.inset)}>
            {comparisonOption({ type: 'none' })}
            {comparisonOption({ type: 'previous' })}
            <div className={menuStyles.separator} />
            {YEAR_CHOICES.map((choice, i) => comparisonOption(choice, i))}
            <div className={menuStyles.separator} />
            <MenuOption
              onClick={() => setOpen('custom comparison')}
              label="Custom comparison..."
              isSelected={currentChoice.type === 'custom'}
            />
          </PopoverContent>
        </Popover>
      </div>

      {open === 'custom dates' && (
        <RangeDialog title="Custom range" initial={dateRange} onApply={updateDateRange} onClose={() => setOpen(null)} />
      )}
      {open === 'custom comparison' && (
        <RangeDialog
          title="Comparison range"
          // the dates already chosen would compare the period with itself
          initial={comparison?.range ?? getComparedDates(dateRange, YEAR_CHOICES[0]) ?? dateRange}
          onApply={(range) => setComparison({ type: 'custom', range })}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  )
}
