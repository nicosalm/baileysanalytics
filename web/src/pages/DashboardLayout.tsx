import { APP_MAIN } from '@/lib/layout'
import { useAuth } from '@/contexts/auth'
import { cn } from '@/lib/utils'
import { useCurrentInView } from '@/hooks/use-current-in-view'
import { useDashboard } from '@/contexts/dashboard'
import { useNavigate, Link, useLocation, useSearchParams } from 'react-router-dom'
import { Menu } from 'lucide-react'
import { lazy, Suspense, useState, useEffect, useRef } from 'react'
import { mutate } from 'swr'
import { Sheet, SheetTrigger, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { loadTab } from '@/pages/dashboard-preload'
import { preloadDashboardBatch } from '@/hooks/use-api'
import { useTagIds, usePropertyIds } from '@/hooks/use-dashboard-utils'
import { useUpdateParams } from '@/hooks/use-update-params'

const OverviewDashboard = lazy(() => loadTab.overview().then((m) => ({ default: m.OverviewDashboard })))
const FinancialDashboard = lazy(() => loadTab.financial().then((m) => ({ default: m.FinancialDashboard })))
const PropertiesDashboard = lazy(() => loadTab.properties().then((m) => ({ default: m.PropertiesDashboard })))
const OccupancyDashboard = lazy(() => loadTab.occupancy().then((m) => ({ default: m.OccupancyDashboard })))
const GuestsDashboard = lazy(() => loadTab.guests().then((m) => ({ default: m.GuestsDashboard })))

import { FilterBar, MobileFilterControls } from '@/components/FilterBar'
import { LoadingState } from '@/components/LoadingState'
import type { DashboardTab } from '@/types/dashboard'
import { api } from '@/lib/api'
import { Footer } from '@/components/Footer'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { FirstImport } from '@/components/onboarding/FirstImport'
import { Button } from '@/components/ui/button'
import { AppHeader } from '@/components/AppHeader'
import { usePageTitle } from '@/hooks/use-page-title'
import { useToast } from '@/contexts/toast'

const tabConfig: Array<{ id: DashboardTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'financial', label: 'Financials' },
  { id: 'properties', label: 'Properties' },
  { id: 'occupancy', label: 'Occupancy' },
  { id: 'guests', label: 'Guests' },
]

const DashboardContent = () => {
  const { activeTab, periodSettled, filters, comparisonRange } = useDashboard()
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
      comparisonRange?.from,
      comparisonRange?.to,
      propertyIds,
    )
  }, [periodSettled, activeTab, filters.dateRange, tagIds, comparisonRange, propertyIds])
  const { addToast } = useToast()
  const [fadeKey, setFadeKey] = useState(activeTab)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    if (activeTab !== fadeKey) {
      setVisible(false)
      const timeout = setTimeout(() => {
        setFadeKey(activeTab)
        setVisible(true)
      }, 150)
      return () => clearTimeout(timeout)
    }
  }, [activeTab, fadeKey])

  const renderContent = () => {
    switch (fadeKey) {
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
    <ErrorBoundary
      level="section"
      resetKeys={[fadeKey]}
      onError={(error) => {
        addToast('error', `Failed to load ${fadeKey} dashboard. Try refreshing.`)
        if (import.meta.env.DEV) {
          console.error(`Dashboard error in ${fadeKey} tab:`, error)
        }
      }}
    >
      <div className={`transition-opacity duration-150 ${visible ? 'opacity-100' : 'opacity-0'}`}>
        <Suspense fallback={<LoadingState />}>{periodSettled ? renderContent() : <LoadingState />}</Suspense>
      </div>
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
            to={`/dashboard/${id}${location.search}`}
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
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const updateParams = useUpdateParams()
  const [importing, setImporting] = useState<'setup' | 'again' | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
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

  const handleMobileTabClick = (tabId: DashboardTab) => {
    const currentParams = new URLSearchParams(location.search)
    const newPath = `/dashboard/${tabId}${currentParams.toString() ? `?${currentParams.toString()}` : ''}`
    navigate(newPath)
    setMobileMenuOpen(false)
  }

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
    <>
      <div className="min-h-screen bg-background flex flex-col">
        <AppHeader
          nav={<DashboardNav />}
          menu={
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="text-muted-foreground md:hidden" aria-label="Open menu">
                  <Menu className="size-5" aria-hidden />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80 overflow-y-auto p-0 gap-0 pt-10">
                <SheetTitle className="sr-only">Menu</SheetTitle>
                <div className="px-4 py-3">
                  <p className="text-xs font-medium text-muted-foreground mb-1.5 px-2.5">Dashboards</p>
                  <nav className="flex flex-col gap-0.5" aria-label="Dashboard tabs">
                    {tabConfig.map(({ id, label }) => (
                      <button
                        type="button"
                        key={id}
                        onClick={() => handleMobileTabClick(id)}
                        className={cn(
                          'flex items-center gap-3 px-2.5 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer text-left',
                          activeTab === id ? 'bg-accent text-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50',
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </nav>
                </div>

                <div className="h-px bg-border" />

                <div className="px-4 py-3">
                  <p className="text-xs font-medium text-muted-foreground mb-1.5 px-2.5">Filters</p>
                  <MobileFilterControls />
                </div>
              </SheetContent>
            </Sheet>
          }
        >
          {isDemo && (
            <Button asChild className="hidden sm:inline-flex">
              <Link to="/signup">Sign up</Link>
            </Button>
          )}
        </AppHeader>

        <FilterBar />

        <main className={cn(APP_MAIN, 'min-h-dvh')}>
          <h1 className="sr-only">{tabLabel}</h1>
          <DashboardContent />
        </main>

        <Footer />
      </div>
    </>
  )
}
