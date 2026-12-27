import { ArrowUpDown, ChevronDown, ChevronUp } from 'lucide-react'
import { cn } from '@/lib/utils'

export type SortOrder = 'asc' | 'desc'

export const ariaSort = (order: SortOrder | null) => (order === null ? undefined : order === 'asc' ? 'ascending' : 'descending')

interface SortButtonProps {
  // null while another column is sorted
  order: SortOrder | null
  // the icon stands on the inner side, so the label lines up with the column
  align?: 'left' | 'right'
  onClick: () => void
  children: React.ReactNode
}

// a sortable column's header
export const SortButton = ({ order, align = 'left', onClick, children }: SortButtonProps) => {
  const Icon = order === null ? ArrowUpDown : order === 'asc' ? ChevronUp : ChevronDown
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group/sort relative -mx-1 inline-flex cursor-pointer select-none items-center gap-1 rounded-sm px-1 py-0.5 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
        align === 'right' && 'flex-row-reverse',
      )}
    >
      {children}
      {/* an unsorted column shows its icon on hover and focus, beside the label so the column keeps its width */}
      <Icon
        className={cn(
          'size-3.5',
          order === null
            ? cn(
                'absolute opacity-0 transition-opacity group-hover/sort:opacity-100 group-focus-visible/sort:opacity-100',
                align === 'right' ? 'right-full' : 'left-full',
              )
            : 'text-primary',
        )}
        aria-hidden
      />
    </button>
  )
}
