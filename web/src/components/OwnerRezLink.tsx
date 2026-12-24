import { ExternalLink } from 'lucide-react'
import { cn } from '@/lib/utils'

type OwnerRezRecord = 'bookings' | 'inquiries' | 'properties'

interface OwnerRezLinkProps {
  record: OwnerRezRecord
  id: string | number
  // without the words it is an icon, for the end of a row
  withLabel?: boolean
}

// opens the same record in OwnerRez. it sits above a row's own click area
export const OwnerRezLink = ({ record, id, withLabel = false }: OwnerRezLinkProps) => (
  <a
    href={`https://app.ownerrez.com/${record}/${id}`}
    target="_blank"
    rel="noopener noreferrer"
    onClick={(e) => e.stopPropagation()}
    className={cn(
      'relative z-10 inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground',
      !withLabel && '-my-1.5 p-2',
    )}
    title={withLabel ? undefined : 'Open in OwnerRez'}
    aria-label={withLabel ? undefined : 'Open in OwnerRez'}
  >
    {withLabel && 'Open in OwnerRez'}
    <ExternalLink className="size-3.5" aria-hidden />
  </a>
)
