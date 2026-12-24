import { Link } from 'react-router-dom'
import { formatCurrency } from '@baileys/utils'
import { METRIC_DEFINITIONS } from '@/lib/metric-definitions'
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
  // the same figure for the period compared with, when there is one
  previous?: { value: number; label: string }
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

const part = (label: string, value: number) => ({ label, value, display: formatCurrency(value) })

// where the revenue went, as one bar with its amounts
export const ResultShare = ({ result }: { result: Result }) => {
  const { label, kept } = describe(result)
  return (
    <ShareBar
      heading={
        <>
          {kept < 0 ? 'Costs were more than the' : 'From'}{' '}
          <span className="font-semibold text-foreground tabular-nums">{formatCurrency(result.revenue)}</span> in revenue
        </>
      }
      // in a loss nothing is kept, so the bar shows only where the money went
      hasLead={kept > 0}
      fill="bg-metric-profit"
      className="sm:grid-cols-4"
      total={result.revenue}
      parts={[
        ...(kept > 0 ? [part(label, kept)] : []),
        part('Operating expenses', result.operatingExpenses),
        part('Taxes', result.taxes),
        part('Platform fees', result.platformFees),
      ]}
    />
  )
}

// what the owner kept, how that compares, and where the rest of the revenue went
export const ResultPanel = ({ result, previous, onOpen }: ResultPanelProps) => {
  const { hasExpenses, label, kept } = describe(result)

  return (
    <LeadPanel
      label={label}
      tooltip={hasExpenses ? METRIC_DEFINITIONS.operatingProfit : METRIC_DEFINITIONS.netRevenue}
      value={formatCurrency(kept)}
      isNegative={kept < 0}
      note={previous && <LeadChange value={kept} previous={previous} format={formatCurrency} />}
      action={onOpen && { label: 'Financials', onClick: onOpen }}
    >
      <ResultShare result={result} />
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
