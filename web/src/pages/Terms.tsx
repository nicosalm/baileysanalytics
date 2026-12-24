import { Link } from 'react-router-dom'
import { SUPPORT_EMAIL } from '@/lib/site'
import { DocsLayout, type DocsSection } from '@/components/DocsLayout'

const SECTIONS: readonly DocsSection[] = [
  {
    id: 'agreement',
    title: 'Agreement',
    content: (
      <p>
        These terms are an agreement between you and Baileys Analytics LLC ("we", "us"). By creating an account or using the service, you
        accept them. The service is for business use. You must be at least 18, and if you use it for a company, you must have the authority
        to accept these terms for it.
      </p>
    ),
  },
  {
    id: 'your-data',
    title: 'Your account and data',
    content: (
      <>
        <p>
          You own your data. You allow us to access, store, and process it, including the data in your OwnerRez account, to run and support
          the service. You confirm that you have the right to share it with us, including your guests' information. The{' '}
          <Link to="/privacy">Privacy policy</Link> explains how we handle it.
        </p>
        <p>Keep your login secure. You are responsible for what happens under your account.</p>
      </>
    ),
  },
  {
    id: 'payment',
    title: 'Payment, renewal, and cancellation',
    content: (
      <>
        <p>
          Your plan renews automatically every month or year, at the price shown at checkout, until you cancel. The price depends on how
          many active properties you have in OwnerRez. We email you before a renewal at a different price.
        </p>
        <p>
          You can cancel at any time in Settings under Billing, or by emailing us. You keep access until the end of the period you paid for.
          Payments are non-refundable, except where the law requires a refund.
        </p>
      </>
    ),
  },
  {
    id: 'acceptable-use',
    title: 'Acceptable use',
    content: (
      <p>
        We own the service, including its software, design, and name. Do not copy or resell it, use it to break the law, disrupt it, or try
        to access data that is not yours.
      </p>
    ),
  },
  {
    id: 'not-advice',
    title: 'Estimates, not advice',
    content: (
      <p>
        Reports can contain estimates and errors. They are for information only and are not tax, legal, or financial advice. Check a number
        before you rely on it.
      </p>
    ),
  },
  {
    id: 'no-warranty',
    title: 'No warranty',
    content: (
      <p>
        THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE", WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY,
        FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT. WE DO NOT PROMISE THAT IT WILL BE UNINTERRUPTED, ACCURATE, OR FREE OF
        ERRORS.
      </p>
    ),
  },
  {
    id: 'liability',
    title: 'Limit of liability',
    content: (
      <p>
        TO THE EXTENT THE LAW ALLOWS, WE ARE NOT LIABLE FOR INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR FOR LOST
        PROFITS, REVENUE, OR DATA. OUR TOTAL LIABILITY FOR ALL CLAIMS IS LIMITED TO WHAT YOU PAID US IN THE 12 MONTHS BEFORE THE CLAIM.
      </p>
    ),
  },
  {
    id: 'ending',
    title: 'Closing your account',
    content: (
      <p>
        You can delete your account at any time in Settings. Your access ends immediately. We can suspend or close an account that breaks
        these terms or is not paid for. The sections on payment, warranty, liability, and law still apply after an account closes.
      </p>
    ),
  },
  {
    id: 'changes',
    title: 'Changes, law, and contact',
    content: (
      <>
        <p>
          We can change these terms. We will email you before a significant change takes effect, and by using the service after that you
          accept it.
        </p>
        <p>
          Wisconsin law applies, without regard to its conflict of law rules. If part of these terms cannot be enforced, the rest still
          applies.
        </p>
        <p>
          Questions? Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>
      </>
    ),
  },
]

export const Terms = () => <DocsLayout title="Terms of service" summary="Effective January 1, 2027" sections={SECTIONS} />
