import { SUPPORT_EMAIL } from '@/lib/site'
import { DocsLayout, type DocsSection } from '@/components/DocsLayout'

const SECTIONS: readonly DocsSection[] = [
  {
    id: 'what-we-collect',
    title: 'What we collect',
    content: (
      <>
        <p>Baileys Analytics LLC ("we", "us") runs this service and collects:</p>
        <ul>
          <li>
            <strong>Your account.</strong> Email address and company name. If you sign in with Google or Microsoft, also the name and
            profile photo they send us, which we use only for your account.
          </li>
          <li>
            <strong>Your OwnerRez data.</strong> Properties, bookings, charges, quotes, inquiries, blocked dates, and guest records,
            including names and contact details.
          </li>
          <li>
            <strong>What you enter.</strong> Expenses, goals, and settings.
          </li>
          <li>
            <strong>Payments.</strong> Your subscription and payment history. Stripe handles your card, and we never see the full number.
          </li>
          <li>
            <strong>Use of the site.</strong> IP address, browser, device, pages visited, and errors. Your browser also stores your sign-in
            and display settings.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'how-we-use-it',
    title: 'How we use it',
    content: (
      <>
        <p>
          We use this information to run, secure, support, and improve the service, to bill you, to email you about your account, and to
          meet legal duties. Our staff may open your account to help you or to fix a problem. We may publish totals across all customers
          that do not identify you, your properties, or your guests.
        </p>
        <p>
          We do not sell personal information or use it for advertising. We do not track you across other websites or allow others to do so
          through ours, so our site does not respond to Do Not Track signals.
        </p>
      </>
    ),
  },
  {
    id: 'who-we-share-it-with',
    title: 'Who we share it with',
    content: (
      <ul>
        <li>
          Companies that run parts of the service for us: hosting, database, payments, email, site monitoring, and profile pictures. Our
          database is in the United States.
        </li>
        <li>Authorities, when the law requires it or to protect someone's rights or safety.</li>
        <li>A buyer, if the business is sold.</li>
      </ul>
    ),
  },
  {
    id: 'guests',
    title: "Your guests' information",
    content: (
      <p>
        We handle guest information on your behalf, to provide the service to you. If you are a guest, contact the host you booked with
        about your information.
      </p>
    ),
  },
  {
    id: 'how-long-we-keep-it',
    title: 'How long we keep it',
    content: (
      <p>
        We keep your data while you have an account, even if you disconnect OwnerRez. When you delete your account, we delete your data
        within 30 days, and backup copies expire after that. We keep payment records and a short record of the closed account, including
        your email address and company name, for legal and accounting purposes.
      </p>
    ),
  },
  {
    id: 'your-choices',
    title: 'Your choices',
    content: (
      <p>
        You can export reports, correct your details, and delete your account in the service. Correct booking and guest data in OwnerRez.
        You can also email us to ask for a copy of your personal information, or to have it corrected or deleted.
      </p>
    ),
  },
  {
    id: 'security',
    title: 'Security',
    content: (
      <p>
        We encrypt data in transit and at rest, and keep each customer's data separate. We never see your OwnerRez password. No system is
        completely secure.
      </p>
    ),
  },
  {
    id: 'changes',
    title: 'Changes and contact',
    content: (
      <p>
        We will email you before a significant change to this policy takes effect. Questions or requests? Email{' '}
        <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
      </p>
    ),
  },
]

export const Privacy = () => <DocsLayout title="Privacy policy" summary="Effective January 1, 2027" sections={SECTIONS} />
