import { useId } from 'react'

const COLUMN_WIDTH = 11.25
const COLUMNS = [
  { x: 5, y: 29, height: 13 },
  { x: 19.25, y: 21, height: 21 },
  { x: 33.5, y: 13, height: 29 },
  { x: 47.75, y: 0, height: 42 },
]

const WATER = [
  { y: 45, height: 5.5 },
  { y: 53.5, height: 4 },
]

// the picture on empty charts and tables: rising columns in front of a sun, over two water lines
export const EmptyMark = ({ className = 'w-12 h-12' }: { className?: string }) => {
  const clipId = useId()
  return (
    <svg className={className} viewBox="0 0 64 64" opacity={0.3} aria-hidden>
      <clipPath id={clipId}>
        <circle cx="32" cy="31" r="27" />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        {COLUMNS.map((column) => (
          <rect key={column.x} {...column} width={COLUMN_WIDTH} style={{ fill: 'var(--logo-fg)' }} />
        ))}
        {WATER.map((line) => (
          <rect key={line.y} {...line} x="0" width="64" style={{ fill: 'var(--logo-water)' }} />
        ))}
      </g>
    </svg>
  )
}
