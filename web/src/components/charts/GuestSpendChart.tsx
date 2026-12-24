import type React from 'react'
import { useState, useCallback, useMemo } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Label } from 'recharts'
import type { TooltipContentProps } from 'recharts'
import { ChartWrapper } from '@/components/ChartWrapper'
import { getChartColor, getChargeColor, type ChargeKind, resolveToken } from '@/lib/theme'
import { formatCurrency, formatCompactCurrency } from '@baileys/utils'
import { SegmentedControl } from '@/components/ui/segmented-control'

interface ChannelCharges {
  taxes: number
  fees: number
  discounts: number
  cleaningAndLinens: number
  petFees: number
  creditCardFees: number
  otherSurcharges: number
  grossRevenue: number
  guestFees: number
}

interface GuestSpendChartProps {
  actions?: React.ReactNode
  // extra detail under the totals
  children?: React.ReactNode
  grossRevenue: number
  guestFees: number
  chargeComposition: {
    taxes: number
    fees: number
    discounts: number
    cleaningAndLinens: number
    petFees: number
    creditCardFees: number
    otherSurcharges: number
  }
  byChannel?: {
    direct: ChannelCharges
    ota: ChannelCharges
  }
}

type ChannelFilter = 'all' | 'direct' | 'ota'

const SEGMENT_KINDS: Record<string, ChargeKind> = {
  Rent: 'rent',
  Taxes: 'tax',
  'Cleaning and linens': 'cleaning',
  'Pet fees': 'pet',
  'Credit card fees': 'credit_card',
  'Platform fees': 'host_fee',
  'Guest fees': 'guest_fee',
  Discounts: 'discount',
  Other: 'other',
}

const segmentColor = (name: string, index: number) => (SEGMENT_KINDS[name] ? getChargeColor(SEGMENT_KINDS[name]) : getChartColor(index))

const CHANNEL_OPTIONS: { key: ChannelFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'direct', label: 'Direct' },
  { key: 'ota', label: 'Platforms' },
]

const SpendTooltip = ({ active, payload }: Partial<TooltipContentProps<number, string>>) => {
  if (active && payload?.length) {
    const data = payload[0].payload
    return (
      <div className="bg-card p-3 rounded-lg shadow-lg border border-border">
        <p className="font-semibold text-sm mb-2">{data.name}</p>
        <div className="space-y-1 text-xs">
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Amount:</span>
            <span className="font-medium">{formatCurrency(data.value)}</span>
          </div>
          <div className="pt-1 mt-1 border-t border-border flex justify-between gap-4">
            <span className="text-muted-foreground">Share:</span>
            <span className="font-medium">{data.percentage.toFixed(1)}%</span>
          </div>
        </div>
      </div>
    )
  }
  return null
}

export const GuestSpendChart: React.FC<GuestSpendChartProps> = ({
  actions,
  children,
  grossRevenue,
  guestFees,
  chargeComposition,
  byChannel,
}) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const [channel, setChannel] = useState<ChannelFilter>('all')

  const { chartData, totalSpend } = useMemo(() => {
    let comp: typeof chargeComposition
    let gross: number
    let guest: number

    if (channel === 'all' || !byChannel) {
      comp = chargeComposition
      gross = grossRevenue
      guest = guestFees
    } else {
      const ch = byChannel[channel]
      comp = ch
      gross = ch.grossRevenue
      guest = ch.guestFees
    }

    const { taxes, fees, discounts, cleaningAndLinens, petFees, creditCardFees, otherSurcharges } = comp

    const baseRent = gross - taxes - cleaningAndLinens - petFees - creditCardFees - otherSurcharges - fees + discounts
    const total = gross + guest

    const segments = [
      { name: 'Rent', value: Math.max(0, baseRent) },
      { name: 'Taxes', value: taxes },
      { name: 'Cleaning and linens', value: cleaningAndLinens },
      { name: 'Pet fees', value: petFees },
      { name: 'Credit card fees', value: creditCardFees },
      { name: 'Platform fees', value: fees },
      { name: 'Guest fees', value: guest },
      { name: 'Other', value: otherSurcharges },
      { name: 'Discounts', value: discounts },
    ]
      .filter((s) => s.value > 0)
      .sort((a, b) => b.value - a.value)
      .map((s) => ({ ...s, percentage: total > 0 ? (s.value / total) * 100 : 0 }))

    return { chartData: segments, totalSpend: total }
  }, [grossRevenue, guestFees, chargeComposition, byChannel, channel])

  const handleMouseEnter = useCallback((_: unknown, index: number) => {
    setActiveIndex(index)
  }, [])

  const handleMouseLeave = useCallback(() => {
    setActiveIndex(null)
  }, [])

  const channelToggle = byChannel && (
    <SegmentedControl
      label="Booking channel"
      value={channel}
      onChange={setChannel}
      options={CHANNEL_OPTIONS.map((opt) => ({ value: opt.key, label: opt.label }))}
    />
  )

  if (chartData.length === 0) {
    return (
      <ChartWrapper title="What guests paid" height={260} controls={channelToggle} noData noDataMessage="No charges to show">
        <div />
      </ChartWrapper>
    )
  }

  return (
    <ChartWrapper title="What guests paid" height="auto" responsive={false} actions={actions} controls={channelToggle}>
      <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-2 md:gap-10">
        <div style={{ height: 260 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius="55%"
                outerRadius="80%"
                dataKey="value"
                stroke={resolveToken('--card')}
                strokeWidth={2}
                animationBegin={0}
                animationDuration={500}
                animationEasing="ease-out"
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
              >
                {chartData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={segmentColor(entry.name, index)}
                    opacity={activeIndex === null || activeIndex === index ? 1 : 0.3}
                    style={{ transition: 'opacity 0.2s ease' }}
                  />
                ))}
                <Label
                  content={({ viewBox }) => {
                    const { cx, cy } = viewBox as { cx: number; cy: number }
                    return (
                      <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle">
                        <tspan x={cx} y={cy - 8} className="fill-foreground text-lg font-bold">
                          {formatCompactCurrency(totalSpend)}
                        </tspan>
                        <tspan x={cx} y={cy + 12} className="fill-muted-foreground text-xs">
                          Total
                        </tspan>
                      </text>
                    )
                  }}
                />
              </Pie>
              <Tooltip content={<SpendTooltip />} isAnimationActive={false} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <ul className="space-y-2.5 text-sm">
          {chartData.map((entry, index) => (
            <li key={entry.name} className="flex items-center gap-2">
              <span className="h-2.5 w-3 shrink-0 rounded-sm" style={{ backgroundColor: segmentColor(entry.name, index) }} aria-hidden />
              <span className="mr-auto text-muted-foreground">{entry.name}</span>
              <span className="font-medium tabular-nums">{formatCurrency(entry.value)}</span>
            </li>
          ))}
        </ul>
      </div>
      {children}
    </ChartWrapper>
  )
}
