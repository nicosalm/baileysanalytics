import { useState } from 'react'
import { formatCurrency, safeDivide } from '@baileys/utils'
import { CARD, CARD_INSET } from '@/lib/layout'
import { cn } from '@/lib/utils'
import type { OccupancyByProperty } from '@/types/api'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { getOpenNightsLeft } from '@/lib/open-nights'

interface OpenNightsCalculatorProps {
  byProperty: OccupancyByProperty[]
  dateRange: { from: string; to: string }
}

const ALL_PROPERTIES = 'all'
const DEFAULT_PERCENT_FILLED = 50
const PERCENT_STEP = 5
const RATE_PATTERN = /^\d*\.?\d*$/

export const OpenNightsCalculator = ({ byProperty, dateRange }: OpenNightsCalculatorProps) => {
  const [propertyId, setPropertyId] = useState(ALL_PROPERTIES)
  const [rateInput, setRateInput] = useState('')
  const [percentFilled, setPercentFilled] = useState(DEFAULT_PERCENT_FILLED)

  const sum = (rows: OccupancyByProperty[], pick: (p: OccupancyByProperty) => number) => rows.reduce((total, p) => total + pick(p), 0)
  const countOpen = (rows: OccupancyByProperty[]) =>
    getOpenNightsLeft(
      sum(rows, (p) => p.availableNights - p.bookedNights),
      dateRange,
    )

  // nothing left to sell in these dates
  if (countOpen(byProperty) === 0) return null

  const selected = propertyId === ALL_PROPERTIES ? byProperty : byProperty.filter((p) => p.propertyId === propertyId)
  const openNights = countOpen(selected)
  const bookedNights = sum(selected, (p) => p.bookedNights)
  const averageRate = Math.round(
    safeDivide(
      sum(selected, (p) => p.bookedNights * p.avgNightlyRate),
      bookedNights,
    ),
  )
  const rate = rateInput === '' ? averageRate : Number.parseFloat(rateInput) || 0
  const nightsFilled = Math.round((openNights * percentFilled) / 100)

  const handlePropertyChange = (id: string) => {
    setPropertyId(id)
    setRateInput('')
  }

  return (
    <section className={cn(CARD, CARD_INSET)}>
      <h2 className="text-lg font-semibold">What your open nights could earn</h2>
      <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center">
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="open-nights-property" className="mb-1.5">
                Property
              </Label>
              <Select value={propertyId} onValueChange={handlePropertyChange}>
                <SelectTrigger id="open-nights-property" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_PROPERTIES}>All properties</SelectItem>
                  {byProperty.map((p) => (
                    <SelectItem key={p.propertyId} value={p.propertyId}>
                      {p.propertyName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="open-nights-rate" className="mb-1.5">
                Nightly rate
              </Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">$</span>
                <Input
                  id="open-nights-rate"
                  inputMode="decimal"
                  value={rateInput}
                  onChange={(e) => RATE_PATTERN.test(e.target.value) && setRateInput(e.target.value)}
                  placeholder={String(averageRate)}
                  className="pl-7 tabular-nums"
                />
              </div>
            </div>
          </div>
          <div>
            <div className="mb-1.5 flex items-baseline justify-between gap-4">
              <Label htmlFor="open-nights-filled">Open nights you expect to book</Label>
              <span className="text-sm tabular-nums text-muted-foreground">
                {nightsFilled.toLocaleString()} of {openNights.toLocaleString()}
              </span>
            </div>
            <input
              id="open-nights-filled"
              type="range"
              min={0}
              max={100}
              step={PERCENT_STEP}
              value={percentFilled}
              onChange={(e) => setPercentFilled(Number(e.target.value))}
              aria-valuetext={`${nightsFilled} of ${openNights} nights`}
              className="h-6 w-full cursor-pointer accent-primary"
            />
          </div>
        </div>
        <div className="rounded-lg bg-muted/50 p-4" aria-live="polite">
          <p className="text-sm text-muted-foreground">You could earn</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">{formatCurrency(nightsFilled * rate)}</p>
        </div>
      </div>
    </section>
  )
}
