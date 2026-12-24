import type React from 'react'
import { CARD, CARD_INSET, NOTICE_INSET } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { AlertCircle, Info } from 'lucide-react'
import { ResponsiveContainer } from 'recharts'
import { ChartErrorBoundary } from './ChartErrorBoundary'
import { LoadingState } from '@/components/LoadingState'
import { EmptyMark } from '@/components/EmptyMark'

export interface ChartWrapperProps {
  title: string
  subtitle?: string
  children: React.ReactNode
  loading?: boolean
  error?: string | null
  noData?: boolean
  noDataMessage?: string
  height?: number | string
  className?: string
  actions?: React.ReactNode
  controls?: React.ReactNode
  tooltip?: string
  info?: string
  responsive?: boolean
  padding?: 'sm' | 'md' | 'lg'
}

export const ChartWrapper: React.FC<ChartWrapperProps> = ({
  title,
  subtitle,
  children,
  loading = false,
  error = null,
  noData = false,
  noDataMessage = 'No data available',
  height = 300,
  className,
  actions,
  controls,
  tooltip,
  info,
  responsive = true,
  padding = 'md',
}) => {
  const paddingClasses = {
    sm: 'p-4',
    md: CARD_INSET,
    lg: NOTICE_INSET,
  }

  const heightValue = typeof height === 'number' ? `${height}px` : height
  const baseCard = cn(CARD, paddingClasses[padding], className)

  if (loading) {
    return (
      <div className={baseCard}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <h2 className="text-lg font-semibold">{title}</h2>
          </div>
        </div>
        <div className="flex items-center justify-center" style={{ height: heightValue }}>
          <LoadingState />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={baseCard}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <h2 className="text-lg font-semibold">{title}</h2>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center text-danger-fg" style={{ height: heightValue }}>
          <AlertCircle className="size-6 mb-2" />
          <p className="text-sm font-medium">Error loading chart</p>
          <p className="text-xs mt-1">{error}</p>
        </div>
      </div>
    )
  }

  if (noData) {
    return (
      <div className={baseCard}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <h2 className="text-lg font-semibold">{title}</h2>
          </div>
          {actions}
        </div>
        {controls && <div className="mb-4">{controls}</div>}
        <div className="flex flex-col items-center justify-center text-muted-foreground" style={{ height: heightValue }}>
          <EmptyMark className="w-12 h-12 mb-2" />
          <p className="text-sm font-medium">{noDataMessage}</p>
        </div>
      </div>
    )
  }

  return (
    <div className={baseCard} title={tooltip}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
          </div>
        </div>
        {actions}
      </div>
      {controls && <div className="mb-4">{controls}</div>}

      {info && (
        <div className="bg-info-subtle border border-info/30 rounded-lg p-3 mb-4">
          <div className="flex items-start">
            <Info className="size-4 text-info mr-2 mt-0.5" />
            <div className="text-sm text-info-fg">{info}</div>
          </div>
        </div>
      )}

      <ChartErrorBoundary chartName={title} height={typeof height === 'number' ? height : 300}>
        {responsive ? (
          <div style={{ height: heightValue }}>
            <ResponsiveContainer width="100%" height="100%">
              {children as React.ReactElement}
            </ResponsiveContainer>
          </div>
        ) : (
          <div style={{ height: heightValue }} className="overflow-x-auto">
            {children}
          </div>
        )}
      </ChartErrorBoundary>
    </div>
  )
}
