import { WORDMARK_SHAPES } from '@/components/wordmark-shapes'
import { BRAND } from '@/constants'
import { cn } from '@/lib/utils'

interface WordmarkProps {
  // the whole name, "baileys" on its own, or just the b
  form?: keyof typeof WORDMARK_SHAPES
  // sets the width; the height follows
  className?: string
}

export const Wordmark = ({ form = 'full', className }: WordmarkProps) => {
  const { viewBox, path } = WORDMARK_SHAPES[form]
  return (
    <svg viewBox={viewBox} className={cn('h-auto shrink-0', className)} role="img" aria-label={BRAND.name}>
      <path d={path} style={{ fill: 'var(--logo-fg)' }} />
    </svg>
  )
}
