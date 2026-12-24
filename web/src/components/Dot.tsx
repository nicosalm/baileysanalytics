import { cn } from '@/lib/utils'

interface DotProps {
  // a tag's or platform's own color. a status sets a background class instead
  color?: string
  className?: string
}

// the one round mark for a tag, a platform or a status, so it is the same size everywhere.
// lib/layout.test.ts fails when a component draws its own
export const Dot = ({ color, className }: DotProps) => (
  <span
    className={cn('inline-block size-2 shrink-0 rounded-full', className)}
    style={color ? { backgroundColor: color } : undefined}
    aria-hidden
  />
)
