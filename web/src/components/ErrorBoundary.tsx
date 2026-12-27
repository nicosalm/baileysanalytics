import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { CARD, CARD_INSET, NOTICE_INSET } from '@/lib/layout'
import { SUPPORT_EMAIL, TEXT_LINK } from '@/lib/site'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { reportCaughtError } from '@/lib/error-tracking'

interface Props {
  children: ReactNode
  fallback?: ReactNode
  onError?: (error: Error, errorInfo: ErrorInfo) => void
  resetKeys?: Array<string | number>
  // a component tries again by itself after a while
  level: 'page' | 'section' | 'component'
}

interface State {
  hasError: boolean
  error: Error | null
  errorInfo: ErrorInfo | null
  errorCount: number
}

export class ErrorBoundary extends Component<Props, State> {
  private resetTimeoutId: ReturnType<typeof setTimeout> | null = null
  private previousResetKeys: Array<string | number> = []

  constructor(props: Props) {
    super(props)
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorCount: 0,
    }

    if (props.resetKeys) {
      this.previousResetKeys = props.resetKeys
    }
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return {
      hasError: true,
      error,
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const { onError } = this.props

    reportCaughtError(error, errorInfo)

    if (import.meta.env.DEV) {
      console.error('Error caught by ErrorBoundary:', error, errorInfo)
    }

    if (onError) {
      onError(error, errorInfo)
    }

    this.setState((prevState) => ({
      errorInfo,
      errorCount: prevState.errorCount + 1,
    }))

    if (this.props.level === 'component' && this.state.errorCount < 3) {
      this.resetTimeoutId = setTimeout(() => {
        this.resetErrorBoundary()
      }, 10000)
    }
  }

  componentDidUpdate(prevProps: Props) {
    const { resetKeys } = this.props
    const { hasError } = this.state

    if (hasError && resetKeys && prevProps.resetKeys) {
      const hasResetKeyChanged = resetKeys.some((key, idx) => key !== this.previousResetKeys[idx])

      if (hasResetKeyChanged) {
        this.resetErrorBoundary()
        this.previousResetKeys = resetKeys
      }
    }
  }

  componentWillUnmount() {
    if (this.resetTimeoutId) {
      clearTimeout(this.resetTimeoutId)
    }
  }

  resetErrorBoundary = () => {
    if (this.resetTimeoutId) {
      clearTimeout(this.resetTimeoutId)
      this.resetTimeoutId = null
    }

    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    })
  }

  render() {
    const { hasError, error, errorInfo } = this.state
    const { children, fallback, level } = this.props

    if (hasError && error) {
      if (fallback) return fallback

      if (level === 'page') {
        return (
          <div className="flex min-h-screen items-center justify-center bg-background p-4">
            <div className={cn('w-full max-w-md text-center', CARD, NOTICE_INSET)}>
              <AlertTriangle className="mx-auto mb-4 size-6 text-muted-foreground" aria-hidden />
              <h1 className="text-xl font-semibold text-foreground">This page didn't load</h1>
              <p className="mt-2 text-muted-foreground">
                Try again in a moment. If it keeps happening, email{' '}
                <a href={`mailto:${SUPPORT_EMAIL}`} className={TEXT_LINK}>
                  {SUPPORT_EMAIL}
                </a>
                .
              </p>
              {import.meta.env.DEV && (
                <details className="mt-6 text-left">
                  <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">Error details</summary>
                  <pre className="mt-2 overflow-auto rounded bg-muted p-3 text-xs">
                    {error.toString()}
                    {errorInfo?.componentStack}
                  </pre>
                </details>
              )}
              <div className="mt-6 flex justify-center gap-3">
                <Button variant="outline" onClick={() => (window.location.href = '/')}>
                  Go to the start page
                </Button>
                <Button onClick={() => window.location.reload()}>Try again</Button>
              </div>
            </div>
          </div>
        )
      }

      return (
        <div className={cn('flex flex-wrap items-center gap-x-4 gap-y-2', CARD, CARD_INSET)}>
          <AlertTriangle className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          <p className="font-medium">This part didn't load.</p>
          <Button variant="outline" size="sm" onClick={this.resetErrorBoundary}>
            Try again
          </Button>
        </div>
      )
    }

    return children
  }
}
