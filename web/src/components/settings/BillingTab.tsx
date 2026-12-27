import { useState, useEffect } from 'react'
import { CalendarClock, ExternalLink, TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react'
import { SUPPORT_EMAIL } from '@/lib/site'
import { LoadingState } from '@/components/LoadingState'
import { BILLING_CYCLES, billingClient, type BillingCycle, type SubscriptionInfo, type TierStatus } from '@/lib/stripe'
import { describeUpcomingChange, type UpcomingChange } from '@/lib/billing-copy'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { PlanStep } from '@/components/onboarding/PlanStep'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/contexts/toast'
import { formatDateDisplay, formatCurrency } from '@baileys/utils'
import { getTierBySlug } from '@baileys/constants'
import { SettingsSection, SettingsRow } from './SettingsSection'

// customers from before the tier launch have no tier slug and stay on their original
// flat stripe price until ops migrates them (see LEGACY_MIGRATION_TARGET_DATE in
// packages/constants/src/tiers.ts). the same branch covers the window after signup
// before the tier column is backfilled.
const resolvePlanDisplay = (subscription: SubscriptionInfo) => {
  const isYearly = subscription.billing_cycle === 'yearly'
  const tier = subscription.tier ? getTierBySlug(subscription.tier) : undefined

  const monthlyDollars = subscription.unit_amount != null ? Math.round(subscription.unit_amount / 100 / (isYearly ? 12 : 1)) : null
  const totalCharge = subscription.unit_amount != null ? Math.round(subscription.unit_amount / 100) : null

  return { planName: tier?.name ?? 'Baileys Analytics', isLegacy: !tier, monthlyDollars, totalCharge, isYearly }
}

const UPCOMING_ICON: Record<UpcomingChange['kind'], LucideIcon> = {
  up: TrendingUp,
  down: TrendingDown,
  cycle: CalendarClock,
  contact: TrendingUp,
}

interface BillingHistoryEntry {
  id: string
  amount: number
  status: string
  created_at: string
}

// an active plan and a paid invoice are the ordinary case, so they are plain text
const PLAN_ALERTS: Record<string, { label: string; variant: 'danger' | 'warning' }> = {
  past_due: { label: 'Payment overdue', variant: 'danger' },
  unpaid: { label: 'Unpaid', variant: 'danger' },
  incomplete: { label: 'Payment not finished', variant: 'warning' },
}

const PAYMENT_COLUMNS: Column<BillingHistoryEntry>[] = [
  { key: 'created_at', header: 'Date', render: (p) => formatDateDisplay(p.created_at) },
  {
    key: 'amount',
    header: 'Amount',
    align: 'right',
    render: (p) => <span className="tabular-nums">{formatCurrency(p.amount / 100)}</span>,
  },
  {
    key: 'status',
    header: 'Status',
    align: 'right',
    render: (p) =>
      p.status === 'paid' ? (
        'Paid'
      ) : (
        <Badge variant="danger" className="capitalize">
          {p.status}
        </Badge>
      ),
  },
]

export const BillingTab = () => {
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null)
  const [billingHistory, setBillingHistory] = useState<BillingHistoryEntry[]>([])
  const [tierStatus, setTierStatus] = useState<TierStatus | null>(null)
  const [isExempt, setIsExempt] = useState(false)
  const [loading, setLoading] = useState(true)
  const [portalLoading, setPortalLoading] = useState(false)
  const [cycleSaving, setCycleSaving] = useState(false)
  const { addToast } = useToast()

  useEffect(() => {
    loadBillingData()
  }, [])

  const loadBillingData = async () => {
    setLoading(true)
    try {
      // subscription and tier status come from one endpoint so the overage banner cannot race
      const [subData, history] = await Promise.all([billingClient.getSubscription(), billingClient.getBillingHistory()])

      setSubscription(subData?.subscription || null)
      setIsExempt(subData?.isExempt || false)
      setTierStatus(subData?.tierStatus || null)
      setBillingHistory(history)
    } catch {
      addToast('error', "Your billing details didn't load. Try again in a moment.")
    } finally {
      setLoading(false)
    }
  }

  const handleManageSubscription = async () => {
    setPortalLoading(true)
    try {
      await billingClient.createPortalSession()
    } catch {
      addToast('error', "Stripe didn't open. Try again in a moment.")
    } finally {
      setPortalLoading(false)
    }
  }

  if (loading) {
    return <LoadingState />
  }

  if (isExempt) {
    return (
      <SettingsSection title="Plan">
        <SettingsRow label="Plan">Complimentary</SettingsRow>
        <SettingsRow label="Price">No charge</SettingsRow>
        <SettingsRow label="Properties">Unlimited</SettingsRow>
      </SettingsSection>
    )
  }

  if (!subscription || subscription.status === 'canceled') {
    return (
      <div className="space-y-6">
        <SettingsSection
          title="Plan"
          description="Subscribe to use the dashboards. Your plan depends on how many active properties you have in OwnerRez."
          action={<Badge variant="warning">No active subscription</Badge>}
        />
        <PlanStep className="max-w-md" />
      </div>
    )
  }

  const { planName, isLegacy, monthlyDollars, totalCharge, isYearly } = resolvePlanDisplay(subscription)
  const planAlert = PLAN_ALERTS[subscription.status]

  // legacy customers have no tier status, so they get no banner and no cycle toggle
  const upcoming = tierStatus ? describeUpcomingChange(tierStatus) : null
  const UpcomingIcon = upcoming ? UPCOMING_ICON[upcoming.kind] : null

  const propertiesLabel = tierStatus
    ? tierStatus.currentTierMaxProperties != null
      ? `${tierStatus.propertyCount} of ${tierStatus.currentTierMaxProperties}`
      : `${tierStatus.propertyCount}`
    : 'Unlimited'

  const handleCycleChange = async (cycle: BillingCycle) => {
    if (cycleSaving || cycle === tierStatus?.targetBillingCycle) return
    setCycleSaving(true)
    try {
      setTierStatus(await billingClient.setBillingCycle(cycle))
    } catch {
      addToast('error', "Your billing cycle didn't change. Try again in a moment.")
    } finally {
      setCycleSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {upcoming && UpcomingIcon && (
        <div className="bg-info-subtle border border-info/30 rounded-lg p-4 flex items-start gap-3">
          <UpcomingIcon className="w-5 h-5 text-info mt-0.5 flex-shrink-0" aria-hidden />
          <div className="text-sm text-info-fg space-y-1">
            <p className="font-semibold">{upcoming.title}</p>
            <p>
              {upcoming.body}
              {upcoming.kind === 'contact' && (
                <>
                  {' '}
                  <a
                    href={`mailto:${SUPPORT_EMAIL}?subject=Enterprise%20pricing%20inquiry`}
                    className="font-medium underline underline-offset-2"
                  >
                    Contact us
                  </a>
                </>
              )}
            </p>
          </div>
        </div>
      )}

      <SettingsSection
        title="Plan"
        action={
          <Button variant="outline" size="sm" onClick={handleManageSubscription} loading={portalLoading}>
            <ExternalLink className="size-3.5" />
            Manage in Stripe
          </Button>
        }
      >
        <SettingsRow label="Plan">
          {planName}
          {isLegacy && <span className="font-normal text-muted-foreground">Early supporter price</span>}
          {planAlert && <Badge variant={planAlert.variant}>{planAlert.label}</Badge>}
        </SettingsRow>
        {totalCharge != null && (
          <SettingsRow label="Price">
            <span className="tabular-nums">
              {isYearly ? `$${totalCharge}/year` : `$${monthlyDollars}/month`}
              {isYearly && monthlyDollars != null && <span className="text-muted-foreground font-normal"> (${monthlyDollars}/mo)</span>}
            </span>
          </SettingsRow>
        )}
        {tierStatus && (
          <SettingsRow label="Billing">
            <SegmentedControl
              value={tierStatus.targetBillingCycle}
              onChange={handleCycleChange}
              options={BILLING_CYCLES}
              label="Billing cycle"
            />
            {tierStatus.targetBillingCycle !== tierStatus.billingCycle && (
              <span className="text-xs text-muted-foreground font-normal">Switches at renewal</span>
            )}
          </SettingsRow>
        )}
        {subscription.current_period_end && <SettingsRow label="Renews">{formatDateDisplay(subscription.current_period_end)}</SettingsRow>}
        <SettingsRow label="Properties">
          <span className="tabular-nums">{propertiesLabel}</span>
        </SettingsRow>
      </SettingsSection>

      <SettingsSection title="Payments" flush>
        <DataTable bare data={billingHistory.slice(0, 5)} columns={PAYMENT_COLUMNS} getRowId={(p) => p.id} emptyMessage="No payments yet" />
      </SettingsSection>
    </div>
  )
}
