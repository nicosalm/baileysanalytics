import { FOOTER_GROUPS, SITE_COLUMN } from '@/lib/site'
import { cn } from '@/lib/utils'
import { SiteLink } from '@/components/site/SiteLink'
import { Wordmark } from '@/components/Wordmark'

const LINKS = FOOTER_GROUPS.filter(({ label }) => label !== 'Product').flatMap((group) => group.links)

export const Footer = () => (
  <footer className="mt-auto border-t border-border bg-background">
    <div className={cn(SITE_COLUMN, 'flex flex-col gap-4 py-5 text-sm md:flex-row md:items-center md:justify-between')}>
      <SiteLink to="/" className="flex shrink-0 items-center">
        <Wordmark className="w-40" />
      </SiteLink>
      <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {LINKS.map(({ label, to }) => (
          <SiteLink key={to} to={to} className="text-muted-foreground transition-colors hover:text-foreground">
            {label}
          </SiteLink>
        ))}
      </nav>
    </div>
  </footer>
)
