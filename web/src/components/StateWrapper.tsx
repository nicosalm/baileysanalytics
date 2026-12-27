import type React from 'react'
import { cn } from '@/lib/utils'
import { AlertCircle } from 'lucide-react'
import { LoadingState } from './LoadingState'
import { Button } from '@/components/ui/button'
import { EmptyMark } from '@/components/EmptyMark'

export interface StateWrapperProps {
  loading?: boolean
  error?: string | Error | null
  empty?: boolean
  errorMessage?: string
  emptyMessage?: string
  emptySubMessage?: string
  onRetry?: () => void
  children: React.ReactNode
  className?: string
  minHeight?: number | string
}

export const StateWrapper: React.FC<StateWrapperProps> = ({
  loading = false,
  error = null,
  empty = false,
  errorMessage,
  emptyMessage = 'No data available',
  emptySubMessage,
  onRetry,
  children,
  className,
  minHeight = 200,
}) => {
  const heightValue = typeof minHeight === 'number' ? `${minHeight}px` : minHeight

  const containerClasses = cn('flex flex-col items-center justify-center px-6 text-center', className)

  if (loading) {
    return (
      <div className={containerClasses} style={{ minHeight: heightValue }}>
        <LoadingState />
      </div>
    )
  }

  if (error) {
    return (
      <div className={containerClasses} style={{ minHeight: heightValue }}>
        <AlertCircle className="mb-3 size-6 text-muted-foreground" aria-hidden />
        <p className="text-foreground font-medium mb-1">{errorMessage ?? "This page didn't load"}</p>
        <p className="text-sm text-muted-foreground mb-4">Try again in a moment.</p>
        {onRetry && <Button onClick={onRetry}>Try again</Button>}
      </div>
    )
  }

  if (empty) {
    return (
      <div className={containerClasses} style={{ minHeight: heightValue }}>
        <EmptyMark className="w-12 h-12 mb-2" />
        <p className="text-sm font-medium text-muted-foreground">{emptyMessage}</p>
        {emptySubMessage && <p className="text-xs text-muted-foreground/70 mt-1">{emptySubMessage}</p>}
      </div>
    )
  }

  return <>{children}</>
}
