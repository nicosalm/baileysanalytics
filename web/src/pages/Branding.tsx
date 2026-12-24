import { Link } from 'react-router-dom'
import { Wordmark } from '@/components/Wordmark'
import { EmptyMark } from '@/components/EmptyMark'
import { MetricCard } from '@/components/MetricCard'
import { ChartWrapper } from '@/components/ChartWrapper'
import { Button } from '@/components/ui/button'
import { Footer } from '@/components/Footer'
import { ArrowLeft, BarChart3, Info } from 'lucide-react'
import { useState, useEffect, useRef } from 'react'
import { platformColorToken, resolveToken } from '@/lib/theme'
import {
  PieChart,
  Pie,
  Cell,
  Label,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'

const LOGO_FILLS = [
  { hex: '#1d3b5c', label: 'Harbor', token: '--logo-fg' },
  { hex: '#86a5c3', label: 'Water', token: '--logo-water' },
  { hex: '#f4f6f8', label: 'Daylight', token: '--background' },
  { hex: '#0f1a26', label: 'Night', token: '.dark --background' },
]

// the light logo preview keeps its palette even when the app is in dark mode
const LIGHT_PREVIEW = {
  background: 'oklch(1 0 0)',
  color: 'oklch(0.252 0.028 251)',
  '--logo-fg': 'oklch(0.346 0.068 252)',
  '--logo-water': 'oklch(0.709 0.056 248)',
} as React.CSSProperties

const THEME_COLORS = [
  { label: 'Primary', css: '--primary' },
  { label: 'Success', css: '--success' },
  { label: 'Warning', css: '--warning' },
  { label: 'Danger', css: '--danger' },
  { label: 'Info', css: '--info' },
]

const PLATFORMS = ['Airbnb', 'Vrbo', 'Booking.com', 'Google Vacation Rentals', 'TripAdvisor', 'Direct', 'Other']

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mb-16">
    <h2 className="text-2xl font-bold text-foreground mb-6 pb-3 border-b border-border">{title}</h2>
    {children}
  </section>
)

const DONUT_DATA = [
  { name: 'Airbnb', value: 18200 },
  { name: 'Vrbo', value: 9800 },
  { name: 'Direct', value: 4100 },
]
const DONUT_COLORS = DONUT_DATA.map(({ name }) => `var(${platformColorToken(name)})`)

const DonutDemo = () => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const cardBg = useResolvedToken('--card')
  const total = DONUT_DATA.reduce((s, d) => s + d.value, 0)

  return (
    <div className="bg-card rounded-lg border p-6">
      <div className="flex items-center mb-4">
        <BarChart3 className="size-5 mr-2 text-muted-foreground" />
        <h3 className="text-lg font-semibold">Revenue by Platform</h3>
      </div>
      <div style={{ height: 240 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={DONUT_DATA}
              cx="50%"
              cy="50%"
              innerRadius="55%"
              outerRadius="80%"
              dataKey="value"
              stroke={cardBg}
              strokeWidth={2}
              animationBegin={0}
              animationDuration={500}
              animationEasing="ease-out"
              onMouseEnter={(_, i) => setActiveIndex(i)}
              onMouseLeave={() => setActiveIndex(null)}
            >
              {DONUT_DATA.map((_, i) => (
                <Cell
                  key={i}
                  fill={DONUT_COLORS[i]}
                  opacity={activeIndex === null || activeIndex === i ? 1 : 0.3}
                  style={{ transition: 'opacity 0.2s ease' }}
                />
              ))}
              <Label
                content={({ viewBox }) => {
                  const { cx, cy } = viewBox as { cx: number; cy: number }
                  return (
                    <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle">
                      <tspan x={cx} y={cy - 8} className="fill-foreground text-lg font-bold">
                        ${(total / 1000).toFixed(1)}k
                      </tspan>
                      <tspan x={cx} y={cy + 12} className="fill-muted-foreground text-xs">
                        Total
                      </tspan>
                    </text>
                  )
                }}
              />
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap gap-3 justify-center text-xs mt-2">
        {DONUT_DATA.map((entry, i) => (
          <div key={entry.name} className="flex items-center gap-1.5">
            <div className="w-3 h-2.5 rounded-sm" style={{ backgroundColor: DONUT_COLORS[i] }} />
            <span className="text-muted-foreground">{entry.name}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

const BAR_DATA = [
  { name: 'Lakeview Lodge', revenue: 8200 },
  { name: 'Pine Ridge Cabin', revenue: 6800 },
  { name: 'Harbor House', revenue: 5400 },
  { name: 'Sunset Cottage', revenue: 4100 },
  { name: 'Cedar Point', revenue: 3200 },
]

const BarDemo = () => {
  const gridColor = useResolvedToken('--border')
  const axisColor = useResolvedToken('--muted-foreground')
  const revenueColor = useResolvedToken('--metric-revenue')
  const goalColor = useResolvedToken('--chart-goal')
  const cursorColor = useResolvedToken('--muted')

  return (
    <div className="bg-card rounded-lg border p-6">
      <div className="flex items-center mb-4">
        <BarChart3 className="size-5 mr-2 text-muted-foreground" />
        <h3 className="text-lg font-semibold">Revenue by Property</h3>
      </div>
      <div style={{ height: 220 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={BAR_DATA} layout="vertical" margin={{ left: 10, right: 20, top: 5, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
            <XAxis
              type="number"
              tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`}
              stroke={axisColor}
              tick={{ fill: axisColor }}
            />
            <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 12, fill: axisColor }} stroke={axisColor} />
            <RechartsTooltip
              isAnimationActive={false}
              cursor={{ fill: cursorColor, opacity: 0.3 }}
              content={({ active, payload }) => {
                if (!active || !payload?.[0]) return null
                return (
                  <div className="bg-card p-3 rounded-lg shadow-lg border border-border">
                    <p className="font-semibold text-sm mb-1">{payload[0].payload.name}</p>
                    <div className="flex items-center gap-2 text-xs">
                      <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: revenueColor }} />
                      <span className="text-muted-foreground">Revenue:</span>
                      <span className="font-medium">${(payload[0].value as number).toLocaleString()}</span>
                    </div>
                  </div>
                )
              }}
            />
            <ReferenceLine
              x={6000}
              stroke={goalColor}
              strokeDasharray="6 4"
              strokeWidth={1.5}
              label={{ value: 'Goal: $6k', position: 'insideTopLeft', fill: goalColor, fontSize: 12, fontWeight: 600, offset: 4 }}
            />
            <Bar
              dataKey="revenue"
              fill={revenueColor}
              radius={[0, 4, 4, 0]}
              maxBarSize={28}
              animationDuration={500}
              animationEasing="ease-out"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function useResolvedToken(varName: string) {
  const [value, setValue] = useState('')
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    setValue(resolveToken(varName))
    return () => {
      mounted.current = false
    }
  }, [varName])
  return value
}

export const Branding = () => {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="bg-background/80 backdrop-blur-sm border-b border-border sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-3 md:py-4">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-3">
              <Wordmark form="short" className="w-24" />
              <h1 className="text-xl font-semibold text-foreground border-l border-border pl-3">Brand Guide</h1>
            </Link>
            <Link
              to="/"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-all flex items-center gap-1 px-3 py-1.5 hover:bg-muted rounded-lg"
            >
              <ArrowLeft className="size-4" />
              Back to home
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto px-4 md:px-6 py-12 w-full">
        {/* Logo */}
        <Section title="Logo">
          <div className="grid md:grid-cols-2 gap-8">
            <div className="rounded-xl border p-8 flex flex-col items-center justify-center gap-6" style={LIGHT_PREVIEW}>
              <Wordmark className="w-64" />
              <Wordmark form="mark" className="w-14" />
              <p className="text-xs opacity-70">On light background</p>
            </div>
            <div className="dark bg-background rounded-xl border p-8 flex flex-col items-center justify-center gap-6">
              <Wordmark className="w-64" />
              <Wordmark form="mark" className="w-14" />
              <p className="text-xs text-muted-foreground">On dark background</p>
            </div>
          </div>

          <div className="mt-8">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Logo Colors</h3>
            <div className="flex gap-4 flex-wrap">
              {LOGO_FILLS.map(({ hex, label, token }) => (
                <div key={hex} className="flex items-center gap-3 bg-card rounded-lg border px-4 py-3">
                  <div className="w-10 h-10 rounded-lg" style={{ backgroundColor: hex }} />
                  <div>
                    <p className="text-sm font-medium">{label}</p>
                    <p className="text-xs text-muted-foreground">
                      {hex} / {token}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Section>

        {/* Typography */}
        <Section title="Typography">
          <div className="bg-card rounded-xl border p-8 space-y-6">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Font Family</p>
              <p className="text-3xl font-bold">DM Sans</p>
              <p className="text-sm text-muted-foreground mt-1">Weights: 400 Regular, 500 Medium, 600 SemiBold, 700 Bold</p>
            </div>
            <div className="space-y-3 border-t border-border pt-6">
              <div className="flex items-baseline gap-4">
                <span className="text-xs text-muted-foreground w-24 shrink-0">7xl / Bold</span>
                <span className="text-7xl font-bold leading-tight">Aa</span>
              </div>
              <div className="flex items-baseline gap-4">
                <span className="text-xs text-muted-foreground w-24 shrink-0">4xl / Semi</span>
                <span className="text-4xl font-semibold">Know your real numbers.</span>
              </div>
              <div className="flex items-baseline gap-4">
                <span className="text-xs text-muted-foreground w-24 shrink-0">2xl / Semi</span>
                <span className="text-2xl font-semibold">Section Heading</span>
              </div>
              <div className="flex items-baseline gap-4">
                <span className="text-xs text-muted-foreground w-24 shrink-0">xl / Semi</span>
                <span className="text-xl font-semibold">Card Title</span>
              </div>
              <div className="flex items-baseline gap-4">
                <span className="text-xs text-muted-foreground w-24 shrink-0">base / Reg</span>
                <span className="text-base">Body text for descriptions and content.</span>
              </div>
              <div className="flex items-baseline gap-4">
                <span className="text-xs text-muted-foreground w-24 shrink-0">sm / Med</span>
                <span className="text-sm font-medium">Label or navigation text</span>
              </div>
              <div className="flex items-baseline gap-4">
                <span className="text-xs text-muted-foreground w-24 shrink-0">xs / Reg</span>
                <span className="text-xs text-muted-foreground">Caption, subtitle, helper text</span>
              </div>
            </div>
          </div>
        </Section>

        {/* Colors */}
        <Section title="Color System">
          <p className="text-sm text-muted-foreground mb-6">
            All colors use the OKLCh color space for perceptual uniformity. Each token has a light and dark mode value.
          </p>

          <div className="space-y-8">
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Semantic Tokens</h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {THEME_COLORS.map(({ label, css }) => (
                  <div key={css} className="bg-card rounded-lg border p-4 text-center">
                    <div className="w-full h-12 rounded-lg mb-3" style={{ backgroundColor: `var(${css})` }} />
                    <p className="text-sm font-medium">{label}</p>
                    <p className="text-xs text-muted-foreground font-mono">{css}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Surface Palette</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'Background', css: '--background' },
                  { label: 'Card', css: '--card' },
                  { label: 'Muted', css: '--muted' },
                  { label: 'Border', css: '--border' },
                ].map(({ label, css }) => (
                  <div key={css} className="bg-card rounded-lg border p-4 text-center">
                    <div className="w-full h-12 rounded-lg mb-3 border" style={{ backgroundColor: `var(${css})` }} />
                    <p className="text-sm font-medium">{label}</p>
                    <p className="text-xs text-muted-foreground font-mono">{css}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Chart Series</h3>
              <div className="flex gap-2 flex-wrap">
                {Array.from({ length: 8 }, (_, i) => (
                  <div key={i} className="text-center">
                    <div className="w-10 h-10 rounded-lg" style={{ backgroundColor: `var(--chart-series-${i + 1})` }} />
                    <p className="text-xs text-muted-foreground mt-1">{i + 1}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Section>

        {/* Metric Cards */}
        <Section title="Metric Cards">
          <p className="text-sm text-muted-foreground mb-6">
            Main figures lead a page and secondary ones support them. A click opens the figure's page, or copies it where there is none.
          </p>
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <MetricCard label="Revenue" value={48250} format="currency" trend={{ value: 12.3, isPositive: true }} />
              <MetricCard
                label="Occupancy"
                value={62.1}
                format="percent"
                trend={{ value: -4.2, isPositive: false }}
                progress={{ previous: 66 }}
              />
              <MetricCard label="Bookings" value={47} format="number" />
              <MetricCard label="Guests" value={126} format="number" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <MetricCard label="Average stay" value="4.2 nights" size="secondary" />
              <MetricCard label="Repeat guests" value={8.3} format="percent" size="secondary" />
            </div>
          </div>
        </Section>

        {/* Chart Styling */}
        <Section title="Chart Styling">
          <p className="text-sm text-muted-foreground mb-6">
            All charts use Recharts, wrapped in <code className="text-xs bg-muted px-1.5 py-0.5 rounded">ChartWrapper</code> for consistent
            card framing, loading/error/empty states, and optional info banners. Colors resolve from CSS custom properties at render time
            via <code className="text-xs bg-muted px-1.5 py-0.5 rounded">resolveToken()</code> so charts stay in sync with the theme.
          </p>

          <div className="space-y-8">
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Metric Colors</h3>
              <div className="flex gap-3 flex-wrap">
                {[
                  { label: 'Revenue', css: '--metric-revenue' },
                  { label: 'Occupancy', css: '--metric-occupancy' },
                  { label: 'Tax', css: '--metric-tax' },
                  { label: 'Profit', css: '--metric-profit' },
                ].map(({ label, css }) => (
                  <div key={css} className="flex items-center gap-3 bg-card rounded-lg border px-4 py-3">
                    <div className="w-10 h-10 rounded-lg" style={{ backgroundColor: `var(${css})` }} />
                    <div>
                      <p className="text-sm font-medium">{label}</p>
                      <p className="text-xs text-muted-foreground font-mono">{css}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Infrastructure Colors</h3>
              <div className="flex gap-3 flex-wrap">
                {[
                  { label: 'Grid', css: '--border' },
                  { label: 'Axis', css: '--muted-foreground' },
                  { label: 'Reference', css: '--chart-reference' },
                  { label: 'Goal', css: '--chart-goal' },
                  { label: 'Comparison', css: '--chart-comparison' },
                ].map(({ label, css }) => (
                  <div key={css} className="flex items-center gap-3 bg-card rounded-lg border px-4 py-3">
                    <div className="w-10 h-6 rounded border" style={{ backgroundColor: `var(${css})` }} />
                    <div>
                      <p className="text-sm font-medium">{label}</p>
                      <p className="text-xs text-muted-foreground font-mono">{css}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Donut Chart</h3>
              <p className="text-sm text-muted-foreground mb-4">
                innerRadius 55%, outerRadius 80%. Segments separated by{' '}
                <code className="text-xs bg-muted px-1.5 py-0.5 rounded">stroke=card-bg</code> + strokeWidth 2. Sorted largest-first. Center
                label: large metric + caption. Hover dims inactive segments to 0.3 opacity at 200ms.
              </p>
              <DonutDemo />
            </div>

            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Bar Chart</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Grid: dashed 3 3 using <code className="text-xs bg-muted px-1.5 py-0.5 rounded">--border</code>. Axis stroke/tick:{' '}
                <code className="text-xs bg-muted px-1.5 py-0.5 rounded">--muted-foreground</code>. Bars: radius [0,4,4,0], maxBarSize 28,
                500ms ease-out entrance. Cursor hover: <code className="text-xs bg-muted px-1.5 py-0.5 rounded">var(--muted)</code> at 0.3
                opacity. Reference lines: dashed "6 4" with <code className="text-xs bg-muted px-1.5 py-0.5 rounded">--chart-goal</code>.
              </p>
              <BarDemo />
            </div>

            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Tooltip</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Custom tooltips on all charts. Animation disabled (
                <code className="text-xs bg-muted px-1.5 py-0.5 rounded">isAnimationActive=false</code>) for instant display. Color swatches
                inside tooltips use <code className="text-xs bg-muted px-1.5 py-0.5 rounded">w-3 h-3 rounded-sm</code>.
              </p>
              <div className="flex gap-4 flex-wrap">
                <div className="bg-card p-3 rounded-lg shadow-lg border border-border inline-block">
                  <p className="font-semibold text-sm mb-2">Jan 2026</p>
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: 'var(--metric-revenue)' }} />
                      <span className="text-muted-foreground">Revenue:</span>
                      <span className="font-medium">$12,450</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: 'var(--chart-comparison)' }} />
                      <span className="text-muted-foreground">Expenses:</span>
                      <span className="font-medium">$3,200</span>
                    </div>
                  </div>
                </div>
                <div className="bg-card rounded-lg border p-4 flex-1 min-w-[200px]">
                  <p className="text-xs text-muted-foreground font-mono mb-2">Tooltip anatomy</p>
                  <div className="space-y-1 text-xs text-muted-foreground">
                    <p>
                      Container: <code className="bg-muted px-1 rounded">bg-card p-3 rounded-lg shadow-lg border</code>
                    </p>
                    <p>
                      Title: <code className="bg-muted px-1 rounded">font-semibold text-sm mb-2</code>
                    </p>
                    <p>
                      Swatches: <code className="bg-muted px-1 rounded">w-3 h-3 rounded-sm</code>
                    </p>
                    <p>Animation: disabled (instant)</p>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Legend</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Unified bottom legends across all charts. No Recharts default legend — custom rendered.
              </p>
              <div className="bg-card rounded-lg border p-6">
                <div className="flex flex-wrap gap-3 justify-center text-xs">
                  {['Revenue', 'Occupancy', 'Tax', 'Profit'].map((name) => (
                    <div key={name} className="flex items-center gap-1.5">
                      <div className="w-3 h-2.5 rounded-sm" style={{ backgroundColor: `var(--metric-${name.toLowerCase()})` }} />
                      <span className="text-muted-foreground">{name}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 pt-3 border-t border-border text-xs text-muted-foreground font-mono text-center">
                  Swatch: w-3 h-2.5 rounded-sm &middot; Gap: gap-1.5 &middot; Text: text-muted-foreground
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Chart Wrapper States</h3>
              <div className="grid md:grid-cols-3 gap-4">
                <ChartWrapper title="Loading State" loading height={160}>
                  <span />
                </ChartWrapper>
                <ChartWrapper title="Error State" error="Connection timeout" height={160}>
                  <span />
                </ChartWrapper>
                <ChartWrapper title="Empty State" noData noDataMessage="No bookings in period" height={160}>
                  <span />
                </ChartWrapper>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Info Banner</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Optional contextual info banner inside chart cards. Uses{' '}
                <code className="text-xs bg-muted px-1.5 py-0.5 rounded">bg-info-subtle border-info/30</code>.
              </p>
              <div className="bg-info-subtle border border-info/30 rounded-lg p-3">
                <div className="flex items-start">
                  <Info className="size-4 text-info mr-2 mt-0.5" />
                  <div className="text-sm text-info-fg">
                    Platform fees shown are estimates based on standard OTA rates. Actual fees may vary by listing agreement.
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Platform Colors</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Each platform keeps one chart color everywhere. Any two stay distinct in every kind of color vision, in both themes.
              </p>
              <div className="flex gap-3 flex-wrap">
                {PLATFORMS.map((name) => (
                  <div key={name} className="flex items-center gap-2 bg-card rounded-lg border px-3 py-2">
                    <div className="w-4 h-4 rounded-sm" style={{ backgroundColor: `var(${platformColorToken(name)})` }} />
                    <span className="text-sm">{name}</span>
                    <span className="text-xs text-muted-foreground font-mono">{platformColorToken(name)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Section>

        {/* Empty States */}
        <Section title="Empty States">
          <p className="text-sm text-muted-foreground mb-6">
            The logo mark at reduced opacity serves as the branded empty-state icon across charts, tables, and data views.
          </p>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-card rounded-xl border p-8 flex flex-col items-center justify-center text-center">
              <EmptyMark className="w-12 h-12 mb-3" />
              <p className="text-sm font-medium text-muted-foreground">No data available</p>
              <p className="text-xs text-muted-foreground mt-1">Try adjusting your filters</p>
            </div>
            <div className="bg-card rounded-xl border p-8 flex flex-col items-center justify-center text-center">
              <EmptyMark className="w-16 h-16 mb-3" />
              <p className="text-sm font-medium text-muted-foreground">No bookings found</p>
              <p className="text-xs text-muted-foreground mt-1">Data will appear after your first sync</p>
            </div>
            <div className="bg-card rounded-xl border p-8 flex flex-col items-center justify-center text-center">
              <EmptyMark className="w-10 h-10 mb-3" />
              <p className="text-sm font-medium text-muted-foreground">No chart data</p>
            </div>
          </div>
        </Section>

        {/* Interactive Elements */}
        <Section title="Interactive Elements">
          <div className="space-y-8">
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Buttons</h3>
              <div className="flex flex-wrap gap-3 items-center">
                <Button>Primary CTA</Button>
                <Button variant="outline">Outline</Button>
                <Button>Action</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="link">Link</Button>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Header Pattern</h3>
              <p className="text-sm text-muted-foreground mb-3">
                All page headers use sticky positioning with{' '}
                <code className="text-xs bg-muted px-1.5 py-0.5 rounded">backdrop-blur-sm</code> and a bottom border. The wordmark links
                home.
              </p>
              <div className="bg-background/80 backdrop-blur-sm border rounded-xl p-4 flex items-center gap-3">
                <Wordmark form="short" className="w-24" />
                <p className="text-xl font-semibold border-l border-border pl-3">Company name</p>
              </div>
            </div>
          </div>
        </Section>

        {/* Spacing & Radius */}
        <Section title="Spacing & Radius">
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Border Radius</h3>
              <div className="flex flex-wrap items-end gap-4">
                {[
                  { label: 'sm', cls: 'rounded-sm' },
                  { label: 'md', cls: 'rounded-md' },
                  { label: 'lg', cls: 'rounded-lg' },
                  { label: 'xl', cls: 'rounded-xl' },
                  { label: 'full', cls: 'rounded-full' },
                ].map(({ label, cls }) => (
                  <div key={label} className="text-center">
                    <div className={`w-14 h-14 bg-primary/20 border-2 border-primary/40 ${cls}`} />
                    <p className="text-xs text-muted-foreground mt-2">{label}</p>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Elevation</h3>
              <div className="flex flex-wrap items-end gap-4">
                {[
                  { label: 'flat', cls: 'border' },
                  { label: 'sm', cls: 'shadow-sm border' },
                  { label: 'md', cls: 'shadow-md' },
                  { label: 'lg', cls: 'shadow-lg' },
                  { label: '2xl', cls: 'shadow-2xl' },
                ].map(({ label, cls }) => (
                  <div key={label} className="text-center">
                    <div className={`w-14 h-14 bg-card rounded-lg ${cls}`} />
                    <p className="text-xs text-muted-foreground mt-2">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Section>
      </main>

      <Footer />
    </div>
  )
}
