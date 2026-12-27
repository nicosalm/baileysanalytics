import type { ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { EmptyMark } from '@/components/EmptyMark'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { CARD, CARD_INSET } from '@/lib/layout'
import { cn } from '@/lib/utils'

interface ChartWrapperProps {
  title: string
  // a chart needs a height to fill; a list sets its own
  height: number | 'auto'
  noData?: boolean
  noDataMessage?: string
  actions?: ReactNode
  controls?: ReactNode
  children: ReactNode
}

const MESSAGE = 'flex flex-col items-center justify-center text-sm font-medium text-muted-foreground'
const MESSAGE_HEIGHT = 260

// the card around a chart: its title, its controls, and what it says when there is nothing to draw
export const ChartWrapper = ({
  title,
  height,
  noData = false,
  noDataMessage = 'Nothing in these dates',
  actions,
  controls,
  children,
}: ChartWrapperProps) => {
  const style = { height: height === 'auto' ? MESSAGE_HEIGHT : height }
  return (
    <section className={cn(CARD, CARD_INSET)}>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        {actions}
      </div>
      {controls && <div className="mb-4">{controls}</div>}
      {noData ? (
        <div className={MESSAGE} style={style}>
          <EmptyMark className="mb-2 h-12 w-12" />
          {noDataMessage}
        </div>
      ) : (
        <ErrorBoundary
          level="component"
          fallback={
            <div className={MESSAGE} style={style}>
              <AlertTriangle className="mb-2 size-6" aria-hidden />
              This part didn't load.
            </div>
          }
        >
          <div className={height === 'auto' ? undefined : 'overflow-x-auto'} style={{ height }}>
            {children}
          </div>
        </ErrorBoundary>
      )}
    </section>
  )
}
