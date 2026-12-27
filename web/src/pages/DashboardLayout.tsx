import { APP_MAIN, PAGE_COLUMN } from '@/lib/layout'
import { useAuth } from '@/contexts/auth'
import { cn } from '@/lib/utils'
import { useCurrentInView } from '@/hooks/use-current-in-view'
import { useDashboard } from '@/contexts/dashboard'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { lazy, Suspense, useState, useEffect, useRef } from 'react'
import { mutate } from 'swr'
import { loadTab } from '@/pages/dashboard-preload'
import { preloadDashboardBatch } from '@/hooks/use-api'
import { useTagIds, usePropertyIds } from '@/hooks/use-dashboard-utils'
import { useUpdateParams } from '@/hooks/use-update-params'
import { dashboardLink } from '@/hooks/use-view-param'

const OverviewDashboard = lazy(() => loadTab.overview().then((m) => ({ default: m.OverviewDashboard })))
const FinancialDashboard = lazy(() => loadTab.financial().then((m) => ({ default: m.FinancialDashboard })))
const PropertiesDashboard = lazy(() => loadTab.properties().then((m) => ({ default: m.PropertiesDashboard })))
const OccupancyDashboard = lazy(() => loadTab.occupancy().then((m) => ({ default: m.OccupancyDashboard })))
const GuestsDashboard = lazy(() => loadTab.guests().then((m) => ({ default: m.GuestsDashboard })))

import { FilterBar } from '@/components/FilterBar'
import { LoadingState } from '@/components/LoadingState'
import type { DashboardTab } from '@/types/dashboard'
import { api } from '@/lib/api'
import { Footer } from '@/components/Footer'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { FirstImport } from '@/components/onboarding/FirstImport'
import { Button } from '@/components/ui/button'
import { AppHeader } from '@/components/AppHeader'
import { usePageTitle } from '@/hooks/use-page-title'

const tabConfig: Array<{ id: DashboardTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'financial', label: 'Financials' },
  { id: 'properties', label: 'Properties' },
  { id: 'occupancy', label: 'Occupancy' },
  { id: 'guests', label: 'Guests' },
]

const DashboardContent = () => {
  const { activeTab, periodSettled, filters, comparison } = useDashboard()
  const tagIds = useTagIds()
  const propertyIds = usePropertyIds()

  // the first request starts as soon as the period is known, not after the tab and its chart library load
  const preloaded = useRef(false)
  useEffect(() => {
    if (!periodSettled || preloaded.current) return
    preloaded.current = true
    preloadDashboardBatch(
      activeTab,
      filters.dateRange.from,
      filters.dateRange.to,
      tagIds,
      comparison?.range.from,
      comparison?.range.to,
      propertyIds,
    )
  }, [periodSettled, activeTab, filters.dateRange, tagIds, comparison, propertyIds])

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewDashboard />
      case 'financial':
        return <FinancialDashboard />
      case 'properties':
        return <PropertiesDashboard />
      case 'occupancy':
        return <OccupancyDashboard />
      case 'guests':
        return <GuestsDashboard />
      default:
        return <OverviewDashboard />
    }
  }

  return (
    <ErrorBoundary level="section" resetKeys={[activeTab]}>
      {/* the key gives each dashboard its own boundary, so a slow one shows the loading symbol at once */}
      <Suspense key={activeTab} fallback={<LoadingState />}>
        {periodSettled ? renderContent() : <LoadingState />}
      </Suspense>
    </ErrorBoundary>
  )
}

const DashboardNav = () => {
  const { activeTab } = useDashboard()
  const location = useLocation()
  const tabRow = useCurrentInView<HTMLElement>(activeTab)

  return (
    <nav ref={tabRow} className="flex items-stretch gap-1 overflow-x-auto scrollbar-hide" aria-label="Dashboards">
      {tabConfig.map(({ id, label }) => {
        const active = activeTab === id
        return (
          <Link
            key={id}
            to={dashboardLink(id, location.search)}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative inline-flex items-center whitespace-nowrap px-3 text-sm font-medium transition-colors',
              'after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 after:rounded-full after:transition-colors',
              active ? 'text-foreground after:bg-primary' : 'text-muted-foreground hover:text-foreground after:bg-transparent',
            )}
          >
            {label}
          </Link>
        )
      })}
    </nav>
  )
}

export const DashboardLayout = () => {
  const { activeTab } = useDashboard()
  const tabLabel = tabConfig.find((t) => t.id === activeTab)?.label || 'Dashboard'
  usePageTitle(tabLabel)
  const { state } = useAuth()
  const [searchParams] = useSearchParams()
  const updateParams = useUpdateParams()
  const [importing, setImporting] = useState<'setup' | 'again' | null>(null)
  const syncChecked = useRef(false)
  const syncParam = searchParams.get('sync')

  // the address says when to import: after connecting OwnerRez, or from Settings
  useEffect(() => {
    if (!syncParam) return
    setImporting(syncParam === 'again' ? 'again' : 'setup')
    updateParams((params) => params.delete('sync'))
  }, [syncParam, updateParams])

  // an import cut short, such as by closing the page, starts over on the next visit
  useEffect(() => {
    if (syncChecked.current || importing) return
    if (state.status !== 'authenticated') return
    if (!state.user.hasOwnerRezConnection || state.user.isDemo) return

    syncChecked.current = true
    api
      .request<{ needed: boolean; completed: boolean }>('/sync/status')
      .then((result) => {
        if (result.success && result.data.needed && !result.data.completed) setImporting('setup')
      })
      .catch(() => {})
  }, [state, importing])

  if (state.status !== 'authenticated') return null

  const { user } = state
  const isDemo = user.isDemo === true

  if (importing) {
    return (
      <FirstImport
        isSetup={importing === 'setup'}
        onComplete={() => {
          setImporting(null)
          // everything read before the import is out of date
          mutate(() => true)
        }}
      />
    )
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader nav={<DashboardNav />}>
        {isDemo && (
          <Button asChild className="hidden sm:inline-flex">
            <Link to="/signup">Sign up</Link>
          </Button>
        )}
      </AppHeader>

      <div className="border-b border-border bg-background md:hidden">
        <div className={cn(PAGE_COLUMN, 'flex h-11 items-stretch')}>
          <DashboardNav />
        </div>
      </div>

      <FilterBar />

      <main className={cn(APP_MAIN, 'min-h-dvh')}>
        <h1 className="sr-only">{tabLabel}</h1>
        <DashboardContent />
      </main>

      <Footer />
    </div>
  )
}
