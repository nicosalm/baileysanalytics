import { useState, useMemo } from 'react'
import { useDailyOccupancy } from '@/hooks/use-api'
import { formatDateDisplay, formatDateISO, getDaysInMonth } from '@baileys/utils'
import { isWholeMonth } from '@/utils/whole-months'
import { cn } from '@/lib/utils'
import { ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react'
import { EmptyMark } from '@/components/EmptyMark'
import { Button } from '@/components/ui/button'
import { LoadingState } from '@/components/LoadingState'
import { useModal } from '@/contexts/modal'

type DailyOccupancy = {
  date: string
  occupancyRate: number
  bookedProperties: number
  totalProperties: number
}

interface OccupancyHeatmapProps {
  dateRange: { from: string; to: string }
  tagIds: string[]
}

export const OccupancyHeatmap = ({ dateRange, tagIds }: OccupancyHeatmapProps) => {
  const { data, isLoading: loading, error } = useDailyOccupancy(dateRange.from, dateRange.to, tagIds)
  const [pickedMonth, setPickedMonth] = useState<string | null>(null)
  const { openModal } = useModal()

  const monthsData = useMemo(() => {
    if (!data || !Array.isArray(data)) return []

    const grouped = data.reduce(
      (acc, day) => {
        const month = day.date.substring(0, 7)
        if (!acc[month]) acc[month] = []
        acc[month].push(day)
        return acc
      },
      {} as Record<string, DailyOccupancy[]>,
    )

    return Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b))
  }, [data])

  // open on this month, or on the last month the range covers in full, not on a few stray days at its end
  const defaultIndex = useMemo(() => {
    const thisMonth = monthsData.findIndex(([month]) => month === formatDateISO(new Date()).slice(0, 7))
    const lastWhole = monthsData.map(([month]) => isWholeMonth(month, dateRange)).lastIndexOf(true)
    return [thisMonth, lastWhole].find((i) => i >= 0) ?? monthsData.length - 1
  }, [monthsData, dateRange])

  const pickedIndex = monthsData.findIndex(([month]) => month === pickedMonth)
  const monthIndex = pickedIndex >= 0 ? pickedIndex : defaultIndex
  const [currentMonth, currentMonthDays] = useMemo<[string, DailyOccupancy[]]>(
    () => monthsData[monthIndex] ?? ['', []],
    [monthsData, monthIndex],
  )

  // every day of the month, with its occupancy where the selected dates include it
  const { leadingBlanks, calendarDays } = useMemo(() => {
    if (!currentMonth) return { leadingBlanks: 0, calendarDays: [] }
    const [year, month] = currentMonth.split('-').map(Number)
    const byDate = new Map(currentMonthDays.map((day) => [day.date, day]))
    const length = getDaysInMonth(new Date(year, month - 1))
    return {
      leadingBlanks: new Date(year, month - 1, 1).getDay(),
      calendarDays: Array.from({ length }, (_, i) => ({
        number: i + 1,
        data: byDate.get(`${currentMonth}-${String(i + 1).padStart(2, '0')}`),
      })),
    }
  }, [currentMonth, currentMonthDays])

  const monthStats = useMemo(() => {
    if (!currentMonthDays.length) return null
    const totalBooked = currentMonthDays.reduce((sum: number, d: DailyOccupancy) => sum + d.bookedProperties, 0)
    const totalAvailable = currentMonthDays.reduce((sum: number, d: DailyOccupancy) => sum + d.totalProperties, 0)
    return { occupancy: totalAvailable ? Math.round((totalBooked / totalAvailable) * 100) : 0 }
  }, [currentMonthDays])

  const openDay = (date: string) => {
    const [year, month, day] = date.split('-')
    openModal({ type: 'period', month, year, day, originalDate: date, granularity: 'daily' })
  }

  const getColor = (rate: number) => {
    if (rate === 0) return 'bg-muted/40 border border-border'
    if (rate < 0.25) return 'bg-occ-low border border-occ-low-border hover:bg-occ-fair'
    if (rate < 0.5) return 'bg-occ-fair border border-occ-fair-border hover:bg-occ-good'
    if (rate < 0.75) return 'bg-occ-good border border-occ-good-border hover:bg-occ-great'
    if (rate < 0.9) return 'bg-occ-great border border-occ-great-border hover:bg-occ-excellent'
    return 'bg-occ-excellent border border-occ-excellent-border hover:brightness-110'
  }

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const [year, monthNum] = currentMonth.split('-')
  const monthName = monthNames[parseInt(monthNum || '1', 10) - 1] || ''

  // ✅ Return only after all hooks are called
  if (loading) return <LoadingState />
  if (error)
    return (
      <div className="text-center py-8">
        <AlertCircle className="mx-auto mb-2 size-6 text-muted-foreground" aria-hidden />
        <p className="text-sm font-medium text-muted-foreground">Error loading heatmap</p>
        <p className="text-xs text-muted-foreground/70 mt-1">{error.message}</p>
      </div>
    )
  if (!monthsData.length)
    return (
      <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
        <EmptyMark className="w-12 h-12 mb-2" />
        <p className="text-sm font-medium">No occupancy data</p>
        <p className="text-xs text-muted-foreground/70 mt-1">Data will appear after your bookings sync from OwnerRez</p>
      </div>
    )

  return (
    <div className="space-y-4">
      {/* Navigation + Stats */}
      <div className="flex justify-between items-center">
        <Button
          aria-label="Previous month"
          variant="ghost"
          size="icon-xs"
          onClick={() => setPickedMonth(monthsData[monthIndex - 1][0])}
          disabled={monthIndex === 0}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <h3 className="text-sm font-semibold">
          {monthName} {year}
          {monthStats && <span className="ml-2 font-normal text-muted-foreground">{monthStats.occupancy}% occupied</span>}
        </h3>
        <Button
          aria-label="Next month"
          variant="ghost"
          size="icon-xs"
          onClick={() => setPickedMonth(monthsData[monthIndex + 1][0])}
          disabled={monthIndex === monthsData.length - 1}
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>

      {/* Calendar */}
      <div>
        <div className="grid grid-cols-7 mb-2 gap-1">
          {dayNames.map((day) => (
            <div key={day} className="text-xs text-muted-foreground text-center">
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {leadingBlanks > 0 && <span style={{ gridColumn: `span ${leadingBlanks}` }} aria-hidden />}
          {calendarDays.map(({ number, data: day }) =>
            day ? (
              <button
                key={number}
                type="button"
                onClick={() => openDay(day.date)}
                aria-label={`${formatDateDisplay(day.date)}, ${Math.round(day.occupancyRate * 100)}% occupied`}
                className={cn(
                  'group relative flex h-10 cursor-pointer items-center justify-center rounded-md text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                  getColor(day.occupancyRate),
                )}
              >
                {number}
                <span className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-3 py-1.5 text-left text-xs font-normal text-background group-hover:block group-focus-visible:block">
                  <span className="block font-semibold">{formatDateDisplay(day.date)}</span>
                  <span className="block">{Math.round(day.occupancyRate * 100)}% occupied</span>
                  <span className="block opacity-80">
                    {day.bookedProperties} of {day.totalProperties} properties booked
                  </span>
                </span>
              </button>
            ) : (
              <span
                key={number}
                className="flex h-10 items-center justify-center text-xs text-muted-foreground"
                title="Outside the selected dates"
              >
                {number}
              </span>
            ),
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-border pt-4 text-xs">
        <span className="text-muted-foreground">Occupancy:</span>
        {[
          { color: 'bg-muted/40 border border-border', label: '0%' },
          { color: 'bg-occ-low border border-occ-low-border', label: '<25%' },
          { color: 'bg-occ-fair border border-occ-fair-border', label: '25-50%' },
          { color: 'bg-occ-good border border-occ-good-border', label: '50-75%' },
          { color: 'bg-occ-great border border-occ-great-border', label: '75-90%' },
          { color: 'bg-occ-excellent border border-occ-excellent-border', label: '>90%' },
        ].map(({ color, label }) => (
          <div key={label} className="flex items-center gap-1.5 whitespace-nowrap">
            <div className={`w-4 h-4 ${color} rounded`} />
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
