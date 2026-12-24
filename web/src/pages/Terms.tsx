import { Link } from 'react-router-dom'
import { DocsLayout, type DocsSection } from '@/components/DocsLayout'

const SECTIONS: readonly DocsSection[] = [
  {
    id: 'agreement-to-terms',
    title: '1. Agreement to terms',
    content: (
      <>
        <p>
          By accessing or using Baileys Analytics ("Service"), you agree to these Terms of Service ("Terms"). If you do not agree, you may
          not use the Service.
        </p>
      </>
    ),
  },
  {
    id: 'description-of-service',
    title: '2. Description of service',
    content: (
      <>
        <p>
          Baileys Analytics provides vacation rental analytics and reporting by connecting to your OwnerRez account. The Service includes
          dashboards, financial reporting, guest analytics, data visualization, and a REST API for programmatic data access.
        </p>
      </>
    ),
  },
  {
    id: 'account-registration',
    title: '3. Account registration',
    content: (
      <>
        <p>
          You must create an account and provide accurate, complete information. You are responsible for maintaining the confidentiality of
          your credentials and for all activity under your account.
        </p>
      </>
    ),
  },
  {
    id: 'ownerrez-connection',
    title: '4. OwnerRez connection',
    content: (
      <>
        <p>
          The Service requires an OwnerRez connection via OAuth. By connecting, you authorize Baileys Analytics to access and store your
          property, booking, and guest data for the purpose of providing analytics. This access can be revoked at any time in Settings.
        </p>
      </>
    ),
  },
  {
    id: 'data-usage-and-storage',
    title: '5. Data usage and storage',
    content: (
      <>
        <p>The following data is stored and processed to provide analytics:</p>
        <ul>
          <li>Property information and configurations</li>
          <li>Booking details, revenue, and guest information</li>
          <li>Financial transactions and platform fees</li>
        </ul>
        <p>
          Your data is isolated from other accounts via row-level security and is only accessible through your authenticated session or API
          token.
        </p>
      </>
    ),
  },
  {
    id: 'subscription-and-payment',
    title: '6. Subscription and payment',
    content: (
      <>
        <p>The Service is offered on a subscription basis:</p>
        <ul>
          <li>
            Prices are shown on our <Link to="/#pricing">pricing page</Link> and at checkout
          </li>
          <li>Subscriptions renew automatically unless canceled before the renewal date</li>
          <li>All payments are non-refundable</li>
        </ul>
        <p>Payments are processed through Stripe. Baileys Analytics does not store credit card information.</p>
      </>
    ),
  },
  {
    id: 'cancellation-policy',
    title: '7. Cancellation policy',
    content: (
      <>
        <p>You may cancel your subscription at any time through Settings or by contacting support.</p>
        <ul>
          <li>Cancellation takes effect at the end of the current billing period</li>
          <li>Access to the Service continues until your paid period ends</li>
          <li>Cancel via Settings → Billing or by emailing support@baileysanalytics.com</li>
        </ul>
      </>
    ),
  },
  {
    id: 'no-refunds',
    title: '8. No refunds',
    content: (
      <>
        <p>All payments are final and non-refundable.</p>
        <p>
          For billing errors or unauthorized charges, contact us within 60 days. We will investigate and respond within 5 business days.
          Legitimate billing errors will be corrected. Chargebacks initiated without contacting us first may result in account suspension.
        </p>
      </>
    ),
  },
  {
    id: 'acceptable-use',
    title: '9. Acceptable use',
    content: (
      <>
        <p>You agree not to:</p>
        <ul>
          <li>Use the Service for any unlawful purpose</li>
          <li>Attempt to gain unauthorized access to any part of the Service (see Section 15 for security research exceptions)</li>
          <li>Interfere with or disrupt the Service or its infrastructure</li>
          <li>Reverse engineer or attempt to extract the source code</li>
          <li>Resell or redistribute the Service without permission</li>
        </ul>
      </>
    ),
  },
  {
    id: 'intellectual-property',
    title: '10. Intellectual property',
    content: (
      <>
        <p>
          The Service, its content, features, and functionality are owned by Baileys Analytics and are protected by copyright, trademark,
          and other intellectual property laws. Your data remains your property.
        </p>
      </>
    ),
  },
  {
    id: 'data-accuracy-disclaimer',
    title: '11. Data accuracy disclaimer',
    content: (
      <>
        <div>
          <p>
            Baileys Analytics is an analytics and reporting tool. Financial reports are provided for informational purposes only. Consult
            qualified professionals for tax, legal, and financial advice. Baileys Analytics is not responsible for decisions made based on
            its reports.
          </p>
        </div>
      </>
    ),
  },
  {
    id: 'limitation-of-liability',
    title: '12. Limitation of liability',
    content: (
      <>
        <p>
          TO THE MAXIMUM EXTENT PERMITTED BY LAW, BAILEYS ANALYTICS SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL,
          CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING BUT NOT LIMITED TO LOSS OF PROFITS, DATA, USE, OR GOODWILL, ARISING OUT OF OR
          RELATED TO YOUR USE OF THE SERVICE.
        </p>
        <p>Total liability shall not exceed the amount paid to Baileys Analytics in the twelve months preceding the claim.</p>
      </>
    ),
  },
  {
    id: 'service-availability',
    title: '13. Service availability',
    content: (
      <>
        <p>
          Baileys Analytics strives for high availability but does not guarantee uninterrupted access. The Service may be temporarily
          unavailable due to maintenance, updates, or factors beyond our control.
        </p>
      </>
    ),
  },
  {
    id: 'termination',
    title: '14. Termination',
    content: (
      <>
        <p>
          You may terminate your account at any time. Baileys Analytics may suspend or terminate accounts that violate these Terms. Upon
          termination, your right to use the Service ceases immediately.
        </p>
      </>
    ),
  },
  {
    id: 'responsible-disclosure',
    title: '15. Responsible disclosure',
    content: (
      <>
        <p>
          Baileys Analytics welcomes good-faith security research. If you discover a vulnerability, please report it to{' '}
          <a href="mailto:support@baileysanalytics.com">support@baileysanalytics.com</a> with enough detail to reproduce the issue.
        </p>
        <p>When conducting research, you must:</p>
        <ul>
          <li>Only test against your own account and data</li>
          <li>Not access, modify, or delete another user's data</li>
          <li>Not degrade, disrupt, or deny service to other users</li>
          <li>Not publicly disclose the vulnerability before it has been resolved</li>
        </ul>
        <p>Baileys Analytics will not pursue legal action against researchers who follow these guidelines and act in good faith.</p>
      </>
    ),
  },
  {
    id: 'data-export-and-deletion',
    title: '16. Data export and deletion',
    content: (
      <>
        <p>
          You can export reports as CSV from the dashboard at any time. Deleting your account ends your access immediately, so export
          anything you want to keep first. Your data is then permanently deleted within 30 days unless retention is required by law.
        </p>
      </>
    ),
  },
  {
    id: 'changes-to-terms',
    title: '17. Changes to terms',
    content: (
      <>
        <p>
          Baileys Analytics reserves the right to modify these Terms at any time. Significant changes will be communicated via email or
          through the Service. Continued use after changes constitutes acceptance.
        </p>
      </>
    ),
  },
  {
    id: 'governing-law',
    title: '18. Governing law',
    content: (
      <>
        <p>
          These Terms are governed by the laws of the United States and the State of Wisconsin, without regard to conflict of law
          provisions.
        </p>
      </>
    ),
  },
  {
    id: 'contact',
    title: '19. Contact',
    content: (
      <>
        <p>
          For questions about these Terms, email <a href="mailto:support@baileysanalytics.com">support@baileysanalytics.com</a>.
        </p>
      </>
    ),
  },
]

export const Terms = () => <DocsLayout title="Terms of service" summary="Effective January 1, 2025" sections={SECTIONS} />
