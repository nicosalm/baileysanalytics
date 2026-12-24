import { useState } from 'react'
import type { PacingProperty } from '@/hooks/use-api'
import { useModal } from '@/contexts/modal'
import { Pagination } from '@/components/Pagination'
import { PaceGap } from './PaceGap'
import { formatNights } from './summary'

const PAGE_SIZE = 10

export function PropertyPacingList({ properties }: { properties: PacingProperty[] }) {
  const { openModal } = useModal()
  const [page, setPage] = useState(1)
  const rows = properties.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <div>
      <h3 className="text-sm font-semibold">By property</h3>
      <ul className="mt-2 divide-y divide-border">
        {rows.map((p) => (
          <li key={p.propertyId}>
            <button
              type="button"
              onClick={() => openModal({ type: 'property', propertyId: p.propertyId, propertyName: p.propertyName })}
              className="flex w-full cursor-pointer items-baseline justify-between gap-4 py-2.5 text-left transition-colors hover:bg-muted/40"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{p.propertyName}</span>
                <span className="block text-xs text-muted-foreground tabular-nums">{formatNights(p.currentNights)} booked</span>
              </span>
              <span className="shrink-0">
                <PaceGap nights={p.currentNights} priorNights={p.priorNightsAtThisPoint} available={p.availableNights} />
              </span>
            </button>
          </li>
        ))}
      </ul>
      <Pagination
        currentPage={page}
        totalPages={Math.ceil(properties.length / PAGE_SIZE)}
        totalItems={properties.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />
    </div>
  )
}
