import { CARD, CARD_X } from '@/lib/layout'

// the outer cells keep the same inset as CARD_X
const CELL = 'px-4 py-2.5 sm:first:pl-6 sm:last:pr-6'

// shared by every data table so headers, rows, and density match across the app
export const tableStyles = {
  card: `${CARD} overflow-hidden`,
  toolbar: `flex items-center justify-between gap-3 border-b border-border py-3 ${CARD_X}`,
  table: 'min-w-full text-sm',
  headRow: 'border-b border-border',
  th: `${CELL} text-left text-xs font-medium text-muted-foreground whitespace-nowrap`,
  row: 'border-b border-border/60 last:border-0 transition-colors',
  rowInteractive: 'cursor-pointer hover:bg-muted/40 focus-visible:bg-muted/40 outline-none',
  td: `${CELL} text-foreground`,
  index: `${CELL} w-12 text-xs text-muted-foreground tabular-nums`,
} as const
