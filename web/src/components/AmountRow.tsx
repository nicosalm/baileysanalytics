import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface AmountRowProps {
  label: ReactNode
  // who paid it, or what else the amount needs to be understood
  note?: string
  isTotal?: boolean
  children: ReactNode
}

// a line of a bill, for use in a <dl>. a total gets a rule above it
export const AmountRow = ({ label, note, isTotal = false, children }: AmountRowProps) => (
  <div className={cn('flex items-baseline justify-between gap-4 text-sm', isTotal && 'border-t border-border pt-3 font-semibold')}>
    <dt className={isTotal ? undefined : 'text-muted-foreground'}>
      {label}
      {note && <span className="block text-xs">{note}</span>}
    </dt>
    <dd className="text-right font-medium tabular-nums">{children}</dd>
  </div>
)
