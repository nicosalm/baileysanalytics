import { BRAND } from '@/constants'
import { FOOTER_GROUPS, SITE_BAND_SMALL, SITE_COLUMN, SITE_NAVY } from '@/lib/site'
import { cn } from '@/lib/utils'
import { Wordmark } from '@/components/Wordmark'
import { SiteLink } from './SiteLink'

// the public pages' footer; the app's is components/Footer.tsx, drawn from the same links
export const SiteFooter = () => (
  <footer className={cn(SITE_NAVY, 'bg-harbor-deep')}>
    <div className={cn(SITE_COLUMN, SITE_BAND_SMALL, 'grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-14')}>
      <div>
        <SiteLink to="/" className="inline-flex">
          <Wordmark className="w-40" />
        </SiteLink>
        <p className="mt-3 text-sm text-muted-foreground">{BRAND.tagline}</p>
      </div>
      <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3">
        {FOOTER_GROUPS.map(({ label, links }) => (
          <div key={label}>
            <h2 className="text-sm font-semibold text-foreground">{label}</h2>
            <ul className="mt-3 space-y-2.5">
              {links.map((link) => (
                <li key={link.to}>
                  <SiteLink to={link.to} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                    {link.label}
                  </SiteLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </div>
    <div className="border-t border-border">
      <p className={cn(SITE_COLUMN, 'py-5 text-xs text-muted-foreground')}>
        &copy; {new Date().getFullYear()} {BRAND.name}. Made with 🧀 in Wisconsin.
      </p>
    </div>
  </footer>
)
