import { CARD_HEADER, CARD_INSET } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { SITE_HEADING, SITE_PANEL, SITE_SPLIT, SUPPORT_EMAIL, TEXT_LINK } from '@/lib/site'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { TIERS, getTierMonthlyDollars, getTierYearlyDollars } from '@baileys/constants'
import { Button } from '@/components/ui/button'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { BILLING_CYCLES, DEFAULT_BILLING_CYCLE, type BillingCycle } from '@/lib/stripe'

export function PricingTable() {
  const [cycle, setCycle] = useState<BillingCycle>(DEFAULT_BILLING_CYCLE)
  const yearly = cycle === 'yearly'
  const tiers = TIERS.filter((t) => !t.contactSales)

  return (
    <div className={cn('items-start', SITE_SPLIT)}>
      <div>
        <h2 id="pricing-heading" className={SITE_HEADING}>
          Pricing
        </h2>
        <p className="mt-3 text-muted-foreground leading-relaxed">
          Every feature on every plan. Connect OwnerRez first and we'll match you to the plan for your active properties.
        </p>
        <ul className="mt-8 space-y-3">
          {TIERS[0].features.map((feature) => (
            <li key={feature} className="flex items-start gap-2.5 text-sm text-muted-foreground">
              <Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              {feature}
            </li>
          ))}
        </ul>
      </div>

      <div className={cn(SITE_PANEL, 'overflow-hidden')}>
        <div className={cn('flex items-center justify-between gap-4 border-b border-border', CARD_HEADER)}>
          <span className="text-sm text-muted-foreground">Billing</span>
          <SegmentedControl label="Billing cycle" size="default" value={cycle} onChange={setCycle} options={BILLING_CYCLES} />
        </div>

        <ul>
          {tiers.map((tier) => (
            <li key={tier.slug} className={cn('flex items-center justify-between gap-4 border-b border-border/60', CARD_HEADER)}>
              <div>
                <p className="font-medium text-foreground">{tier.name}</p>
                <p className="text-sm text-muted-foreground">{tier.tagline}</p>
              </div>
              <div className="text-right">
                <p className="text-foreground">
                  <span className="text-2xl font-semibold tabular-nums">${getTierMonthlyDollars(tier, yearly)}</span>
                  <span className="text-sm text-muted-foreground"> a month</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {yearly ? `$${getTierYearlyDollars(tier)} billed yearly` : 'Billed monthly'}
                </p>
              </div>
            </li>
          ))}
          <li className={cn('flex items-center justify-between gap-4', CARD_HEADER)}>
            <div>
              <p className="font-medium text-foreground">20 or more properties</p>
              <p className="text-sm text-muted-foreground">Custom pricing and onboarding</p>
            </div>
            <a href={`mailto:${SUPPORT_EMAIL}?subject=Pricing%20for%2020%2B%20properties`} className={cn(TEXT_LINK, 'text-sm')}>
              Contact us
            </a>
          </li>
        </ul>

        <div className={cn('border-t border-border', CARD_INSET)}>
          <Button asChild size="lg" className="w-full">
            <Link to="/signup">Get started</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
