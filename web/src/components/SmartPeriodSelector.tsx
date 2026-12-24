import { Dot } from '@/components/Dot'
import type React from 'react'
import { useState, useRef, useEffect, useMemo } from 'react'
import { Calendar, ChevronDown, GitCompare } from 'lucide-react'
import { format, formatDateISO, getYear, parseDate } from '@baileys/utils'
import { cn } from '@/lib/utils'
import { MS_PER_DAY } from '@baileys/constants'
import { useSeasons, useEarliestBookingDate } from '@/hooks/use-api'
import { InlineDateRangePicker } from './InlineDateRangePicker'
import { Modal } from './Modal'
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover'
import { MenuOption } from '@/components/ui/menu-option'
import { menuStyles } from '@/components/ui/menu-styles'
import { Button } from '@/components/ui/button'
import { formatRangeShort, formatStay } from '@/utils/formatters'
import { buildPeriodOptions, type PeriodOption } from '@/utils/period-options'
import { calculateComparisonRange, labelComparison, getComparisonLabel, type ComparisonType } from '@/utils/comparison'
import { isCurrentlyInSeason, hasSeasonStartedThisYear } from '@/utils/season-dates'

interface DateRange {
  from: string
  to: string
}

interface SmartPeriodSelectorProps {
  value: DateRange
  onChange: (range: DateRange, comparison?: DateRange, label?: string) => void
  comparisonRange?: DateRange
  className?: string
}

// the band on top of the menu says this, and the dates show it
const SEASON_STATE = / \((ended|upcoming)\)$/

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// what the calendar has so far, beside the buttons that use it
const RangeSummary = ({ range }: { range: DateRange }) => {
  const days = range.to ? Math.round((parseDate(range.to).getTime() - parseDate(range.from).getTime()) / MS_PER_DAY) + 1 : 0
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

export const SmartPeriodSelector: React.FC<SmartPeriodSelectorProps> = ({ value, onChange, comparisonRange, className }) => {
  const [dateOpen, setDateOpen] = useState(false)
  const [comparisonType, setComparisonType] = useState<ComparisonType>('none')
  const [comparisonYearOffset, setComparisonYearOffset] = useState(1)
  const [compOpen, setCompOpen] = useState(false)
  const [customRangeOpen, setCustomRangeOpen] = useState(false)
  const [tempCustomRange, setTempCustomRange] = useState<DateRange>(value)
  const [customCompRangeOpen, setCustomCompRangeOpen] = useState(false)
  const [tempCustomCompRange, setTempCustomCompRange] = useState<DateRange>(value)

  // store onChange in ref to avoid dependency array issues
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  const { data: seasons = [] } = useSeasons()
  const { data: earliestDate } = useEarliestBookingDate()
  const activeSeasons = useMemo(() => seasons.filter((s) => s.isActive), [seasons])

  // close popovers on scroll to prevent overlap with sticky header
  useEffect(() => {
    if (!dateOpen && !compOpen) return
    const onScroll = () => {
      if (dateOpen) setDateOpen(false)
      if (compOpen) setCompOpen(false)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [dateOpen, compOpen])

  // Check if current comparison is still valid when date range changes
  useEffect(() => {
    if (comparisonType !== 'none' && comparisonType !== 'custom' && value.from && value.to) {
      const activeSeason = activeSeasons.length > 0 ? activeSeasons[0] : undefined
      const offset = comparisonType === 'lastYear' ? comparisonYearOffset : undefined
      const comparisonResult = calculateComparisonRange(value, comparisonType, activeSeason, offset)

      if (!comparisonResult.isValid) {
        setComparisonType('none')
        onChangeRef.current(value, undefined, '')
      }
    }
  }, [value, activeSeasons, comparisonType, comparisonYearOffset])

  const periodOptions = useMemo(() => buildPeriodOptions(activeSeasons, earliestDate), [activeSeasons, earliestDate])

  // a period chosen elsewhere, such as the command palette, clears the comparison; follow it here
  useEffect(() => {
    if (!comparisonRange && comparisonType !== 'none') setComparisonType('none')
    // the dashboards open compared with last year
    if (comparisonRange && comparisonType === 'none') setComparisonType('lastYear')
  }, [comparisonRange, comparisonType])

  const handlePeriodSelect = (option: PeriodOption) => {
    const range = option.getRange(activeSeasons)

    if (comparisonType === 'custom' && comparisonRange) {
      // Keep existing custom comparison when changing period
      onChange(range, comparisonRange, buildComparisonLabel(comparisonType, comparisonYearOffset, range.from))
    } else if (comparisonType !== 'none') {
      const activeSeason = activeSeasons.length > 0 ? activeSeasons[0] : undefined
      const offset = comparisonType === 'lastYear' ? comparisonYearOffset : undefined
      const comparisonResult = calculateComparisonRange(range, comparisonType, activeSeason, offset)
      const label = buildComparisonLabel(comparisonType, comparisonYearOffset, range.from)

      onChange(range, comparisonResult.isValid ? comparisonResult.range : undefined, label)
    } else {
      onChange(range, undefined, '')
    }

    setDateOpen(false)
  }

  const rangeDisplay = (() => {
    if (!value.from || !value.to) return { label: 'Select period', days: null }

    const from = parseDate(value.from)
    const to = parseDate(value.to)
    const days = Math.floor((to.getTime() - from.getTime()) / MS_PER_DAY) + 1

    const matchedOption = periodOptions.find((opt) => {
      const range = opt.getRange(activeSeasons)
      const rangeDaysDiff = Math.abs(new Date(range.from).getTime() - new Date(value.from).getTime()) / MS_PER_DAY
      const toRangeDaysDiff = Math.abs(new Date(range.to).getTime() - new Date(value.to).getTime()) / MS_PER_DAY
      return rangeDaysDiff <= 1 && toRangeDaysDiff <= 1
    })

    const label = matchedOption
      ? matchedOption.label.replace(SEASON_STATE, '')
      : from.getFullYear() === to.getFullYear()
        ? `${format(from, 'MMM d')} – ${format(to, 'MMM d, yyyy')}`
        : `${format(from, 'MMM d, yyyy')} – ${format(to, 'MMM d, yyyy')}`
    return { label, days }
  })()

  const comparisonRangeLabel = useMemo(() => {
    if (comparisonType === 'none' || !comparisonRange) return ''
    const fromDate = parseDate(comparisonRange.from)
    const toDate = parseDate(comparisonRange.to)
    const fmtShort = (d: Date) => format(d, 'MMM d')
    const fmtWithYear = (d: Date) => format(d, 'MMM d, yyyy')
    if (fromDate.getFullYear() === toDate.getFullYear()) {
      return `${fmtShort(fromDate)} – ${fmtShort(toDate)}, ${toDate.getFullYear()}`
    }
    return `${fmtWithYear(fromDate)} – ${fmtWithYear(toDate)}`
  }, [comparisonType, comparisonRange])

  const buildComparisonLabel = (type: ComparisonType, offset: number, from: string = formatDateISO(new Date())): string =>
    labelComparison(type, from, activeSeasons[0], offset)

  const seasonStatus = useMemo(() => {
    if (activeSeasons.length === 0) return null
    const season = activeSeasons[0]
    const inSeason = isCurrentlyInSeason(season)
    const seasonStarted = hasSeasonStartedThisYear(season)

    if (!seasonStarted) return 'pre-season'
    if (inSeason) return 'in-season'
    return 'post-season'
  }, [activeSeasons])

  return (
    <div className={cn('relative', className)}>
      <div className="flex items-center gap-2 min-w-0">
        {/* Main date range selector */}
        <Popover
          open={dateOpen}
          onOpenChange={(open) => {
            setDateOpen(open)
            if (open) setCompOpen(false)
          }}
        >
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn('min-w-0 flex-1 md:flex-none justify-start text-sm font-medium', dateOpen && 'bg-muted/50')}
            >
              <Calendar className="size-4 shrink-0 text-muted-foreground" />
              <span className="truncate">{rangeDisplay.label}</span>
              {rangeDisplay.days !== null && (
                <span className="hidden sm:inline shrink-0 font-normal text-muted-foreground tabular-nums">{rangeDisplay.days} days</span>
              )}
              <ChevronDown className={cn('ml-auto size-4 shrink-0 text-muted-foreground transition-transform', dateOpen && 'rotate-180')} />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className={cn('w-80 overflow-hidden', menuStyles.inset)}>
            {seasonStatus && activeSeasons.length > 0 && (
              <div className={cn(menuStyles.header, 'flex items-center gap-2 text-xs text-muted-foreground')}>
                <Dot
                  className={
                    seasonStatus === 'in-season' ? 'bg-success' : seasonStatus === 'pre-season' ? 'bg-primary' : 'bg-muted-foreground'
                  }
                />
                {seasonStatus === 'pre-season' &&
                  `${activeSeasons[0].name} starts ${months[activeSeasons[0].startMonth - 1]} ${activeSeasons[0].startDay}`}
                {seasonStatus === 'in-season' &&
                  `${activeSeasons[0].name} ends ${months[activeSeasons[0].endMonth - 1]} ${activeSeasons[0].endDay}`}
                {seasonStatus === 'post-season' &&
                  `${activeSeasons[0].name} ended ${months[activeSeasons[0].endMonth - 1]} ${activeSeasons[0].endDay}`}
              </div>
            )}

            <div>
              {periodOptions.map((option) => {
                const range = option.getRange(activeSeasons)
                const isSelected = range.from === value.from && range.to === value.to

                return (
                  <MenuOption
                    key={option.id}
                    onClick={() => handlePeriodSelect(option)}
                    label={option.label.replace(SEASON_STATE, '')}
                    detail={formatRangeShort(range)}
                    isSelected={isSelected}
                  />
                )
              })}

              <div className={menuStyles.separator} />
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setTempCustomRange(value)
                    setCustomRangeOpen(true)
                    setDateOpen(false)
                  }}
                  className={menuStyles.item}
                >
                  Custom range...
                </button>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        {/* Comparison selector */}
        <Popover
          open={compOpen}
          onOpenChange={(open) => {
            setCompOpen(open)
            if (open) setDateOpen(false)
          }}
        >
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                'min-w-0 max-w-[50%] md:max-w-none justify-start text-sm font-medium',
                comparisonType !== 'none' && 'border-primary/40 bg-primary/5',
                compOpen && 'bg-muted/50',
              )}
            >
              <GitCompare className={cn('size-4 shrink-0', comparisonType !== 'none' ? 'text-primary' : 'text-muted-foreground')} />
              {/* icon only on phones, so the period keeps the room; the cards name what they compare with */}
              <span className="sr-only truncate sm:not-sr-only">
                {getComparisonLabel(comparisonType, activeSeasons.length > 0, {
                  yearOffset: comparisonYearOffset,
                  seasonName: activeSeasons.length > 0 ? activeSeasons[0].name : undefined,
                  baseYear: value.from ? getYear(parseDate(value.from)) : undefined,
                })}
              </span>
              {comparisonRangeLabel && (
                <span className="hidden lg:inline shrink-0 font-normal text-muted-foreground">{comparisonRangeLabel}</span>
              )}
              <ChevronDown className={cn('ml-auto size-4 shrink-0 text-muted-foreground transition-transform', compOpen && 'rotate-180')} />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className={cn('w-80', menuStyles.inset)}>
            <MenuOption
              onClick={() => {
                setComparisonType('none')
                setCompOpen(false)
                if (value.from && value.to) {
                  onChange(value, undefined, '')
                }
              }}
              label="No comparison"
              isSelected={comparisonType === 'none'}
            />

            {(() => {
              const activeSeason = activeSeasons.length > 0 ? activeSeasons[0] : undefined
              const lastPeriodResult =
                value.from && value.to ? calculateComparisonRange(value, 'lastPeriod', activeSeason) : { isValid: true, range: undefined }
              const isDisabled = !lastPeriodResult.isValid

              return (
                <MenuOption
                  onClick={() => {
                    if (!isDisabled) {
                      setComparisonType('lastPeriod')
                      setCompOpen(false)
                      if (value.from && value.to && lastPeriodResult.isValid && lastPeriodResult.range) {
                        onChange(value, lastPeriodResult.range, buildComparisonLabel('lastPeriod', 0, value.from))
                      }
                    }
                  }}
                  disabled={isDisabled}
                  title={isDisabled ? 'No data in the previous period' : undefined}
                  label={activeSeasons.length > 0 ? 'vs previous period' : 'vs last period'}
                  detail={lastPeriodResult.range && formatRangeShort(lastPeriodResult.range)}
                  isSelected={comparisonType === 'lastPeriod' && !isDisabled}
                />
              )
            })()}

            <div className={menuStyles.separator} />
            {Array.from({ length: 3 }, (_, i) => i + 1).map((offset) => {
              const activeSeason = activeSeasons.length > 0 ? activeSeasons[0] : undefined
              const result =
                value.from && value.to
                  ? calculateComparisonRange(value, 'lastYear', activeSeason, offset)
                  : { isValid: true, range: undefined }
              const isDisabled = !result.isValid
              const baseYear = value.from ? getYear(parseDate(value.from)) : getYear(new Date())
              const targetYear = baseYear - offset
              const label = activeSeason ? `vs ${activeSeason.name} ${targetYear}` : `vs ${targetYear}`
              const isSelected = comparisonType === 'lastYear' && comparisonYearOffset === offset

              return (
                <MenuOption
                  key={offset}
                  onClick={() => {
                    if (!isDisabled) {
                      setComparisonType('lastYear')
                      setComparisonYearOffset(offset)
                      setCompOpen(false)
                      if (value.from && value.to && result.isValid && result.range) {
                        onChange(value, result.range, buildComparisonLabel('lastYear', offset, value.from))
                      }
                    }
                  }}
                  disabled={isDisabled}
                  label={label}
                  detail={result.range && formatRangeShort(result.range)}
                  isSelected={isSelected && !isDisabled}
                />
              )
            })}
            <div className={menuStyles.separator} />
            <MenuOption
              onClick={() => {
                setTempCustomCompRange(value)
                setCustomCompRangeOpen(true)
                setCompOpen(false)
              }}
              label="Custom comparison..."
              isSelected={comparisonType === 'custom'}
            />
          </PopoverContent>
        </Popover>
      </div>

      {/* Custom Comparison Range Modal */}
      {customCompRangeOpen && (
        <Modal
          isOpen={customCompRangeOpen}
          onClose={() => setCustomCompRangeOpen(false)}
          title="Comparison range"
          size="md"
          footer={
            <>
              <RangeSummary range={tempCustomCompRange} />
              <Button variant="outline" onClick={() => setCustomCompRangeOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (tempCustomCompRange.from && tempCustomCompRange.to) {
                    setComparisonType('custom')
                    const fromDate = parseDate(tempCustomCompRange.from)
                    const toDate = parseDate(tempCustomCompRange.to)
                    const label = `vs ${format(fromDate, 'MMM d')} – ${format(toDate, 'MMM d, yyyy')}`
                    onChange(value, tempCustomCompRange, label)
                  }
                  setCustomCompRangeOpen(false)
                }}
                disabled={!tempCustomCompRange.from || !tempCustomCompRange.to}
              >
                Apply
              </Button>
            </>
          }
        >
          <InlineDateRangePicker value={tempCustomCompRange} onChange={setTempCustomCompRange} maxDays={1825} className="w-full" />
        </Modal>
      )}

      {/* Custom Range Modal */}
      {customRangeOpen && (
        <Modal
          isOpen={customRangeOpen}
          onClose={() => setCustomRangeOpen(false)}
          title="Custom range"
          size="md"
          footer={
            <>
              <RangeSummary range={tempCustomRange} />
              <Button variant="outline" onClick={() => setCustomRangeOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (comparisonType !== 'none' && tempCustomRange.from && tempCustomRange.to) {
                    const activeSeason = activeSeasons.length > 0 ? activeSeasons[0] : undefined
                    const offset = comparisonType === 'lastYear' ? comparisonYearOffset : undefined
                    const comparisonResult = calculateComparisonRange(tempCustomRange, comparisonType, activeSeason, offset)
                    const label = comparisonResult.isValid
                      ? buildComparisonLabel(comparisonType, comparisonYearOffset, tempCustomRange.from)
                      : ''
                    onChange(tempCustomRange, comparisonResult.isValid ? comparisonResult.range : undefined, label)
                    if (!comparisonResult.isValid) {
                      setComparisonType('none')
                    }
                  } else {
                    onChange(tempCustomRange, undefined, '')
                  }
                  setCustomRangeOpen(false)
                }}
                disabled={!tempCustomRange.from || !tempCustomRange.to}
              >
                Apply
              </Button>
            </>
          }
        >
          <InlineDateRangePicker value={tempCustomRange} onChange={setTempCustomRange} maxDays={1825} className="w-full" />
        </Modal>
      )}
    </div>
  )
}
