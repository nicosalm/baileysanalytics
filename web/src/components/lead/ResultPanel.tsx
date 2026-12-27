import { Link } from 'react-router-dom'
import { formatDollars } from '@baileys/utils'
import { METRIC_DEFINITIONS } from '@/lib/metric-definitions'
import type { Comparison } from '@/utils/comparison'
import { LeadChange, LeadPanel, ShareBar } from './LeadPanel'

export interface Result {
  revenue: number
  platformFees: number
  taxes: number
  operatingExpenses: number
  netRevenue: number
  operatingProfit: number
}

interface ResultPanelProps {
  result: Result
  comparison: Comparison | null
  // the same figure for the dates compared with, when there is one
  previous?: number
  onOpen?: () => void
}

const describe = (result: Result) => {
  const hasExpenses = result.operatingExpenses > 0
  return {
    hasExpenses,
    label: hasExpenses ? 'Operating profit' : 'Net revenue',
    kept: hasExpenses ? result.operatingProfit : result.netRevenue,
  }
}

const part = (label: string, value: number) => ({ label, value, display: formatDollars(value) })

interface ResultShareProps {
  result: Result
  // the headline above is already what was kept, so its row gives only the share
  isHeadlined?: boolean
}

// where the revenue went, as one bar with its amounts
export const ResultShare = ({ result, isHeadlined = false }: ResultShareProps) => {
  const { label, kept } = describe(result)
  return (
    <ShareBar
      heading={
        <>
          {kept < 0 ? 'Costs were more than the' : 'From'}{' '}
          <span className="font-semibold text-foreground tabular-nums">{formatDollars(result.revenue)}</span> in revenue
        </>
      }
      // in a loss nothing is kept, so the bar shows only where the money went
      hasLead={kept > 0}
      fill="bg-metric-profit"
      className="@lg:grid-cols-4"
      total={result.revenue}
      parts={[
        ...(kept > 0 ? [{ ...part(label, kept), ...(isHeadlined && { display: undefined }) }] : []),
        part('Operating expenses', result.operatingExpenses),
        part('Taxes', result.taxes),
        part('Platform fees', result.platformFees),
      ]}
    />
  )
}

// what the owner kept, how that compares, and where the rest of the revenue went
export const ResultPanel = ({ result, comparison, previous, onOpen }: ResultPanelProps) => {
  const { hasExpenses, label, kept } = describe(result)

  return (
    <LeadPanel
      label={label}
      tooltip={hasExpenses ? METRIC_DEFINITIONS.operatingProfit : METRIC_DEFINITIONS.netRevenue}
      value={formatDollars(kept)}
      isNegative={kept < 0}
      note={
        comparison && previous && previous > 0 ? (
          <LeadChange value={kept} previous={previous} comparison={comparison} format={formatDollars} />
        ) : undefined
      }
      action={onOpen && { label: 'Financials', onClick: onOpen }}
    >
      <ResultShare result={result} isHeadlined />
      {!hasExpenses && (
        <p className="mt-4 text-sm text-muted-foreground">
          <Link to="/settings?tab=expenses" className="font-medium text-foreground underline underline-offset-4">
            Add your operating expenses
          </Link>{' '}
          to see your profit.
        </p>
      )}
    </LeadPanel>
  )
}
