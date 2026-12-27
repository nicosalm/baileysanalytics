import { Dot } from '@/components/Dot'
import { useMemo, useState } from 'react'
import { formatDollars, formatPercentage } from '@/utils/formatters'
import { getPlatformColor } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

export interface PropertyPlatformMix {
  propertyId: string
  propertyName: string
  platforms: Array<{ platform: string; bookings: number; revenue: number }>
}

interface PlatformMixBarsProps {
  data: PropertyPlatformMix[]
  onOpen: (propertyId: string, propertyName: string) => void
}

type Mode = 'revenue' | 'share'

const MODE_OPTIONS = [
  { value: 'revenue', label: 'Dollars' },
  { value: 'share', label: 'Percent' },
] as const

// one stacked bar per property; every row stacks platforms in the same order so segments line up
export const PlatformMixBars = ({ data, onOpen }: PlatformMixBarsProps) => {
  const [mode, setMode] = useState<Mode>('revenue')
  const [focus, setFocus] = useState<string | null>(null)

  const { platforms, rows, max } = useMemo(() => {
    const totals = new Map<string, number>()
    for (const property of data) {
      for (const entry of property.platforms ?? []) {
        if (entry.revenue > 0) totals.set(entry.platform, (totals.get(entry.platform) ?? 0) + entry.revenue)
      }
    }
    const platforms = Array.from(totals.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name], i) => ({ name, color: getPlatformColor(name, i) }))

    const rows = data
      .map((property) => {
        const byPlatform = new Map((property.platforms ?? []).map((e) => [e.platform, e]))
        const total = (property.platforms ?? []).reduce((sum, e) => sum + Math.max(0, e.revenue), 0)
        return {
          id: property.propertyId,
          name: property.propertyName,
          total,
          segments: platforms
            .map(({ name, color }) => ({
              platform: name,
              color,
              revenue: byPlatform.get(name)?.revenue ?? 0,
              bookings: byPlatform.get(name)?.bookings ?? 0,
            }))
            .filter((s) => s.revenue > 0),
        }
      })
      .filter((row) => row.total > 0)
      .sort((a, b) => b.total - a.total)

    return { platforms, rows, max: rows[0]?.total ?? 0 }
  }, [data])

  if (rows.length === 0) {
    return <p className="py-12 text-center text-sm text-muted-foreground">No revenue in these dates</p>
  }

  return (
    <TooltipProvider delayDuration={0}>
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5" aria-label="Platforms">
          {platforms.map(({ name, color }) => (
            <li key={name}>
              <button
                type="button"
                onMouseEnter={() => setFocus(name)}
                onMouseLeave={() => setFocus(null)}
                onFocus={() => setFocus(name)}
                onBlur={() => setFocus(null)}
                className={cn(
                  'flex items-center gap-1.5 text-xs text-muted-foreground transition-opacity cursor-default',
                  focus && focus !== name && 'opacity-40',
                )}
              >
                <Dot color={color} />
                {name}
              </button>
            </li>
          ))}
        </ul>
        <SegmentedControl label="Bar scale" value={mode} onChange={setMode} options={MODE_OPTIONS} />
      </div>

      <ul className="max-h-[600px] space-y-4 overflow-y-auto">
        {rows.map((row) => (
          <li key={row.id}>
            <div className="mb-1.5 flex items-baseline justify-between gap-4 text-sm">
              <button
                type="button"
                onClick={() => onOpen(row.id, row.name)}
                className="min-w-0 cursor-pointer truncate text-left underline-offset-2 hover:underline"
                title={row.name}
              >
                {row.name}
              </button>
              <span className="shrink-0 font-medium tabular-nums">{formatDollars(row.total)}</span>
            </div>

            <div className="flex h-5 gap-[2px]" style={{ width: mode === 'revenue' ? `${(row.total / max) * 100}%` : '100%' }}>
              {row.segments.map((segment) => {
                const share = (segment.revenue / row.total) * 100
                return (
                  <Tooltip key={segment.platform}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        aria-label={`${row.name}, ${segment.platform}: ${formatDollars(segment.revenue)}, ${formatPercentage(share, 0)}`}
                        onMouseEnter={() => setFocus(segment.platform)}
                        onMouseLeave={() => setFocus(null)}
                        className={cn(
                          'h-full min-w-[3px] last:rounded-r-[4px] transition-opacity cursor-default',
                          focus && focus !== segment.platform && 'opacity-25',
                        )}
                        style={{ flexGrow: segment.revenue, flexBasis: 0, backgroundColor: segment.color }}
                      />
                    </TooltipTrigger>
                    <TooltipContent side="top" className="text-left">
                      <p className="font-medium">
                        {segment.platform} at {row.name}
                      </p>
                      <p className="tabular-nums opacity-80">
                        {formatDollars(segment.revenue)}, {formatPercentage(share, 0)} of the property, {segment.bookings}{' '}
                        {segment.bookings === 1 ? 'booking' : 'bookings'}
                      </p>
                    </TooltipContent>
                  </Tooltip>
                )
              })}
            </div>
          </li>
        ))}
      </ul>
    </TooltipProvider>
  )
}
