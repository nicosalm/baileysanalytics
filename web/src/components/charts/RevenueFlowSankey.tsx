import type React from 'react'
import { useMemo, useState, useCallback, memo } from 'react'
import { Sankey, Tooltip, ResponsiveContainer } from 'recharts'
import type { SankeyNodeProps as NodeProps, SankeyLinkProps as LinkProps, SankeyData } from 'recharts'
import { sumBy } from '@baileys/utils'
import { formatCompactCurrency, formatCurrency, formatPercentage } from '@/utils/formatters'
import { CHART_INFRA, METRIC_COLORS, getPlatformColor } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { EmptyMark } from '@/components/EmptyMark'

interface PlatformEntry {
  platform: string
  grossRevenue: number
}

export interface RevenueFlowData {
  platforms: PlatformEntry[]
  hostFees: number
  guestFees: number
  taxes: number
  operatingExpenses: { total: number; byCategory: Record<string, number> }
  grossRevenue: number
  netRevenue: number
  operatingProfit: number
}

interface RevenueFlowSankeyProps {
  data: RevenueFlowData
}

interface Flow {
  title: string
  value: number
  pctOfGross: number
  type: 'inflow' | 'deduction' | 'profit'
  color: string
}

const categoryLabel = (cat: string) => cat.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

// every stream of money: what comes in from each platform, then what goes out and what is kept
const buildFlows = (data: RevenueFlowData): Flow[] => {
  const { grossRevenue, operatingExpenses } = data
  const flow = (type: Flow['type'], title: string, value: number, color: string): Flow => ({
    type,
    title,
    value,
    color,
    pctOfGross: grossRevenue > 0 ? (value / grossRevenue) * 100 : 0,
  })
  // money that leaves stays neutral, so the profit that is kept stands out
  const cost = (title: string, value: number) => flow('deduction', title, value, CHART_INFRA.comparison)

  const inflows = data.platforms
    .filter((p) => p.grossRevenue > 0)
    .map((p, i) => flow('inflow', p.platform || 'Unassigned', p.grossRevenue, getPlatformColor(p.platform, i)))
  if (inflows.length === 0) return []

  const hasExpenses = operatingExpenses.total > 0
  const categories = Object.entries(operatingExpenses.byCategory)
    .filter(([, amount]) => amount > 0)
    .sort(([, a], [, b]) => b - a)
    .map(([category, amount]) => cost(categoryLabel(category), amount))

  const outflows = [
    cost('Platform fees', data.hostFees),
    cost('Taxes', data.taxes),
    ...(categories.length > 0 ? categories : [cost('Operating expenses', operatingExpenses.total)]),
    hasExpenses
      ? flow('profit', 'Operating profit', data.operatingProfit, METRIC_COLORS.profit)
      : flow('profit', 'Net revenue', data.netRevenue, METRIC_COLORS.profit),
  ].filter(({ value }) => value > 0)

  return [...inflows, ...outflows]
}

// each bar's own amount. the chart library's figure for a bar is its larger side, which in a loss is the costs
type NodeLabel = Pick<Flow, 'value' | 'color'>

// the platforms on the left, revenue in the middle, and where it goes on the right. links keep the order of flows
const toSankey = (flows: Flow[], grossRevenue: number): { data: SankeyData; labels: NodeLabel[] } => {
  const inflows = flows.filter(({ type }) => type === 'inflow')
  const outflows = flows.filter(({ type }) => type !== 'inflow')
  const revenue = inflows.length
  return {
    data: {
      nodes: [...inflows.map(({ title }) => ({ name: title })), { name: 'Revenue' }, ...outflows.map(({ title }) => ({ name: title }))],
      links: flows.map(({ type, value }, i) => ({
        source: type === 'inflow' ? i : revenue,
        target: type === 'inflow' ? revenue : i + 1,
        value: Math.max(value, 1),
      })),
    },
    labels: [...inflows, { value: grossRevenue, color: METRIC_COLORS.revenue }, ...outflows],
  }
}

const LABEL_GAP = 8
const LABEL_SIZE = 12
// average width of a character at LABEL_SIZE, enough to reserve room before the labels are drawn
const CHARACTER_WIDTH = 6.6

const labelFor = (name: string, value: number) => `${name} ${formatCompactCurrency(value)}`
const labelRoom = (labels: string[]) => Math.ceil(Math.max(0, ...labels.map((l) => l.length)) * CHARACTER_WIDTH) + LABEL_GAP

// sources are labeled to the left, gross revenue above its bar, and outflows to the right
const getLabelPosition = (depth: number | undefined, x: number, y: number, width: number, height: number) => {
  if (depth === 0) return { x: x - LABEL_GAP, y: y + height / 2, textAnchor: 'end' as const }
  if (depth === 1) return { x: x + width / 2, y: y - LABEL_GAP, textAnchor: 'middle' as const }
  return { x: x + width + LABEL_GAP, y: y + height / 2, textAnchor: 'start' as const }
}

const SankeyNodeRenderer = memo<NodeProps & NodeLabel>(({ x, y, width, height, payload, value, color }) => {
  const name = payload?.name || ''

  return (
    <g>
      <rect x={x} y={y} width={width} height={height} fill={color} rx={3} ry={3} opacity={0.9} />
      <text
        {...getLabelPosition(payload?.depth, x, y, width, height)}
        dominantBaseline="central"
        className="fill-foreground"
        fontSize={LABEL_SIZE}
      >
        {name}
        <tspan dx={5} fontWeight={600} className="tabular-nums">
          {formatCompactCurrency(value)}
        </tspan>
      </text>
    </g>
  )
})

const LINK_TRANSITION = { transition: 'stroke-opacity 0.2s ease' } as const

const SankeyLinkRenderer = memo<LinkProps & { color: string; isActive: boolean }>(
  ({ sourceX, targetX, sourceY, targetY, sourceControlX, targetControlX, linkWidth, color, isActive }) => {
    return (
      <path
        d={`M${sourceX},${sourceY} C${sourceControlX},${sourceY} ${targetControlX},${targetY} ${targetX},${targetY}`}
        fill="none"
        stroke={color}
        strokeWidth={linkWidth}
        strokeOpacity={isActive ? 0.35 : 0.08}
        style={LINK_TRANSITION}
      />
    )
  },
)

const FlowTooltip = ({ flow }: { flow: Flow | null }) => {
  if (!flow) return null

  return (
    <div className="bg-card p-3 rounded-lg shadow-lg border border-border min-w-[200px]">
      <p className="font-semibold text-sm mb-2">{flow.title}</p>
      <div className="space-y-1 text-xs">
        <div className="flex justify-between gap-4">
          <span className="text-muted-foreground">{flow.type === 'inflow' ? 'Revenue:' : 'Amount:'}</span>
          <span
            className={`font-medium ${flow.type === 'profit' ? 'text-success-fg' : flow.type === 'deduction' ? 'text-warning-fg' : ''}`}
          >
            {flow.type === 'deduction' ? '-' : ''}
            {formatCurrency(flow.value)}
          </span>
        </div>
        <div className="pt-1 mt-1 border-t border-border flex justify-between gap-4">
          <span className="text-muted-foreground">Share of revenue:</span>
          <span className="font-medium">{formatPercentage(flow.pctOfGross, 1)}</span>
        </div>
      </div>
    </div>
  )
}

export const RevenueFlowSankey: React.FC<RevenueFlowSankeyProps> = ({ data }) => {
  const [activeLink, setActiveLink] = useState<number | null>(null)

  const { flows, sankey, margin } = useMemo(() => {
    const flows = buildFlows(data)
    const room = (inflow: boolean) =>
      labelRoom(flows.filter(({ type }) => (type === 'inflow') === inflow).map((f) => labelFor(f.title, f.value)))
    return { flows, sankey: toSankey(flows, data.grossRevenue), margin: { top: 24, right: room(false), bottom: 10, left: room(true) } }
  }, [data])

  const handleMouseEnter = useCallback((_item: NodeProps | LinkProps, type: string, _e: React.MouseEvent) => {
    if (type === 'link') {
      setActiveLink((_item as LinkProps).index)
    }
  }, [])

  const handleMouseLeave = useCallback(() => setActiveLink(null), [])

  const renderNode = useCallback((props: NodeProps) => <SankeyNodeRenderer {...props} {...sankey.labels[props.index]} />, [sankey])

  const renderLink = useCallback(
    (props: LinkProps) => (
      <SankeyLinkRenderer {...props} color={flows[props.index].color} isActive={activeLink === null || activeLink === props.index} />
    ),
    [flows, activeLink],
  )

  if (flows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
        <EmptyMark className="w-12 h-12 mb-2" />
        <p className="text-sm font-medium">No revenue in the selected dates</p>
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <Sankey
        data={sankey.data}
        nodeWidth={14}
        nodePadding={16}
        linkCurvature={0.5}
        iterations={64}
        margin={margin}
        node={renderNode}
        link={renderLink}
        onMouseEnter={handleMouseEnter as never}
        onMouseLeave={handleMouseLeave as never}
      >
        <Tooltip content={<FlowTooltip flow={activeLink === null ? null : (flows[activeLink] ?? null)} />} isAnimationActive={false} />
      </Sankey>
    </ResponsiveContainer>
  )
}

const FLOW_GROUPS = [
  { type: 'inflow', title: 'Revenue' },
  { type: 'deduction', title: 'Fees, taxes and expenses' },
  { type: 'profit', title: null },
] as const

// the same flow as rows, for screens too narrow for the diagram
export const RevenueFlowList: React.FC<RevenueFlowSankeyProps> = ({ data }) => {
  const flows = useMemo(() => buildFlows(data), [data])

  return (
    <div className="space-y-5">
      {FLOW_GROUPS.map(({ type, title }) => {
        const rows = flows.filter((flow) => flow.type === type).sort((a, b) => b.value - a.value)
        if (rows.length === 0) return null
        const total = sumBy(rows, (row) => row.value)
        return (
          <section key={type} className={title ? undefined : 'border-t border-border pt-4'}>
            {title && (
              <h3 className="mb-2.5 flex justify-between gap-4 text-sm font-semibold">
                {title}
                <span className="tabular-nums">{formatCurrency(total)}</span>
              </h3>
            )}
            <ul className="space-y-2.5">
              {rows.map((row) => (
                <li key={row.title} className={cn('text-sm', !title && 'font-semibold')}>
                  <div className="flex justify-between gap-4">
                    <span className={title ? 'text-muted-foreground' : undefined}>{row.title}</span>
                    <span className="tabular-nums">{formatCurrency(row.value)}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${Math.min(100, row.pctOfGross)}%`, backgroundColor: row.color }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
