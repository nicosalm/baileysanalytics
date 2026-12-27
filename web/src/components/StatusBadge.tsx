import { Badge } from '@/components/ui/badge'

const EXCEPTIONS: Record<string, { label: string; variant: 'danger' | 'warning' }> = {
  canceled: { label: 'Canceled', variant: 'danger' },
  cancelled: { label: 'Canceled', variant: 'danger' },
  pending: { label: 'Pending', variant: 'warning' },
}

// an ordinary booking has no badge
export const StatusBadge = ({ status }: { status?: string | null }) => {
  const exception = EXCEPTIONS[(status ?? '').toLowerCase()]
  return exception ? <Badge variant={exception.variant}>{exception.label}</Badge> : null
}
