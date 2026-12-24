import { Dot } from '@/components/Dot'
import { useStatus } from '@/hooks/use-status'
import { FOOTER_GROUPS, SITE_COLUMN, STATUS_URL } from '@/lib/site'
import { cn } from '@/lib/utils'
import { SiteLink } from '@/components/site/SiteLink'
import { Wordmark } from '@/components/Wordmark'

const StatusIndicator = () => {
  const status = useStatus()

  const config = {
    operational: { color: 'bg-success', text: 'All systems operational' },
    issues: { color: 'bg-danger', text: 'System issues detected' },
    unavailable: { color: 'bg-muted-foreground', text: 'Status unavailable' },
  }[status]

  return (
    <a
      href={STATUS_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
    >
      <Dot className={cn(config.color, status === 'operational' && 'status-pulse')} />
      {config.text}
    </a>
  )
}

// the dashboards already show the status and link to themselves
const APP_LINKS = FOOTER_GROUPS.flatMap((group) => group.links).filter(({ to }) => !to.startsWith('/dashboard') && to !== STATUS_URL)

export const Footer = () => (
  <footer className="mt-auto border-t border-border bg-background">
    <div className={cn(SITE_COLUMN, 'flex flex-col gap-4 py-5 text-sm md:flex-row md:items-center md:justify-between')}>
      <SiteLink to="/" className="flex shrink-0 items-center">
        <Wordmark className="w-40" />
      </SiteLink>
      <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {APP_LINKS.map(({ label, to }) => (
          <SiteLink key={to} to={to} className="text-muted-foreground transition-colors hover:text-foreground">
            {label}
          </SiteLink>
        ))}
        <StatusIndicator />
      </nav>
    </div>
  </footer>
)
