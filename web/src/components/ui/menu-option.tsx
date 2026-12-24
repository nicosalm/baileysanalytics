import type * as React from 'react'
import { Check } from 'lucide-react'
import { menuStyles } from '@/components/ui/menu-styles'
import { cn } from '@/lib/utils'

interface MenuOptionProps extends Omit<React.ComponentProps<'button'>, 'children'> {
  label: string
  // what the choice stands for, such as the dates of a period
  detail?: string
  isSelected?: boolean
}

// one row of a menu where a single choice holds
export const MenuOption = ({ label, detail, isSelected = false, className, ...props }: MenuOptionProps) => (
  <button type="button" aria-pressed={isSelected} className={cn(menuStyles.item, isSelected && 'font-medium', className)} {...props}>
    <span className="truncate">{label}</span>
    {detail && <span className="ml-auto shrink-0 text-xs font-normal text-muted-foreground tabular-nums">{detail}</span>}
    <Check className={cn('size-4 text-primary', !detail && 'ml-auto', !isSelected && 'invisible')} aria-hidden />
  </button>
)
