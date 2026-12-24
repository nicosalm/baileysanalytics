import { cn } from '@/lib/utils'
import { describeGap, paceTone, type PaceTone } from './summary'

const TONE_CLASS: Record<PaceTone, string> = {
  ahead: 'text-success-fg',
  behind: 'text-danger-fg',
  neutral: 'text-muted-foreground',
}

export function PaceGap({ nights, priorNights, available }: { nights: number; priorNights: number; available: number }) {
  return (
    <span className={cn('text-sm tabular-nums', TONE_CLASS[paceTone(nights, priorNights, available)])}>
      {describeGap(nights, priorNights)}
    </span>
  )
}
