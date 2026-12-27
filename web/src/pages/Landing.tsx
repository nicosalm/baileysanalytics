import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { TIERS, getTierMonthlyDollars } from '@baileys/constants'
import { useAuth } from '@/contexts/auth'
import { useToast } from '@/contexts/toast'
import { usePageTitle } from '@/hooks/use-page-title'
import { BILLING_QUESTIONS } from '@/lib/questions'
import { hasAccount, isDemoSession } from '@/lib/session'
import { OWNERREZ_LISTING_URL, SITE_BAND, SITE_COLUMN, SITE_HEADING, SITE_NAVY, SITE_OPENING, SITE_SPLIT, TEXT_LINK } from '@/lib/site'
import { cn } from '@/lib/utils'
import { OwnerRezLogo } from '@/components/OwnerRezLogo'
import { HeroPreview } from '@/components/landing/HeroPreview'
import { LandingLines } from '@/components/landing/LandingLines'
import { LandingStats } from '@/components/landing/LandingStats'
import { PricingTable } from '@/components/landing/PricingTable'
import { ProductTour } from '@/components/landing/ProductTour'
import { QuestionList } from '@/components/site/QuestionList'
import { SiteFooter } from '@/components/site/SiteFooter'
import { SiteHeader } from '@/components/site/SiteHeader'
import { SiteLink } from '@/components/site/SiteLink'
import { Button } from '@/components/ui/button'

const STEPS = [
  { title: 'Connect OwnerRez', body: 'You approve the connection on the OwnerRez site, so we never see your password.' },
  { title: 'Import your history', body: 'We import four years of bookings, properties, and guests. It usually takes a few minutes.' },
  { title: 'See your numbers', body: 'Your dashboards are ready, and new bookings appear on their own.' },
]

// content sits above the sweeping lines, and each section's ground below them
const COLUMN = cn(SITE_COLUMN, 'relative z-[2]')

export const Landing = () => {
  usePageTitle()
  const { state, signInAsDemo } = useAuth()
  const { addToast } = useToast()
  const navigate = useNavigate()
  const { hash } = useLocation()
  const [openingDemo, setOpeningDemo] = useState(false)

  // the page loads after the browser has already tried the hash, so links like /#pricing scroll here
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash])

  const openDemo = async () => {
    // an open demo picks up where it left off. a customer goes to their own dashboard, because starting
    // the demo would replace their session
    if (isDemoSession(state) || hasAccount(state)) {
      navigate('/dashboard/overview')
      return
    }
    setOpeningDemo(true)
    if (await signInAsDemo()) navigate('/dashboard/overview')
    else addToast('error', "The demo didn't open. Try again in a moment.")
    setOpeningDemo(false)
  }

  const callsToAction = !hasAccount(state) && (
    <div className="flex flex-wrap gap-3">
      <Button asChild size="lg">
        <SiteLink to="/signup">Get started</SiteLink>
      </Button>
      <Button variant="outline" size="lg" onClick={openDemo} loading={openingDemo} loadingText="Opening the demo">
        Try the demo
      </Button>
    </div>
  )

  return (
    <div className="flex min-h-screen flex-col bg-card">
      <SiteHeader />

      <main className="relative isolate overflow-x-clip">
        <LandingLines />

        <section className={SITE_OPENING}>
          <div className={cn(COLUMN, 'grid items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14', SITE_BAND)}>
            <div>
              <h1 className="text-5xl font-semibold leading-[1.05] tracking-tight text-balance text-foreground md:text-6xl">
                Know your real numbers.
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
                Baileys turns your OwnerRez bookings into revenue, profit, and occupancy for every property.
              </p>
              <div className="mt-8">{callsToAction}</div>
              <p className="mt-4 text-sm text-muted-foreground">From ${getTierMonthlyDollars(TIERS[0], false)} a month. Cancel anytime.</p>

              <div className="mt-10 max-w-xl border-t border-border pt-6">
                <OwnerRezLogo className="-my-2 -ml-1.5" />
                <p className="mt-3 text-muted-foreground">
                  <a href={OWNERREZ_LISTING_URL} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
                    Official OwnerRez integration
                  </a>
                  , built by OwnerRez users.
                </p>
              </div>
            </div>
            <HeroPreview onOpen={openDemo} opening={openingDemo} hasAccount={hasAccount(state)} />
          </div>
        </section>

        <LandingStats />

        <section id="tour" aria-labelledby="tour-heading" className="scroll-mt-16 border-b border-border">
          <div className={cn(COLUMN, SITE_BAND)}>
            <h2 id="tour-heading" className={cn(SITE_HEADING, 'mb-8')}>
              What you can see
            </h2>
            <ProductTour />
          </div>
        </section>

        <section aria-labelledby="setup-heading" className="border-b border-border bg-background">
          <div className={cn(COLUMN, SITE_BAND, SITE_SPLIT)}>
            <h2 id="setup-heading" className={SITE_HEADING}>
              Set up in a few minutes
            </h2>
            <ol className="grid gap-8 md:grid-cols-3">
              {STEPS.map(({ title, body }, i) => (
                <li key={title} className="border-t border-border pt-4">
                  <h3 className="font-semibold text-foreground">
                    {i + 1}. {title}
                  </h3>
                  <p className="mt-2 leading-relaxed text-muted-foreground">{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className={SITE_OPENING}>
          <figure className={cn(COLUMN, SITE_BAND)}>
            <blockquote className="max-w-4xl text-2xl font-medium leading-snug tracking-tight text-foreground md:text-3xl md:leading-snug">
              “OwnerRez is great at managing my properties and bookings. I needed a deeper analytics layer on top of it, so we built one.
              Now I check my numbers every morning.”
            </blockquote>
            <figcaption className="mt-6 text-muted-foreground">Jerry, co-creator and Door County host</figcaption>
          </figure>
        </section>

        <section id="pricing" aria-labelledby="pricing-heading" className="scroll-mt-16 bg-background">
          <div className={cn(COLUMN, SITE_BAND)}>
            <PricingTable />
            <div className={cn('mt-14 md:mt-20', SITE_SPLIT)}>
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">Questions about billing</h2>
              <div>
                <QuestionList questions={BILLING_QUESTIONS} />
                <p className="mt-6">
                  <SiteLink to="/help" className={TEXT_LINK}>
                    See all questions
                  </SiteLink>
                </p>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="start-heading" className={SITE_NAVY}>
          <div className={cn(COLUMN, SITE_BAND)}>
            <h2 id="start-heading" className={SITE_HEADING}>
              See your own numbers
            </h2>
            <p className="mt-3 mb-8 max-w-xl text-lg text-balance text-muted-foreground">
              Connect OwnerRez, and your dashboards are ready after the first import.
            </p>
            {callsToAction}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
