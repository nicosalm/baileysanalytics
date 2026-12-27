import { useMemo, useState, type ReactNode } from 'react'
import { formatDollars } from '@baileys/utils'
import { AmountRow } from '@/components/AmountRow'
import { ChartWrapper } from '@/components/ChartWrapper'
import { RankedBars } from '@/components/charts/RankedBars'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { getChargeColor, type ChargeKind } from '@/lib/theme'
import { splitGuestSpend, type GuestSpendInput } from './guest-spend'

interface GuestSpendChartProps {
  actions?: ReactNode
  // extra detail under the totals
  children?: ReactNode
  grossRevenue: number
  guestFees: number
  chargeComposition: Omit<GuestSpendInput, 'grossRevenue' | 'guestFees'>
  byChannel?: {
    direct: GuestSpendInput
    ota: GuestSpendInput
  }
}

type Channel = 'all' | 'direct' | 'ota'

const SEGMENT_KINDS: Record<string, ChargeKind> = {
  Rent: 'rent',
  Taxes: 'tax',
  'Cleaning and linens': 'cleaning',
  'Pet fees': 'pet',
  'Credit card fees': 'credit_card',
  'Platform fees': 'host_fee',
  'Guest fees (estimate)': 'guest_fee',
}

const CHANNELS: { value: Channel; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'direct', label: 'Direct' },
  { value: 'ota', label: 'Platforms' },
]

export const GuestSpendChart = ({ actions, children, grossRevenue, guestFees, chargeComposition, byChannel }: GuestSpendChartProps) => {
  const [channel, setChannel] = useState<Channel>('all')
  const { segments, discount, total } = useMemo(
    () => splitGuestSpend(channel === 'all' || !byChannel ? { ...chargeComposition, grossRevenue, guestFees } : byChannel[channel]),
    [grossRevenue, guestFees, chargeComposition, byChannel, channel],
  )

  return (
    <ChartWrapper
      title="What guests paid"
      height="auto"
      actions={actions}
      controls={byChannel && <SegmentedControl label="Booking channel" value={channel} onChange={setChannel} options={CHANNELS} />}
      noData={segments.length === 0}
      noDataMessage="No charges in these dates"
    >
      <RankedBars
        isCompact
        format={formatDollars}
        rows={segments.map(({ name, value }) => ({ name, value, color: getChargeColor(SEGMENT_KINDS[name] ?? 'other') }))}
      />
      <dl className="mt-4 space-y-2 border-t border-border pt-4">
        {discount > 0 && <AmountRow label="Discounts">{formatDollars(-discount)}</AmountRow>}
        <AmountRow label="Total">{formatDollars(total)}</AmountRow>
      </dl>
      {children}
    </ChartWrapper>
  )
}
