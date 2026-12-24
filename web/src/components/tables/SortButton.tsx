import { ArrowUpDown, ChevronDown, ChevronUp } from 'lucide-react'
import { cn } from '@/lib/utils'

export type SortOrder = 'asc' | 'desc'

export const ariaSort = (order: SortOrder | null) => (order === null ? undefined : order === 'asc' ? 'ascending' : 'descending')

// a sortable column's header. order is null while another column is sorted
export const SortButton = ({ order, onClick, children }: { order: SortOrder | null; onClick: () => void; children: React.ReactNode }) => {
  const Icon = order === null ? ArrowUpDown : order === 'asc' ? ChevronUp : ChevronDown
  return (
    <button
      type="button"
      onClick={onClick}
      className="group/sort relative -mx-1 inline-flex cursor-pointer select-none items-center gap-1 rounded-sm px-1 py-0.5 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
      {/* an unsorted column shows its icon on hover and focus, beside the label so the column keeps its width */}
      <Icon
        className={cn(
          'size-3.5',
          order === null
            ? 'absolute left-full opacity-0 transition-opacity group-hover/sort:opacity-100 group-focus-visible/sort:opacity-100'
            : 'text-primary',
        )}
        aria-hidden
      />
    </button>
  )
}
