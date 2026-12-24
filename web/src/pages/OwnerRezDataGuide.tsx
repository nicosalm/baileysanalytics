import { DocsLayout } from '@/components/DocsLayout'
import { usePageTitle } from '@/hooks/use-page-title'
import { Link } from 'react-router-dom'

const SLink = ({ tab, children }: { tab: string; children: React.ReactNode }) => (
  <Link to={`/settings?tab=${tab}`} className="text-primary underline underline-offset-4 hover:text-primary/80">
    {children}
  </Link>
)

export const OwnerRezDataGuide = () => {
  usePageTitle('Data guide')
  return (
    <DocsLayout>
      <article>
        <div className="mb-6">
          <h1 className="landing-serif text-3xl md:text-4xl font-semibold tracking-tight text-foreground mb-2">OwnerRez Data Guide</h1>
          <p className="text-muted-foreground text-sm">
            What we import from OwnerRez, how it updates, and what you need to enter yourself.
          </p>
        </div>

        {/* about this service */}
        <div className="mb-8 p-4 rounded-xl border border-border bg-muted/30">
          <p className="text-sm text-muted-foreground mb-2">
            Baileys Analytics shows the data in your OwnerRez account. When OwnerRez does not share a number, we estimate it.
          </p>
          <p className="text-sm text-muted-foreground">Estimated numbers are marked "estimate" on your dashboards.</p>
        </div>

        {/* what we sync */}
        <section className="mb-8">
          <h2 className="text-base font-semibold text-foreground mb-2">Synced data</h2>

          <p className="text-muted-foreground text-sm mb-4">We import this data from your OwnerRez account and update it automatically.</p>

          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-2">Properties</h3>
              <ul className="text-muted-foreground space-y-1 list-disc ml-6 text-sm">
                <li>Name, address, bedrooms, bathrooms, max guests</li>
                <li>GPS coordinates</li>
                <li>Active/inactive status</li>
                <li>Property tags</li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-foreground mb-2">Bookings</h3>
              <ul className="text-muted-foreground space-y-1 list-disc ml-6 text-sm">
                <li>Dates, guest count, and status</li>
                <li>Charge breakdowns and financial data</li>
                <li>Guest name, email, and phone</li>
                <li>Booking source (Airbnb, Vrbo, Direct, etc.)</li>
                <li>Platform reservation numbers</li>
                <li>Tags and line-item charges</li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-foreground mb-2">Guests</h3>
              <ul className="text-muted-foreground space-y-1 list-disc ml-6 text-sm">
                <li>Contact information and tags</li>
                <li>Booking history and repeat guest tracking</li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-foreground mb-2">Blocks</h3>
              <ul className="text-muted-foreground space-y-1 list-disc ml-6 text-sm">
                <li>Owner blocks and unavailable periods</li>
                <li>Block type, reason, and dates</li>
              </ul>
            </div>
          </div>
        </section>

        {/* initial sync */}
        <section className="mb-8">
          <h2 className="text-base font-semibold text-foreground mb-2">Initial sync</h2>

          <p className="text-muted-foreground text-sm mb-4">
            On first connection, the system imports 4 years of historical bookings and 1 year of future bookings. This typically takes 2 to
            5 minutes.
          </p>

          <p className="text-muted-foreground text-sm">After that, your data updates automatically.</p>
        </section>

        {/* real-time updates */}
        <section className="mb-8">
          <h2 className="text-base font-semibold text-foreground mb-2">Real-time updates</h2>

          <p className="text-muted-foreground text-sm mb-4">OwnerRez sends us changes as they happen. You do not need to do anything.</p>

          <h3 className="text-sm font-semibold text-foreground mb-2">Events that trigger automatic updates</h3>
          <ul className="text-muted-foreground space-y-1 list-disc ml-6 text-sm">
            <li>New bookings confirmed in OwnerRez</li>
            <li>Date changes and guest info edits</li>
            <li>Cancellations</li>
            <li>Property name, status, and tag changes</li>
            <li>Guest contact info updates</li>
          </ul>
        </section>

        {/* tagging */}
        <section id="tagging" className="mb-8 scroll-mt-20">
          <h2 className="text-base font-semibold text-foreground mb-2">Tagging</h2>

          <p className="text-muted-foreground text-sm mb-4">
            You create tags in OwnerRez, and we import them automatically. You can then filter every dashboard by tag.
          </p>

          <h3 className="text-sm font-semibold text-foreground mb-2">What you can tag</h3>
          <ul className="text-muted-foreground space-y-1 list-disc ml-6 text-sm mb-4">
            <li>Properties (e.g. waterfront, downtown, premium)</li>
            <li>Bookings (e.g. repeat guest, long stay, owner referral)</li>
            <li>Guests (carried through to their booking history)</li>
          </ul>

          <h3 className="text-sm font-semibold text-foreground mb-2">Useful ways to tag</h3>
          <ul className="text-muted-foreground space-y-1 list-disc ml-6 text-sm mb-4">
            <li>
              <strong className="text-foreground font-medium">By location.</strong> Group properties that share a market so you can compare
              neighborhoods or regions.
            </li>
            <li>
              <strong className="text-foreground font-medium">By tier.</strong> Separate premium and standard listings to see margin
              differences without averaging them out.
            </li>
            <li>
              <strong className="text-foreground font-medium">By guest type.</strong> Tag bookings as family, business, or repeat to spot
              which segments drive the most revenue.
            </li>
            <li>
              <strong className="text-foreground font-medium">By season or campaign.</strong> Tag bookings tied to a specific promotion to
              measure its impact directly.
            </li>
            <li>
              <strong className="text-foreground font-medium">By status.</strong> Flag properties under renovation or temporarily off-market
              so they do not skew portfolio averages.
            </li>
          </ul>

          <p className="text-muted-foreground text-sm">
            When you change a tag in OwnerRez, it updates here automatically, usually within seconds.
          </p>
        </section>

        {/* what we don't sync */}
        <section className="mb-8">
          <h2 className="text-base font-semibold text-foreground mb-2">Manual configuration</h2>
          <p className="text-muted-foreground text-sm mb-4">OwnerRez does not have this information, so you need to enter it yourself:</p>
          <ul className="text-muted-foreground space-y-1 list-disc ml-6 text-sm">
            <li>
              Operating expenses (cleaning, maintenance, etc.) in <SLink tab="expenses">Settings → Expenses</SLink>
            </li>
          </ul>
          <p className="text-muted-foreground text-sm mt-4">
            OwnerRez gives us the platform fees you pay. It does not share the fees guests pay, so we estimate them and mark them
            "estimate". We use 8% for Vrbo. For Airbnb, we use 14.2% for bookings made before October 27, 2025, and 0% for later bookings.
            Booking.com and direct bookings have no guest fee. Your operating profit is only correct if you enter your operating expenses.
          </p>
        </section>

        {/* troubleshooting */}
        <section className="mb-8">
          <h2 className="text-base font-semibold text-foreground mb-2">Troubleshooting</h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-1">No data showing</h3>
              <p className="text-muted-foreground text-sm">
                Check your connection status in <SLink tab="integrations">Settings → Integrations</SLink>. If disconnected, reconnect and
                allow the initial sync to complete.
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-foreground mb-1">Missing guest contact info</h3>
              <p className="text-muted-foreground text-sm">
                Guest contacts (email, phone) are synced as part of the standard guest sync. If a guest's contact info is missing, either
                they haven't provided it in OwnerRez, or their record predates your initial sync. Use "Sync all data" in{' '}
                <SLink tab="integrations">Settings → Integrations</SLink> to refresh.
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-foreground mb-1">Data appears outdated</h3>
              <p className="text-muted-foreground text-sm">
                Open <SLink tab="integrations">Settings → Integrations</SLink>. If automatic updates are not working, click "Sync all data."
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-foreground mb-1">Triggering a manual sync</h3>
              <p className="text-muted-foreground text-sm">
                You rarely need to do this, because updates are automatic. If something looks out of date, open{' '}
                <SLink tab="integrations">Settings → Integrations</SLink> and click "Sync all data" to re-import all properties and bookings
                from OwnerRez.
              </p>
            </div>
          </div>
        </section>

        {/* security */}
        <section className="mb-8">
          <h2 className="text-base font-semibold text-foreground mb-2">Security and privacy</h2>

          <ul className="text-muted-foreground space-y-1 list-disc ml-6 text-sm">
            <li>Connection uses OAuth. Your OwnerRez password is never stored.</li>
            <li>All data transfers are encrypted over HTTPS.</li>
            <li>Row-level security isolates your data from other accounts.</li>
            <li>We verify that every update really comes from OwnerRez.</li>
            <li>
              You can disconnect at any time from <SLink tab="integrations">Settings → Integrations</SLink>.
            </li>
          </ul>

          <div className="mt-6 pt-6 border-t">
            <p className="text-muted-foreground text-sm mb-2">
              Something missing, wrong, or unclear? Tell us. Feature requests and feedback shape what we build next.
            </p>
            <p className="text-muted-foreground text-sm">
              Email{' '}
              <a href="mailto:support@baileysanalytics.com" className="text-primary underline underline-offset-4 hover:text-primary/80">
                support@baileysanalytics.com
              </a>{' '}
              or visit the{' '}
              <Link to="/help" className="text-primary underline underline-offset-4 hover:text-primary/80">
                Help center
              </Link>
              .
            </p>
          </div>
        </section>
      </article>
    </DocsLayout>
  )
}
