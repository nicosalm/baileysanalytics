import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/auth'
import { Wordmark } from '@/components/Wordmark'
import { usePageTitle } from '@/hooks/use-page-title'

export const NotFound = () => {
  usePageTitle('Page not found')
  const { state } = useAuth()
  const isAuthenticated = state.status === 'authenticated'

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="max-w-sm text-center">
        <Link to="/" aria-label="Home" className="inline-block mb-8">
          <Wordmark form="mark" className="w-10" />
        </Link>
        <p className="text-sm font-medium text-muted-foreground tabular-nums">404</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-foreground">Page not found</h1>
        <p className="mt-3 text-sm text-muted-foreground">The link may be out of date, or the page has moved.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Button asChild>
            <Link to={isAuthenticated ? '/dashboard/overview' : '/'}>{isAuthenticated ? 'Go to dashboard' : 'Go to home page'}</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/help">Help</Link>
          </Button>
        </div>
      </div>
    </main>
  )
}
