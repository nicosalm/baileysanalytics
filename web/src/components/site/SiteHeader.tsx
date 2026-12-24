import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Menu, Moon, Sun } from 'lucide-react'
import { useAuth } from '@/contexts/auth'
import { useTheme } from '@/contexts/theme'
import { hasAccount } from '@/lib/session'
import { HEADER_LINKS, SITE_COLUMN } from '@/lib/site'
import { cn } from '@/lib/utils'
import { Wordmark } from '@/components/Wordmark'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { SiteLink } from './SiteLink'

// the bar over every public page
export const SiteHeader = () => {
  const { state, logout } = useAuth()
  const { resolvedTheme, setTheme } = useTheme()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const isDark = resolvedTheme === 'dark'
  const closeMenu = () => setMenuOpen(false)

  const signedIn = hasAccount(state)
  const primary = signedIn ? { label: 'Dashboard', to: '/dashboard/overview' } : { label: 'Get started', to: '/signup' }

  const secondary = (className: string) =>
    signedIn ? (
      <Button variant="ghost" onClick={() => logout()} className={className}>
        Log out
      </Button>
    ) : (
      <Button asChild variant="ghost" className={className}>
        <SiteLink to="/login" onClick={closeMenu}>
          Log in
        </SiteLink>
      </Button>
    )

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur-sm">
      <div className={cn(SITE_COLUMN, 'flex h-14 items-center justify-between gap-4 md:h-16')}>
        <div className="flex items-center gap-8">
          <SiteLink to="/" className="flex items-center">
            <Wordmark className="w-46 md:w-54" />
          </SiteLink>
          <nav aria-label="Site" className="hidden items-center gap-1 md:flex">
            {HEADER_LINKS.map(({ label, to }) => {
              const current = pathname === to
              return (
                <SiteLink
                  key={to}
                  to={to}
                  aria-current={current ? 'page' : undefined}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                    current ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {label}
                </SiteLink>
              )
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1 md:gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            aria-label={isDark ? 'Use light theme' : 'Use dark theme'}
          >
            {isDark ? <Sun aria-hidden /> : <Moon aria-hidden />}
          </Button>
          {secondary('hidden md:inline-flex')}
          <Button asChild className="hidden md:inline-flex">
            <SiteLink to={primary.to}>{primary.label}</SiteLink>
          </Button>

          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="text-muted-foreground md:hidden" aria-label="Open menu">
                <Menu className="size-5" aria-hidden />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 gap-0 p-5 pt-12">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <nav aria-label="Site" className="flex flex-col">
                {HEADER_LINKS.map(({ label, to }) => (
                  <SiteLink
                    key={to}
                    to={to}
                    onClick={closeMenu}
                    className="rounded-md px-3 py-3 font-medium text-foreground hover:bg-muted"
                  >
                    {label}
                  </SiteLink>
                ))}
              </nav>
              <div className="mt-4 flex flex-col gap-2 border-t border-border pt-5">
                <Button asChild size="lg">
                  <SiteLink to={primary.to} onClick={closeMenu}>
                    {primary.label}
                  </SiteLink>
                </Button>
                {secondary('h-10')}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
