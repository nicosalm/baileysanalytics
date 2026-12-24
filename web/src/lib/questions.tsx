import { TEXT_LINK } from '@/lib/site'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export interface Question {
  id: string
  question: string
  answer: ReactNode
}

export interface QuestionGroup {
  id: string
  title: string
  questions: readonly Question[]
}

const SettingsLink = ({ tab, children }: { tab: string; children: ReactNode }) => (
  <Link to={`/settings?tab=${tab}`} className={TEXT_LINK}>
    {children}
  </Link>
)

// every question we answer in public. Help shows them all, and the pricing section shows BILLING_QUESTION_IDS
export const QUESTION_GROUPS: readonly QuestionGroup[] = [
  {
    id: 'getting-started',
    title: 'Getting started',
    questions: [
      {
        id: 'how-do-i-connect-ownerrez',
        question: 'How do I connect OwnerRez?',
        answer: (
          <>
            <p>
              Open <SettingsLink tab="integrations">Integrations</SettingsLink> in Settings and click Connect. OwnerRez asks you to approve
              the connection, and then the import starts.
            </p>
            <p>You sign in on the OwnerRez site, so we never see your password.</p>
          </>
        ),
      },
      {
        id: 'how-long-does-the-first-sync-take',
        question: 'How long does the first import take?',
        answer: (
          <>
            <p>
              Usually 2 to 5 minutes. We import four years of past bookings and one year of future bookings. You can follow the progress on
              your dashboard.
            </p>
          </>
        ),
      },
      {
        id: 'is-my-data-updated-automatically',
        question: 'Is my data updated automatically?',
        answer: (
          <>
            <p>
              Yes. After the first import, OwnerRez sends us changes as they happen. Booking changes, cancellations, and property edits
              appear on your dashboard within seconds.
            </p>
          </>
        ),
      },
    ],
  },
  {
    id: 'data-and-syncing',
    title: 'Data and syncing',
    questions: [
      {
        id: 'no-data-is-showing-on-my-dashboard',
        question: 'Why is my dashboard empty?',
        answer: (
          <>
            <p>Check these three things:</p>
            <ul>
              <li>
                OwnerRez is connected in <SettingsLink tab="integrations">Integrations</SettingsLink>.
              </li>
              <li>The first import has finished.</li>
              <li>Your OwnerRez account has at least one property with a booking.</li>
            </ul>
            <p>
              If you still see nothing, click “Sync all data” in <SettingsLink tab="integrations">Integrations</SettingsLink>.
            </p>
          </>
        ),
      },
      {
        id: 'guest-contact-information-is-missing',
        question: 'Why are a guest’s contact details missing?',
        answer: (
          <>
            <p>
              We can only show what OwnerRez has. Check the guest in OwnerRez first. If the details are there, click “Sync all data” in{' '}
              <SettingsLink tab="integrations">Integrations</SettingsLink>.
            </p>
          </>
        ),
      },
      {
        id: 'what-data-is-synced-from-ownerrez',
        question: 'What do you import from OwnerRez?',
        answer: (
          <>
            <p>
              Properties, bookings, guests, tags, and the nights you block. The{' '}
              <Link to="/docs/ownerrez-data" className={TEXT_LINK}>
                data guide
              </Link>{' '}
              has the full list.
            </p>
          </>
        ),
      },
      {
        id: 'how-accurate-is-the-dashboard-data',
        question: 'How accurate is the dashboard data?',
        answer: (
          <>
            <p>Your bookings, guests, properties, and charges come directly from OwnerRez and update automatically.</p>
            <p>OwnerRez does not have your operating expenses, so you need to enter them yourself:</p>
            <ul>
              <li>
                Operating expenses (cleaning, maintenance, etc.) in <SettingsLink tab="expenses">Expenses</SettingsLink>
              </li>
            </ul>
            <p>
              OwnerRez gives us the platform fees you pay. It does not share the fees guests pay, so we estimate them and mark them
              "estimate". We use 8% for Vrbo. For Airbnb, we use 14.2% for bookings made before October 27, 2025, and 0% for later bookings.
              Your operating profit is only correct if you enter your operating expenses.
            </p>
          </>
        ),
      },
      {
        id: 'how-do-i-manually-sync-my-data',
        question: 'How do I sync my data myself?',
        answer: (
          <>
            <p>
              Open <SettingsLink tab="integrations">Integrations</SettingsLink> and click “Sync all data”. This imports your properties and
              bookings from OwnerRez again. You rarely need it, because updates are automatic.
            </p>
          </>
        ),
      },
    ],
  },
  {
    id: 'billing-and-subscription',
    title: 'Billing and subscription',
    questions: [
      {
        id: 'how-much-does-baileys-analytics-cost',
        question: 'How much does Baileys Analytics cost?',
        answer: (
          <>
            <p>
              Plans are priced by the number of properties you manage, billed monthly or yearly. See <Link to="/#pricing">pricing</Link> for
              current rates.
            </p>
          </>
        ),
      },
      {
        id: 'how-do-i-cancel-my-subscription',
        question: 'How do I cancel my subscription?',
        answer: (
          <>
            <p>
              Open <SettingsLink tab="billing">Billing</SettingsLink> and click “Manage in Stripe”, then cancel there. You keep access until
              the end of the period you paid for.
            </p>
          </>
        ),
      },
      {
        id: 'can-i-switch-between-monthly-and-yearly-billing',
        question: 'Can I switch between monthly and yearly billing?',
        answer: (
          <>
            <p>
              Yes. Open <SettingsLink tab="billing">Billing</SettingsLink> and choose Monthly or Yearly. The change starts at your next
              renewal.
            </p>
          </>
        ),
      },
      {
        id: 'do-you-offer-refunds',
        question: 'Do you offer refunds?',
        answer: (
          <>
            <p>No, payments are non-refundable. You can cancel at any time and keep access until your billing period ends.</p>
          </>
        ),
      },
      {
        id: 'what-if-i-add-or-remove-a-property',
        question: 'What happens if I add or remove a property?',
        answer: (
          <>
            <p>
              Your plan depends on how many active properties you have in OwnerRez. If that number moves you to another plan, the new price
              starts at your next renewal, and we email you before it happens.
            </p>
          </>
        ),
      },
      {
        id: 'are-there-usage-limits',
        question: 'Are there usage limits?',
        answer: (
          <>
            <p>
              There are no limits on bookings, guests, or exports. Your plan depends on how many active properties you have in OwnerRez.
            </p>
          </>
        ),
      },
    ],
  },
  {
    id: 'features',
    title: 'Features',
    questions: [
      {
        id: 'how-are-platform-fees-calculated',
        question: 'How are platform fees calculated?',
        answer: (
          <>
            <p>
              Booking platforms can charge a fee to you, to the guest, or to both. OwnerRez gives us the fee you pay. It does not share the
              fee the guest pays, so we estimate it.
            </p>

            {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a table that scrolls sideways has to be reachable by keyboard */}
            <section className="scroll-cue overflow-x-auto" aria-label="Platform fees" tabIndex={0}>
              <table className="min-w-[34rem]">
                <thead>
                  <tr>
                    <th>Platform</th>
                    <th>Fee you pay</th>
                    <th>Fee the guest pays</th>
                    <th>Source</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      Airbnb <span>(before October 27, 2025)</span>
                    </td>
                    <td>~3%</td>
                    <td>
                      ~14.2% <span>(estimate)</span>
                    </td>
                    <td>Your fee comes from OwnerRez. The guest fee is an estimate.</td>
                  </tr>
                  <tr>
                    <td>
                      Airbnb <span>(from October 27, 2025)</span>
                    </td>
                    <td>15.5%</td>
                    <td>0%</td>
                    <td>Your fee comes from OwnerRez. Guests pay no fee.</td>
                  </tr>
                  <tr>
                    <td>Vrbo</td>
                    <td>~8%</td>
                    <td>
                      ~8% <span>(estimate)</span>
                    </td>
                    <td>Your fee comes from OwnerRez. The guest fee is an estimate.</td>
                  </tr>
                  <tr>
                    <td>Booking.com</td>
                    <td>~15%</td>
                    <td>0%</td>
                    <td>Your fee comes from OwnerRez. Guests pay no fee.</td>
                  </tr>
                  <tr>
                    <td>Direct / Other</td>
                    <td>0%</td>
                    <td>0%</td>
                    <td>No platform involved</td>
                  </tr>
                </tbody>
              </table>
            </section>

            <p>
              Vrbo charges guests between 6% and 15%, depending on the booking. We use 8%. The savings we show for booking direct are your
              platform fee, the guest's fee, and credit card fees added together.
            </p>
          </>
        ),
      },
      {
        id: 'how-do-seasons-work',
        question: 'How do seasons work?',
        answer: (
          <>
            <p>
              A season is a range of dates that you name, such as “Summer” or “Ski season”. Create one in{' '}
              <SettingsLink tab="seasons">Seasons</SettingsLink>. You can then choose it above any dashboard and compare it with the same
              season in another year.
            </p>
          </>
        ),
      },
      {
        id: 'can-i-export-my-data',
        question: 'Can I export my data?',
        answer: (
          <>
            <p>
              Yes. The guest list, guest charges, and taxes each have an Export button that downloads a CSV file for the selected dates.
            </p>
          </>
        ),
      },
      {
        id: 'what-happens-if-i-disconnect-ownerrez',
        question: 'What happens if I disconnect OwnerRez?',
        answer: (
          <>
            <p>
              Your existing data stays, but new bookings will not appear until you connect again. We lose access to your OwnerRez account
              immediately.
            </p>
          </>
        ),
      },
    ],
  },
  {
    id: 'security-and-privacy',
    title: 'Security and privacy',
    questions: [
      {
        id: 'how-is-my-data-protected',
        question: 'How is my data protected?',
        answer: (
          <>
            <ul>
              <li>OwnerRez connection uses OAuth. Your OwnerRez password is never stored.</li>
              <li>All data is transferred over HTTPS.</li>
              <li>Data is hosted on Supabase (SOC 2 compliant).</li>
              <li>Row-level security isolates your data from other accounts.</li>
            </ul>
          </>
        ),
      },
      {
        id: 'how-do-i-delete-my-account',
        question: 'How do I delete my account?',
        answer: (
          <>
            <p>
              Open <SettingsLink tab="account">Account</SettingsLink> and click "Delete Account." This permanently removes all data, cancels
              your subscription, and revokes OwnerRez access.
            </p>
          </>
        ),
      },
      {
        id: 'where-is-my-data-stored',
        question: 'Where is my data stored?',
        answer: (
          <>
            <p>
              PostgreSQL on Supabase, hosted in the United States. See the
              <Link to="/privacy">Privacy Policy</Link> for details.
            </p>
          </>
        ),
      },
    ],
  },
]

const BILLING_QUESTION_IDS = [
  'how-do-i-cancel-my-subscription',
  'do-you-offer-refunds',
  'can-i-switch-between-monthly-and-yearly-billing',
  'what-if-i-add-or-remove-a-property',
]

export const BILLING_QUESTIONS = QUESTION_GROUPS.flatMap((group) => group.questions).filter(({ id }) => BILLING_QUESTION_IDS.includes(id))
