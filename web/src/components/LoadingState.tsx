import { cn } from '@/lib/utils'
import { Spinner } from './Spinner'

interface LoadingStateProps {
  // shown only when the wait needs explaining, such as confirming a payment
  message?: string
  fullScreen?: boolean
}

// it fades in after a moment, so a quick load doesn't flash a spinner
export const LoadingState = ({ message, fullScreen = false }: LoadingStateProps) => (
  <div
    role="status"
    className={cn(
      'flex animate-in flex-col items-center justify-center gap-3 fade-in fill-mode-both delay-150 duration-200',
      fullScreen ? 'h-dvh' : 'py-12',
    )}
  >
    <Spinner />
    {message ? <p className="text-sm text-muted-foreground">{message}</p> : <span className="sr-only">Loading</span>}
  </div>
)
