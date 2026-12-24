import { Link } from 'react-router-dom'
import { SUPPORT_EMAIL } from '@/lib/site'
import { DocsLayout, type DocsSection } from '@/components/DocsLayout'

const SettingsLink = ({ tab, children }: { tab: string; children: React.ReactNode }) => <Link to={`/settings?tab=${tab}`}>{children}</Link>

const SECTIONS: readonly DocsSection[] = [
  {
    id: 'about',
    title: 'About your data',
    content: (
      <>
        <p>Baileys Analytics shows the data in your OwnerRez account. When OwnerRez does not share a number, we estimate it.</p>
        <p>Estimated numbers are marked "estimate" on your dashboards.</p>
      </>
    ),
  },
  {
    id: 'synced-data',
    title: 'What we import',
    content: (
      <>
        <p>We import this data from your OwnerRez account and update it automatically.</p>
        <h3>Properties</h3>
        <ul>
          <li>Name, address, bedrooms, bathrooms, and maximum guests</li>
          <li>Location</li>
          <li>Whether the property is active</li>
          <li>Property tags</li>
        </ul>
        <h3>Bookings</h3>
        <ul>
          <li>Dates, guest count, and status</li>
          <li>Charges, fees, and taxes</li>
          <li>Guest name, email, and phone</li>
          <li>Booking source (Airbnb, Vrbo, Direct, etc.)</li>
          <li>Platform reservation numbers</li>
          <li>Tags</li>
        </ul>
        <h3>Guests</h3>
        <ul>
          <li>Contact information and tags</li>
          <li>Booking history and repeat guest tracking</li>
        </ul>
        <h3>Blocks</h3>
        <ul>
          <li>Owner blocks and unavailable periods</li>
          <li>Block type, reason, and dates</li>
        </ul>
      </>
    ),
  },
  {
    id: 'initial-sync',
    title: 'The first import',
    content: (
      <>
        <p>
          When you first connect, we import four years of past bookings and one year of future bookings. This usually takes 2 to 5 minutes.
        </p>

        <p>After that, your data updates automatically.</p>
      </>
    ),
  },
  {
    id: 'real-time-updates',
    title: 'Automatic updates',
    content: (
      <>
        <p>OwnerRez sends us changes as they happen. You do not need to do anything.</p>

        <h3>What updates automatically</h3>
        <ul>
          <li>New bookings</li>
          <li>Changes to dates and guest details</li>
          <li>Cancellations</li>
          <li>Changes to a property's name, status, and tags</li>
          <li>Changes to a guest's contact details</li>
        </ul>
      </>
    ),
  },
  {
    id: 'tagging',
    title: 'Tags',
    content: (
      <>
        <p>You create tags in OwnerRez, and we import them automatically. You can then filter every dashboard by tag.</p>

        <h3>What you can tag</h3>
        <ul>
          <li>Properties (e.g. waterfront, downtown, premium)</li>
          <li>Bookings (e.g. repeat guest, long stay, owner referral)</li>
          <li>Guests (carried through to their booking history)</li>
        </ul>

        <h3>Useful ways to tag</h3>
        <ul>
          <li>
            <strong>By location.</strong> Group properties that share a market so you can compare neighborhoods or regions.
          </li>
          <li>
            <strong>By tier.</strong> Separate premium and standard listings to see margin differences without averaging them out.
          </li>
          <li>
            <strong>By guest type.</strong> Tag bookings as family, business, or repeat to spot which segments drive the most revenue.
          </li>
          <li>
            <strong>By season or campaign.</strong> Tag bookings tied to a specific promotion to measure its impact directly.
          </li>
          <li>
            <strong>By status.</strong> Flag properties under renovation or temporarily off-market so they do not skew portfolio averages.
          </li>
        </ul>

        <p>When you change a tag in OwnerRez, it updates here automatically, usually within seconds.</p>
      </>
    ),
  },
  {
    id: 'manual-configuration',
    title: 'What you enter yourself',
    content: (
      <>
        <p>OwnerRez does not have this information, so you need to enter it yourself:</p>
        <ul>
          <li>
            Operating expenses (cleaning, maintenance, etc.) in <SettingsLink tab="expenses">Expenses</SettingsLink>
          </li>
        </ul>
        <p>
          OwnerRez gives us the platform fees you pay. It does not share the fees guests pay, so we estimate them and mark them "estimate".
          We use 8% for Vrbo. For Airbnb, we use 14.2% for bookings made before October 27, 2025, and 0% for later bookings. Booking.com and
          direct bookings have no guest fee. Your operating profit is only correct if you enter your operating expenses.
        </p>
      </>
    ),
  },
  {
    id: 'troubleshooting',
    title: 'Troubleshooting',
    content: (
      <>
        <h3>Your dashboard is empty</h3>
        <p>
          Check your connection status in <SettingsLink tab="integrations">Integrations</SettingsLink>. If disconnected, reconnect and allow
          the initial sync to complete.
        </p>
        <h3>A guest's contact details are missing</h3>
        <p>
          Guest contacts (email, phone) are synced as part of the standard guest sync. If a guest's contact info is missing, either they
          haven't provided it in OwnerRez, or their record predates your initial sync. Use "Sync all data" in{' '}
          <SettingsLink tab="integrations">Integrations</SettingsLink> to refresh.
        </p>
        <h3>Your data looks out of date</h3>
        <p>
          Open <SettingsLink tab="integrations">Integrations</SettingsLink>. If automatic updates are not working, click "Sync all data."
        </p>
        <h3>How to sync your data yourself</h3>
        <p>
          You rarely need to do this, because updates are automatic. If something looks out of date, open{' '}
          <SettingsLink tab="integrations">Integrations</SettingsLink> and click "Sync all data" to re-import all properties and bookings
          from OwnerRez.
        </p>
      </>
    ),
  },
  {
    id: 'security-and-privacy',
    title: 'Security and privacy',
    content: (
      <>
        <ul>
          <li>Connection uses OAuth. Your OwnerRez password is never stored.</li>
          <li>All data transfers are encrypted over HTTPS.</li>
          <li>Row-level security isolates your data from other accounts.</li>
          <li>We verify that every update really comes from OwnerRez.</li>
          <li>
            You can disconnect at any time from <SettingsLink tab="integrations">Integrations</SettingsLink>.
          </li>
        </ul>
        <p>Something missing, wrong, or unclear? Tell us. Feature requests and feedback shape what we build next.</p>
        <p>
          Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> or visit the <Link to="/help">Help center</Link>.
        </p>
      </>
    ),
  },
]

export const OwnerRezDataGuide = () => (
  <DocsLayout
    title="Data guide"
    summary="What we import from OwnerRez, how it updates, and what you need to enter yourself."
    sections={SECTIONS}
  />
)
