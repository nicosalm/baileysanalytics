import React from 'react'
import { useHeldHeight } from '@/hooks/use-held-height'
import { CARD_FOOTER } from '@/lib/layout'
import { Pagination } from '@/components/Pagination'
import { EmptyMark } from '@/components/EmptyMark'
import { cn } from '@/lib/utils'
import { SortButton, ariaSort } from './SortButton'
import { tableStyles } from './table-styles'

export interface Column<T> {
  key: keyof T | string
  header: string
  width?: number
  align?: 'left' | 'right'
  render?: (item: T, index: number) => React.ReactNode
  sortable?: boolean
  // for a column whose value another cell shows on phones
  hideOnPhone?: boolean
}

interface DataTableProps<T> {
  data: T[]
  columns: Column<T>[]
  onRowClick?: (item: T, index: number) => void
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  // when set, the parent owns sorting and passes pre-sorted data
  onSort?: (column: string) => void
  getRowId?: (item: T) => string
  emptyMessage?: string
  // omit to render every row
  pageSize?: number
  // keeps the rows where one of these columns contains the text. the search field sits in the card's header
  search?: string
  searchKeys?: (keyof T)[]
  // render without the card frame when the table already sits inside a card
  bare?: boolean
}

const HIDE_ON_PHONE = 'hidden sm:table-cell'
const NO_KEYS: never[] = []

const compare = (a: unknown, b: unknown) => {
  if (a == null && b == null) return 0
  if (a == null) return 1
  if (b == null) return -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a).localeCompare(String(b))
}

const readPath = <T,>(item: T, key: string): unknown =>
  key.split('.').reduce<unknown>((obj, k) => (obj as Record<string, unknown> | undefined)?.[k], item)

// biome-ignore lint/suspicious/noExplicitAny: rows are arbitrary records keyed by column
export function DataTable<T extends Record<string, any>>({
  data,
  columns,
  onRowClick,
  sortBy,
  sortOrder = 'asc',
  onSort,
  getRowId,
  emptyMessage = 'No data',
  pageSize,
  search = '',
  searchKeys = NO_KEYS,
  bare = false,
}: DataTableProps<T>) {
  const [chosenPage, setPage] = React.useState(1)
  const [internalSort, setInternalSort] = React.useState({ by: sortBy, order: sortOrder })

  const activeSort = onSort ? { by: sortBy, order: sortOrder } : internalSort

  const rows = React.useMemo(() => {
    let result = data
    if (!onSort && activeSort.by) {
      const by = activeSort.by
      result = [...data].sort((a, b) => (activeSort.order === 'desc' ? -1 : 1) * compare(a[by], b[by]))
    }
    const needle = search.trim().toLowerCase()
    if (needle)
      result = result.filter((item) =>
        searchKeys.some((key) =>
          String(item[key] ?? '')
            .toLowerCase()
            .includes(needle),
        ),
      )
    return result
  }, [data, onSort, activeSort.by, activeSort.order, search, searchKeys])

  const totalPages = pageSize ? Math.max(1, Math.ceil(rows.length / pageSize)) : 1
  // a filter can leave fewer pages than the one that was open
  const page = Math.min(chosenPage, totalPages)
  const offset = pageSize ? (page - 1) * pageSize : 0
  const visible = pageSize ? rows.slice(offset, offset + pageSize) : rows

  const heldRef = useHeldHeight<HTMLDivElement>(page, totalPages > 1, rows.length)

  const handleSort = (column: Column<T>) => {
    if (!column.sortable) return
    const key = String(column.key)
    if (onSort) return onSort(key)
    setInternalSort((prev) => ({ by: key, order: prev.by === key && prev.order === 'desc' ? 'asc' : 'desc' }))
    setPage(1)
  }

  const cellValue = (item: T, column: Column<T>, index: number): React.ReactNode =>
    column.render ? column.render(item, index) : (readPath(item, String(column.key)) as React.ReactNode)

  return (
    <div className={bare ? undefined : tableStyles.card}>
      {visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <EmptyMark className="w-10 h-10 mb-2" />
          <p className="text-sm">{search.trim() && data.length > 0 ? `Nothing matches "${search.trim()}"` : emptyMessage}</p>
        </div>
      ) : (
        <div ref={heldRef} className="scroll-cue overflow-x-auto">
          <table className={tableStyles.table}>
            <thead>
              <tr className={tableStyles.headRow}>
                {columns.map((column) => {
                  const order = activeSort.by === column.key ? activeSort.order : null
                  return (
                    <th
                      key={String(column.key)}
                      className={cn(tableStyles.th, column.align === 'right' && 'text-right', column.hideOnPhone && HIDE_ON_PHONE)}
                      style={{ width: column.width }}
                      aria-sort={ariaSort(order)}
                    >
                      {column.sortable ? (
                        <SortButton order={order} align={column.align} onClick={() => handleSort(column)}>
                          {column.header}
                        </SortButton>
                      ) : (
                        column.header
                      )}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {visible.map((item, i) => {
                const index = offset + i
                const rowId = getRowId ? getRowId(item) : String(index)
                return (
                  <tr
                    key={rowId}
                    tabIndex={onRowClick ? 0 : undefined}
                    onClick={() => onRowClick?.(item, index)}
                    onKeyDown={(e) => {
                      if (onRowClick && e.key === 'Enter') onRowClick(item, index)
                    }}
                    className={cn(tableStyles.row, onRowClick && tableStyles.rowInteractive)}
                  >
                    {columns.map((column) => (
                      <td
                        key={String(column.key)}
                        className={cn(
                          tableStyles.td,
                          column.align === 'right' && 'text-right tabular-nums',
                          column.hideOnPhone && HIDE_ON_PHONE,
                        )}
                        style={{ width: column.width }}
                      >
                        {cellValue(item, column, index)}
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {pageSize && totalPages > 1 && (
        <div className={CARD_FOOTER}>
          <Pagination currentPage={page} totalPages={totalPages} totalItems={rows.length} pageSize={pageSize} onPageChange={setPage} />
        </div>
      )}
    </div>
  )
}
