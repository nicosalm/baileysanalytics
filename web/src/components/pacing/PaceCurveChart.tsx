import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { TooltipContentProps } from 'recharts'
import { MS_PER_DAY } from '@baileys/constants'
import { formatCompactCurrency, formatDollars } from '@baileys/utils'
import { ChartLegend } from '@/components/charts/ChartLegend'
import { FigureTooltip } from '@/components/charts/FigureTooltip'
import type { PacingCurvePoint, PacingMonthSummary } from '@/hooks/use-api'
import { CHART_INFRA, EARLIER_LINE, METRIC_COLORS, resolveToken } from '@/lib/theme'
import { SegmentedControl } from '@/components/ui/segmented-control'

type CurveMode = 'nights' | 'revenue' | 'adr'

const MODES: { key: CurveMode; label: string }[] = [
  { key: 'nights', label: 'Nights' },
  { key: 'revenue', label: 'Revenue' },
  { key: 'adr', label: 'Average rate' },
]

interface CurveRow {
  daysOut: number
  current: number | null
  prior: number | null
}

const formatValue = (value: number, mode: CurveMode) =>
  mode === 'nights'
    ? `${Math.round(value).toLocaleString()} ${Math.abs(Math.round(value)) === 1 ? 'night' : 'nights'}`
    : formatDollars(value)

// the curve is measured in days before the month starts; as dates it reads like any other chart
const toDate = (daysOut: number, todayDaysOut: number) => new Date(Date.now() + (daysOut - todayDaysOut) * MS_PER_DAY)
const formatTick = (date: Date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

interface CurveTooltipProps extends Partial<TooltipContentProps<number, string>> {
  mode: CurveMode
  todayDaysOut: number
}

const CurveTooltip = ({ active, payload, mode, todayDaysOut }: CurveTooltipProps) => {
  if (!active || !payload?.length) return null
  const { daysOut, current, prior } = payload[0].payload as CurveRow
  const difference = current != null && prior != null ? current - prior : null
  return (
    <FigureTooltip
      label={toDate(daysOut, todayDaysOut).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
      figures={[
        ...(current != null ? [{ name: 'This year', value: formatValue(current, mode), color: METRIC_COLORS.occupancy }] : []),
        ...(prior != null ? [{ name: 'Last year', value: formatValue(prior, mode) }] : []),
      ]}
      total={
        difference === null
          ? undefined
          : {
              name: 'Difference',
              value: `${difference > 0 ? '+' : ''}${formatValue(difference, mode)}`,
              isNegative: difference < 0,
            }
      }
    />
  )
}

export function PaceCurveChart({
  month,
  curve,
  todayDaysOut,
}: {
  month: PacingMonthSummary
  curve: PacingCurvePoint[]
  todayDaysOut: number
}) {
  const [mode, setMode] = useState<CurveMode>('nights')

  const rows = useMemo<CurveRow[]>(() => {
    const pick = (nights: number, revenue: number) => {
      if (mode === 'nights') return nights
      if (mode === 'revenue') return revenue
      return nights > 0 ? revenue / nights : null
    }
    // this year's line stops today, because later bookings haven't happened yet
    const today: CurveRow = {
      daysOut: todayDaysOut,
      current: pick(month.current.bookedNights, month.current.revenue),
      prior: pick(month.priorAtThisPoint.bookedNights, month.priorAtThisPoint.revenue),
    }
    const sampled = curve
      .filter((pt) => pt.daysOut !== todayDaysOut)
      .map((pt) => ({
        daysOut: pt.daysOut,
        current: pt.daysOut < todayDaysOut ? pick(pt.currentNights, pt.currentRevenue) : null,
        prior: pick(pt.priorNights, pt.priorRevenue),
      }))
    return [...sampled, today].sort((a, b) => a.daysOut - b.daysOut)
  }, [curve, mode, month, todayDaysOut])

  // keeps the "Today" label clear of whichever edge it is near
  const isTodayInFirstHalf = todayDaysOut < (rows[0].daysOut + rows[rows.length - 1].daysOut) / 2

  // last year's value on the same day as today, taken from the summary so it matches the table exactly
  const priorToday =
    mode === 'nights'
      ? month.priorAtThisPoint.bookedNights
      : mode === 'revenue'
        ? month.priorAtThisPoint.revenue
        : month.priorAtThisPoint.adr

  return (
    <div className="flex h-80 flex-col">
      <h3 className="mb-3 text-sm font-semibold">How bookings built up</h3>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <ChartLegend
          items={[
            { label: 'This year', color: METRIC_COLORS.occupancy },
            { label: 'Last year', color: METRIC_COLORS.occupancy, dashed: true },
          ]}
        />
        <SegmentedControl
          label="Curve measure"
          value={mode}
          onChange={setMode}
          options={MODES.map(({ key, label }) => ({ value: key, label }))}
        />
      </div>

      <div className="flex-1 min-h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 16, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={CHART_INFRA.grid} strokeOpacity={0.6} />
            <XAxis
              type="number"
              dataKey="daysOut"
              domain={['dataMin', 'dataMax']}
              tickFormatter={(daysOut: number) => formatTick(toDate(daysOut, todayDaysOut))}
              minTickGap={24}
              tick={{ fill: CHART_INFRA.axis, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              width={mode === 'nights' ? 36 : 52}
              tick={{ fill: CHART_INFRA.axis, fontSize: 11 }}
              tickFormatter={mode === 'nights' ? undefined : (v: number) => formatCompactCurrency(v)}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CurveTooltip mode={mode} todayDaysOut={todayDaysOut} />} isAnimationActive={false} />
            <ReferenceLine
              x={todayDaysOut}
              stroke={CHART_INFRA.reference}
              strokeDasharray="3 3"
              label={{
                value: 'Today',
                position: isTodayInFirstHalf ? 'insideTopLeft' : 'insideTopRight',
                fill: CHART_INFRA.axis,
                fontSize: 11,
              }}
            />
            {priorToday > 0 && (
              <ReferenceDot
                x={todayDaysOut}
                y={priorToday}
                r={4}
                fill={METRIC_COLORS.occupancy}
                stroke={resolveToken('--card')}
                strokeWidth={2}
              />
            )}
            <Line type="linear" dataKey="prior" stroke={METRIC_COLORS.occupancy} {...EARLIER_LINE} activeDot={{ r: 4 }} connectNulls />
            <Line
              type="linear"
              dataKey="current"
              stroke={METRIC_COLORS.occupancy}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, stroke: resolveToken('--card'), strokeWidth: 2 }}
              connectNulls
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
