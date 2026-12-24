import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

// the one loading symbol: control size inside buttons and lines of text, area size for a card or page
export const Spinner = ({ size = 'area', className }: { size?: 'control' | 'area'; className?: string }) => (
  <Loader2 className={cn('animate-spin', size === 'control' ? 'size-4' : 'size-6 text-muted-foreground', className)} aria-hidden />
)
