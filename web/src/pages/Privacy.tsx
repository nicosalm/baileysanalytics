import { DocsLayout, type DocsSection } from '@/components/DocsLayout'

const SECTIONS: readonly DocsSection[] = [
  {
    id: 'introduction',
    title: 'Introduction',
    content: (
      <>
        <p>
          This Privacy Policy describes how Baileys Analytics collects, uses, shares, and protects your information when you use the
          Service.
        </p>
      </>
    ),
  },
  {
    id: 'information-we-collect',
    title: '1. Information we collect',
    content: (
      <>
        <h3>Account Information</h3>
        <p>When you create an account, we collect:</p>
        <ul>
          <li>Email address</li>
          <li>Payment information (processed through Stripe; card numbers are never stored by Baileys Analytics)</li>
        </ul>

        <h3>OwnerRez Data</h3>
        <p>When you connect your OwnerRez account, we access and store:</p>
        <ul>
          <li>Property details (names, addresses, configurations)</li>
          <li>Booking information (dates, amounts, platforms)</li>
          <li>Guest information (names, and if available: email addresses, phone numbers)</li>
          <li>Financial data (revenue, fees)</li>
        </ul>

        <h3>Usage Data</h3>
        <p>We automatically collect:</p>
        <ul>
          <li>Log data (IP address, browser type, pages visited)</li>
          <li>Device information (operating system, device type)</li>
          <li>Authentication cookies and preference cookies</li>
          <li>Aggregated feature usage patterns</li>
        </ul>
      </>
    ),
  },
  {
    id: 'how-we-use-your-information',
    title: '2. How we use your information',
    content: (
      <>
        <p>Your information is used to:</p>
        <ul>
          <li>Provide and maintain the analytics service</li>
          <li>Generate reports, dashboards, and insights</li>
          <li>Send service-related communications</li>
          <li>Process payments and manage subscriptions</li>
          <li>Improve the Service and develop new features</li>
          <li>Provide customer support</li>
          <li>Detect and prevent fraud or abuse</li>
        </ul>
      </>
    ),
  },
  {
    id: 'data-storage-and-security',
    title: '3. Data storage and security',
    content: (
      <>
        <p>Data is stored on Supabase infrastructure in the United States. Security measures include:</p>
        <ul>
          <li>Encryption in transit (HTTPS) and at rest</li>
          <li>Row-level security isolating each account's data</li>
          <li>OAuth for OwnerRez connections (your OwnerRez password is never stored)</li>
          <li>Regular automated backups</li>
        </ul>
        <p>
          No method of transmission over the Internet is completely secure. Baileys Analytics takes reasonable measures to protect your data
          but cannot guarantee absolute security.
        </p>
      </>
    ),
  },
  {
    id: 'information-sharing',
    title: '4. Information sharing',
    content: (
      <>
        <p>Baileys Analytics does not sell, trade, or rent your personal information. Information may be shared only in these cases:</p>
        <ul>
          <li>With service providers that help operate the Service (Stripe for payments, Supabase for hosting)</li>
          <li>When required by law, subpoena, or legal process</li>
          <li>To protect the rights, property, or safety of Baileys Analytics, its users, or the public</li>
          <li>In connection with a merger, acquisition, or sale of assets</li>
        </ul>
        <p>Your OwnerRez data and analytics are never shared with other users or third parties.</p>
      </>
    ),
  },
  {
    id: 'your-rights',
    title: '5. Your rights',
    content: (
      <>
        <h3>Access and Export</h3>
        <p>You can access your data at any time in the dashboard and export it as CSV.</p>

        <h3>Correction</h3>
        <p>Account information can be updated in Settings. Property and booking data syncs from OwnerRez and should be corrected there.</p>

        <h3>Deletion</h3>
        <p>
          You can delete your account and all associated data from Settings → Account. Data is removed within 30 days unless retention is
          required by law.
        </p>

        <h3>Communications</h3>
        <p>
          Promotional emails can be opted out of via the unsubscribe link. Service-related communications (billing, security) cannot be
          opted out of while an account is active.
        </p>
      </>
    ),
  },
  {
    id: 'cookies',
    title: '6. Cookies',
    content: (
      <>
        <p>Cookies are used to:</p>
        <ul>
          <li>Maintain authentication sessions</li>
          <li>Store user preferences</li>
          <li>Collect usage analytics</li>
        </ul>
        <p>Cookies can be controlled through browser settings. Disabling them may limit functionality.</p>
      </>
    ),
  },
  {
    id: 'third-party-services',
    title: '7. Third-Party services',
    content: (
      <>
        <p>The Service integrates with:</p>
        <ul>
          <li>OwnerRez for property and booking data (under your authorization)</li>
          <li>Stripe for payment processing</li>
          <li>Supabase for database hosting and authentication</li>
        </ul>
        <p>Each provider operates under its own privacy policy.</p>
      </>
    ),
  },
  {
    id: 'data-retention',
    title: '8. Data retention',
    content: (
      <>
        <p>Data is retained for the duration of an active account. After account deletion:</p>
        <ul>
          <li>Account data is deleted within 30 days</li>
          <li>Backups may persist for up to 90 days</li>
          <li>Aggregated, anonymized data may be retained indefinitely</li>
          <li>Data required by law may be retained as legally required</li>
        </ul>
      </>
    ),
  },
  {
    id: 'california-privacy-rights',
    title: '9. California privacy rights',
    content: (
      <>
        <p>California residents have additional rights under the CCPA:</p>
        <ul>
          <li>Right to know what personal information is collected</li>
          <li>Right to request deletion of personal information</li>
          <li>Right to opt out of sale of personal information (Baileys Analytics does not sell personal information)</li>
          <li>Right to non-discrimination for exercising these rights</li>
        </ul>
      </>
    ),
  },
  {
    id: 'childrens-privacy',
    title: "10. Children's privacy",
    content: (
      <>
        <p>
          The Service is not intended for users under 13. Baileys Analytics does not knowingly collect information from children under 13.
          If such information is discovered, it will be deleted promptly.
        </p>
      </>
    ),
  },
  {
    id: 'changes-to-this-policy',
    title: '11. Changes to this policy',
    content: (
      <>
        <p>
          This Privacy Policy may be updated from time to time. Material changes will be communicated via email or through the Service.
          Continued use after changes constitutes acceptance.
        </p>
      </>
    ),
  },
  {
    id: 'contact',
    title: '12. Contact',
    content: (
      <>
        <p>
          For questions about this Privacy Policy, email <a href="mailto:support@baileysanalytics.com">support@baileysanalytics.com</a>.
        </p>
      </>
    ),
  },
]

export const Privacy = () => <DocsLayout title="Privacy policy" summary="Effective January 1, 2025" sections={SECTIONS} />
