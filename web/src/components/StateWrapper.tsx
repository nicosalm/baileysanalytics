import type React from 'react'
import { cn } from '@/lib/utils'
import { AlertCircle, RefreshCw } from 'lucide-react'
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
  emptyIcon?: React.ReactNode
  onRetry?: () => void
  retryLabel?: string
  children: React.ReactNode
  className?: string
  minHeight?: number | string
  centered?: boolean
}

export const StateWrapper: React.FC<StateWrapperProps> = ({
  loading = false,
  error = null,
  empty = false,
  errorMessage,
  emptyMessage = 'No data available',
  emptySubMessage,
  emptyIcon,
  onRetry,
  retryLabel = 'Retry',
  children,
  className,
  minHeight = 200,
  centered = true,
}) => {
  const heightValue = typeof minHeight === 'number' ? `${minHeight}px` : minHeight

  const containerClasses = cn(centered && 'flex flex-col items-center justify-center px-6 text-center', className)

  if (loading) {
    return (
      <div className={containerClasses} style={{ minHeight: heightValue }}>
        <LoadingState />
      </div>
    )
  }

  if (error) {
    const errorMsg = errorMessage || (error instanceof Error ? error.message : String(error))

    return (
      <div className={containerClasses} style={{ minHeight: heightValue }}>
        <AlertCircle className="mb-3 size-6 text-muted-foreground" aria-hidden />
        <p className="text-foreground font-medium mb-1">Something went wrong</p>
        <p className="text-sm text-muted-foreground mb-4">{errorMsg}</p>
        {onRetry && (
          <Button onClick={onRetry}>
            <RefreshCw className="size-4" />
            {retryLabel}
          </Button>
        )}
      </div>
    )
  }

  if (empty) {
    return (
      <div className={containerClasses} style={{ minHeight: heightValue }}>
        {emptyIcon || <EmptyMark className="w-12 h-12 mb-2" />}
        <p className="text-sm font-medium text-muted-foreground">{emptyMessage}</p>
        {emptySubMessage && <p className="text-xs text-muted-foreground/70 mt-1">{emptySubMessage}</p>}
        {onRetry && (
          <Button onClick={onRetry} className="mt-4">
            <RefreshCw className="size-4" />
            {retryLabel}
          </Button>
        )}
      </div>
    )
  }

  return <>{children}</>
}
