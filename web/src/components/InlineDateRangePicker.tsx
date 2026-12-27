import type React from 'react'
import { useState, useMemo } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  formatDateISO,
  parseDate,
  differenceInDays,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  getMonth,
  getYear,
  format,
  isSameDay,
  isAfter,
  isBefore,
  isWithinInterval,
  addDays,
  getDate,
  subDays,
  subYears,
  startOfYear,
  startOfQuarter,
} from '@baileys/utils'
import { MenuOption } from '@/components/ui/menu-option'
import { cn } from '@/lib/utils'
import { useSeasons } from '@/hooks/use-api'
import { formatRangeShort } from '@/utils/formatters'
import { getCurrentSeasonDates, getPreviousSeasonDates, isCurrentlyInSeason, hasSeasonStartedThisYear } from '@/utils/season-dates'

// October, counted from zero
const FISCAL_YEAR_START_MONTH = 9

interface DateRange {
  from: string
  to: string
}

interface InlineDateRangePickerProps {
  value: DateRange
  onChange: (range: DateRange) => void
  maxDays?: number
  minDate?: Date
  maxDate?: Date
  className?: string
}

export const InlineDateRangePicker: React.FC<InlineDateRangePickerProps> = ({
  value,
  onChange,
  maxDays = 1825,
  minDate,
  maxDate = new Date(),
  className,
}) => {
  const [localRange, setLocalRange] = useState<DateRange>(value)
  const [currentMonth, setCurrentMonth] = useState(() => {
    const end = value.to ? parseDate(value.to) : maxDate
    // a season still to come ends in months that can't be chosen yet
    return isAfter(end, maxDate) ? maxDate : end
  })

  const { data: seasons = [] } = useSeasons()
  const activeSeasons = useMemo(() => seasons.filter((s) => s.isActive), [seasons])

  const isDateInSeason = (date: Date): boolean => {
    if (activeSeasons.length === 0) return true

    const month = getMonth(date) + 1
    const day = getDate(date)

    return activeSeasons.some((season) => {
      if (season.startMonth <= season.endMonth) {
        return (
          (month > season.startMonth || (month === season.startMonth && day >= season.startDay)) &&
          (month < season.endMonth || (month === season.endMonth && day <= season.endDay))
        )
      } else {
        return (
          month > season.startMonth ||
          (month === season.startMonth && day >= season.startDay) ||
          month < season.endMonth ||
          (month === season.endMonth && day <= season.endDay)
        )
      }
    })
  }

  const doesRangeOverlapSeason = (from: Date, to: Date): boolean => {
    if (activeSeasons.length === 0) return true
    if (isDateInSeason(from) || isDateInSeason(to)) return true

    // check if a season start falls within the range
    // (handles ranges that span over the season without either endpoint being in it)
    const season = activeSeasons[0]
    for (let y = getYear(from); y <= getYear(to); y++) {
      const seasonStart = new Date(y, season.startMonth - 1, season.startDay)
      if (seasonStart >= from && seasonStart <= to) return true
    }

    return false
  }

  const handleDateClick = (date: Date) => {
    if (isDateDisabled(date)) return

    const clickedDate = formatDateISO(date)

    if (!localRange.from || (localRange.from && localRange.to)) {
      const newRange = { from: clickedDate, to: '' }
      setLocalRange(newRange)
      onChange(newRange)
    } else if (localRange.from && !localRange.to) {
      const fromDate = parseDate(localRange.from)

      if (isAfter(date, fromDate) || isSameDay(date, fromDate)) {
        const daysDiff = differenceInDays(date, fromDate)

        if (maxDays && daysDiff > maxDays) {
          const limitedTo = formatDateISO(addDays(fromDate, maxDays - 1))
          const newRange = { from: localRange.from, to: limitedTo }
          setLocalRange(newRange)
          onChange(newRange)
        } else {
          const newRange = { from: localRange.from, to: clickedDate }
          setLocalRange(newRange)
          onChange(newRange)
        }
      } else {
        const newRange = { from: clickedDate, to: localRange.from }
        setLocalRange(newRange)
        onChange(newRange)
      }
    }
  }

  const isDateInRange = (date: Date): boolean => {
    if (!localRange.from || !localRange.to) return false
    try {
      return isWithinInterval(date, {
        start: parseDate(localRange.from),
        end: parseDate(localRange.to),
      })
    } catch {
      return false
    }
  }

  const isDateDisabled = (date: Date): boolean => {
    if (minDate && isBefore(date, minDate)) return true
    if (maxDate && isAfter(date, maxDate)) return true
    if (!isDateInSeason(date)) return true
    return false
  }

  const renderMonth = () => {
    const start = startOfMonth(currentMonth)
    const end = endOfMonth(currentMonth)
    const days: Date[] = []
    const startDay = start.getDay()

    for (let i = 0; i < startDay; i++) {
      days.push(addDays(start, i - startDay))
    }

    let day = start
    while (day <= end) {
      days.push(day)
      day = addDays(day, 1)
    }

    while (days.length % 7 !== 0) {
      days.push(day)
      day = addDays(day, 1)
    }

    return days
  }

  const days = renderMonth()

  const handleQuickSelect = (from: string, to: string) => {
    const newRange = { from, to }
    setLocalRange(newRange)
    onChange(newRange)
  }

  const presets = useMemo(() => {
    const today = new Date()
    const range = (from: Date, to: Date): DateRange => ({ from: formatDateISO(from), to: formatDateISO(to) })
    // today is one of the days
    const daysBack = (count: number) => subDays(today, count - 1)
    const recent = [
      { label: 'Today', from: today },
      { label: 'Last 7 days', from: daysBack(7) },
      { label: 'Last 30 days', from: daysBack(30) },
      { label: 'Last 90 days', from: daysBack(90) },
      { label: 'Month to date', from: startOfMonth(today) },
      { label: 'Quarter to date', from: startOfQuarter(today) },
    ]
      .filter(({ from }) => doesRangeOverlapSeason(from, today))
      .map(({ label, from }) => ({ label, range: range(from, today) }))

    const [season] = activeSeasons
    if (season) {
      const current = {
        label: isCurrentlyInSeason(season) ? 'Season to date' : `${season.name} ${getYear(today)}`,
        range: getCurrentSeasonDates(season),
      }
      return [
        ...recent,
        ...(hasSeasonStartedThisYear(season) ? [current] : []),
        { label: `${season.name} ${getYear(today) - 1}`, range: getPreviousSeasonDates(season) },
      ]
    }

    const lastYear = getYear(today) - 1
    const fiscalYear = getMonth(today) >= FISCAL_YEAR_START_MONTH ? getYear(today) : lastYear
    const fiscalStart = new Date(fiscalYear, FISCAL_YEAR_START_MONTH, 1)
    return [
      ...recent,
      { label: 'Year to date', range: range(startOfYear(today), today) },
      { label: 'Last year', range: range(new Date(lastYear, 0, 1), new Date(lastYear, 11, 31)) },
      { label: 'Fiscal year to date', range: range(fiscalStart, today) },
      { label: 'Last fiscal year', range: range(subYears(fiscalStart, 1), subDays(fiscalStart, 1)) },
    ]
  }, [activeSeasons])

  return (
    <div className={className}>
      {activeSeasons.length > 0 && (
        <p className="mb-4 text-sm text-muted-foreground">You can choose dates in {activeSeasons.map((s) => s.name).join(', ')}.</p>
      )}

      <div className="grid gap-x-8 gap-y-6 md:grid-cols-[minmax(0,1fr)_19rem]">
        {/* Calendar */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <Button
              type="button"
              aria-label="Previous month"
              variant="ghost"
              size="icon-sm"
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            >
              <ChevronLeft />
            </Button>
            <span className="font-semibold">{format(currentMonth, 'MMMM yyyy')}</span>
            <Button
              type="button"
              aria-label="Next month"
              variant="ghost"
              size="icon-sm"
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              disabled={maxDate && currentMonth >= maxDate}
            >
              <ChevronRight />
            </Button>
          </div>

          {/* Day headers */}
          <div className="grid grid-cols-7">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
              <div key={day} className="text-sm text-center text-muted-foreground font-medium py-2">
                {day}
              </div>
            ))}
          </div>

          {/* Days grid */}
          <div className="grid grid-cols-7 gap-y-1">
            {days.map((date, idx) => {
              const isCurrentMonth = date.getMonth() === currentMonth.getMonth()
              const isDisabled = isDateDisabled(date)
              const isOutOfSeason = activeSeasons.length > 0 && !isDateInSeason(date)
              const isInRange = isDateInRange(date)
              const isStart = localRange.from && isSameDay(date, parseDate(localRange.from))
              const isEnd = localRange.to && isSameDay(date, parseDate(localRange.to))

              return (
                <div
                  key={idx}
                  // the chosen days read as one band, rounded where the range or the week ends
                  className={cn(
                    'first:rounded-l-lg nth-[7n]:rounded-r-lg nth-[7n+1]:rounded-l-lg',
                    isCurrentMonth && isInRange && 'bg-accent',
                    isStart && 'rounded-l-lg',
                    isEnd && 'rounded-r-lg',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => handleDateClick(date)}
                    disabled={!isCurrentMonth || isDisabled}
                    title={isOutOfSeason ? 'Outside your seasons' : undefined}
                    className={cn(
                      'w-full rounded-lg py-2.5 text-sm tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                      !isCurrentMonth && 'invisible',
                      isDisabled ? 'cursor-not-allowed text-muted-foreground/50' : 'cursor-pointer text-foreground hover:bg-primary/10',
                      (isStart || isEnd) && 'bg-primary font-semibold text-primary-foreground hover:bg-primary-hover',
                    )}
                  >
                    {date.getDate()}
                  </button>
                </div>
              )
            })}
          </div>
        </div>

        <div className="md:border-l md:border-border md:pl-4">
          {presets.map(({ label, range }) => (
            <MenuOption
              key={label}
              label={label}
              detail={formatRangeShort(range)}
              isSelected={range.from === localRange.from && range.to === localRange.to}
              onClick={() => handleQuickSelect(range.from, range.to)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
