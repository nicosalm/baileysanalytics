import { cn } from '@/lib/utils'

const OWNERREZ_URL = 'https://www.ownerrez.com/'

// the OwnerRez logo, linked to their site in a new tab so nobody loses their place in Baileys.
// their brand rules (ownerrez.com/brand) ask for the original colors, no effects, and at least
// 30px of height; the file has built-in clear space, so h-12 makes the letters themselves 30px tall
export const OwnerRezLogo = ({ className }: { className?: string }) => (
  <a
    href={OWNERREZ_URL}
    target="_blank"
    rel="noopener noreferrer"
    aria-label="OwnerRez website (opens in a new tab)"
    className={cn('inline-flex rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50', className)}
  >
    <picture>
      <source srcSet="/logos/ownerrez-wide.avif" type="image/avif" />
      <img src="/logos/ownerrez-wide.png" alt="OwnerRez" className="h-12 w-auto" />
    </picture>
  </a>
)
