import { PAGE_COLUMN } from './layout'

// one column for the public pages, the same as the dashboards', so every edge lines up
export const SITE_COLUMN = PAGE_COLUMN
// a page opens on a pale harbor tint and closes on navy. `dark` gives everything on the navy its dark
// theme colors
export const SITE_OPENING = 'border-b border-border bg-tint'
export const SITE_NAVY = 'dark on-harbor bg-harbor text-foreground'
// the raised panel that holds a product picture or the plans
export const SITE_PANEL = 'rounded-xl border border-border bg-card shadow-float'
export const SITE_BAND = 'py-14 md:py-20'
export const SITE_BAND_SMALL = 'py-10 md:py-12'
// a heading beside its content; every split section shares these columns, so their edges line up
export const SITE_SPLIT = 'grid gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-14'
export const SITE_HEADING = 'text-3xl font-semibold tracking-tight text-foreground md:text-4xl'

export const SUPPORT_EMAIL = 'support@baileysanalytics.com'
export const STATUS_URL = 'https://status.baileysanalytics.com'
export const OWNERREZ_LISTING_URL = 'https://www.ownerrez.com/integrations'

export const TEXT_LINK = 'font-medium text-foreground underline underline-offset-4 decoration-foreground/40 hover:decoration-foreground'

interface SiteLink {
  label: string
  to: string
}

export const HEADER_LINKS: readonly SiteLink[] = [
  { label: 'Product', to: '/#tour' },
  { label: 'Pricing', to: '/#pricing' },
  { label: 'Help', to: '/help' },
]

export const FOOTER_GROUPS: readonly { label: string; links: readonly SiteLink[] }[] = [
  {
    label: 'Product',
    links: [
      { label: 'Features', to: '/#tour' },
      { label: 'Pricing', to: '/#pricing' },
      { label: 'Dashboard', to: '/dashboard/overview' },
      { label: 'GitHub', to: 'https://github.com/nicosalm/baileysanalytics' },
    ],
  },
  {
    label: 'Support',
    links: [
      { label: 'Help', to: '/help' },
      { label: 'Data guide', to: '/docs/ownerrez-data' },
      { label: 'Email support', to: `mailto:${SUPPORT_EMAIL}` },
      { label: 'System status', to: STATUS_URL },
    ],
  },
  {
    label: 'Legal',
    links: [
      { label: 'Terms', to: '/terms' },
      { label: 'Privacy', to: '/privacy' },
    ],
  },
]
