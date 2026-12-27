import { formatPercentage, sumBy } from '@baileys/utils'

interface RankedRow {
  name: string
  value: number
  color: string
  // a second figure for the row, such as its revenue
  detail?: string
}

const MAX_ROWS = 6

// the largest rows, with the rest added up, so the card stays one size however many there are
const capRows = (rows: RankedRow[]): RankedRow[] => {
  const sorted = [...rows].sort((a, b) => b.value - a.value)
  if (sorted.length <= MAX_ROWS) return sorted
  const rest = sorted.slice(MAX_ROWS - 1)
  return [
    ...sorted.slice(0, MAX_ROWS - 1),
    { name: `${rest.length} others`, value: sumBy(rest, (row) => row.value), color: 'var(--chart-comparison)' },
  ]
}

// shares of a whole as rows, largest first, so names, amounts and shares are read without a legend
export const RankedBars = ({
  rows,
  format,
  isCompact = false,
}: {
  rows: RankedRow[]
  format: (value: number) => string
  // the amount sits beside the share instead of under the bar
  isCompact?: boolean
}) => {
  const total = sumBy(rows, (row) => row.value)
  return (
    <ul className={isCompact ? 'space-y-3.5' : 'space-y-5'}>
      {capRows(rows).map(({ name, value, color, detail }) => {
        const share = total > 0 ? (value / total) * 100 : 0
        return (
          <li key={name}>
            <div className="flex items-baseline justify-between gap-4 text-sm">
              <span className="min-w-0 truncate font-medium">{name}</span>
              <span className="shrink-0 font-semibold tabular-nums">
                {isCompact ? format(value) : formatPercentage(share, 0)}
                {isCompact && (
                  <span className="ml-2 inline-block w-8 text-right font-normal text-muted-foreground">{formatPercentage(share, 0)}</span>
                )}
              </span>
            </div>
            <div className={isCompact ? 'mt-1.5 h-1.5 rounded-full bg-muted' : 'mt-2 h-2 rounded-full bg-muted'} aria-hidden>
              <div className="h-full rounded-full" style={{ width: `${share}%`, backgroundColor: color }} />
            </div>
            {!isCompact && (
              <p className="mt-1.5 flex justify-between gap-4 text-xs text-muted-foreground tabular-nums">
                <span>{format(value)}</span>
                {detail && <span>{detail}</span>}
              </p>
            )}
          </li>
        )
      })}
    </ul>
  )
}
