import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { PAGE_COLUMN } from '@/lib/layout'
import { useAuth } from '@/contexts/auth'
import { isDemoSession } from '@/lib/session'
import { Wordmark } from '@/components/Wordmark'
import { AccountMenu } from '@/components/AccountMenu'
import { CommandPalette } from '@/components/CommandPalette'
import { cn } from '@/lib/utils'

interface AppHeaderProps {
  // page controls rendered before the account menu
  children?: ReactNode
  // primary navigation, shown inline from md up
  nav?: ReactNode
  // trailing control after the account menu, such as the mobile menu button
  menu?: ReactNode
  // shown beside the wordmark; defaults to the company name
  title?: string
}

// the wordmark, then the customer's company
export const AppHeader = ({ children, nav, menu, title }: AppHeaderProps) => {
  const { state } = useAuth()
  const companyName = state.status === 'authenticated' ? state.user.companyName : null
  // a demo visitor's home is the public site, not a dashboard of their own
  const home = isDemoSession(state) ? '/' : '/dashboard/overview'
  const heading = title ?? companyName

  return (
    <header className="bg-background/80 backdrop-blur-sm border-b border-border sticky top-0 z-50">
      <div className={cn(PAGE_COLUMN, 'flex h-14 items-center justify-between gap-3 md:h-16')}>
        <Link to={home} className="flex min-w-0 items-center gap-2.5 sm:gap-3 md:shrink-0">
          {/* the company name and nav need the room below xl, so only the b is shown beside them */}
          {heading && <Wordmark form="mark" className="w-8 xl:hidden" />}
          <Wordmark form="short" className={cn('w-24', heading && 'hidden xl:block')} />
          {/* with inline nav the company name only fits from lg up */}
          {heading && (
            <div className={cn('min-w-0 border-l border-border pl-2.5 sm:pl-3', nav && 'md:hidden lg:block')}>
              <p className="truncate text-lg font-semibold leading-tight text-foreground sm:text-xl">{heading}</p>
            </div>
          )}
        </Link>
        {nav && <div className="hidden h-full min-w-0 flex-1 items-stretch md:flex md:ml-4 lg:ml-8">{nav}</div>}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <CommandPalette />
          {children}
          <AccountMenu />
          {menu}
        </div>
      </div>
    </header>
  )
}
