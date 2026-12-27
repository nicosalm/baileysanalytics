import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { formatDateISO, startOfYear } from '@baileys/utils'
import type { DashboardTab, DateRange, FilterState, Tag } from '@/types/dashboard'
import type { Season } from '@/types/season'
import { useEarliestBookingDate, useSeasons, useTags } from '@/hooks/use-api'
import { useUpdateParams } from '@/hooks/use-update-params'
import { filterValidUUIDs, isValidDateString } from '@/utils/validation'
import { getComparison, readChoice, writeChoice, type Comparison, type ComparisonChoice } from '@/utils/comparison'
import { getCurrentSeasonDates, getPreviousSeasonDates, hasSeasonStartedThisYear } from '@/utils/season-dates'

type DashboardContextValue = {
  activeTab: DashboardTab
  filters: FilterState
  // what the figures are compared with, if anything
  comparison: Comparison | null
  // null until the owner chooses one
  comparisonChoice: ComparisonChoice | null
  setComparison: (choice: ComparisonChoice) => void
  updateDateRange: (range: DateRange) => void
  toggleTag: (tag: Tag) => void
  toggleProperty: (propertyId: string) => void
  applyGroupSelection: (propertyIds: string[], action: 'add' | 'remove') => void
  clearFilters: () => void
  // false until the opening period is known; tabs wait for it so their first request is the right one
  periodSettled: boolean
}

const DashboardContext = createContext<DashboardContextValue | null>(null)

// for components such as the command palette that also render outside the dashboard
export const useOptionalDashboard = () => useContext(DashboardContext)

export const useDashboard = () => {
  const context = useContext(DashboardContext)
  if (!context) throw new Error('useDashboard must be used within DashboardProvider')
  return context
}

const TABS: readonly DashboardTab[] = ['overview', 'financial', 'properties', 'occupancy', 'guests']

// a tenant with exactly one active season opens on that season, and every other on the year to date
const getOpeningRange = (seasons: Season[] | undefined): DateRange => {
  const active = (seasons ?? []).filter((season) => season.isActive)
  if (active.length === 1) return hasSeasonStartedThisYear(active[0]) ? getCurrentSeasonDates(active[0]) : getPreviousSeasonDates(active[0])
  const today = new Date()
  return { from: formatDateISO(startOfYear(today)), to: formatDateISO(today) }
}

const readDateRange = (params: URLSearchParams, opening: DateRange): DateRange => {
  const read = (key: 'from' | 'to') => {
    const date = params.get(key)
    return date && isValidDateString(date) ? date : opening[key]
  }
  const range = { from: read('from'), to: read('to') }
  return range.from <= range.to ? range : opening
}

const readIds = (list: string | null) => filterValidUUIDs((list ?? '').split(',').filter(Boolean))

const writeIds = (params: URLSearchParams, key: 'tags' | 'properties', ids: string[]) => {
  if (ids.length > 0) params.set(key, ids.join(','))
  else params.delete(key)
}

const toggle = (ids: string[], id: string) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id])

// the dates, filters and comparison live in the URL, so a refresh, the back button and a shared link show the same view
export const DashboardProvider = ({ children }: { children: ReactNode }) => {
  const [searchParams] = useSearchParams()
  const update = useUpdateParams()
  const { pathname } = useLocation()
  const { data: seasons, isLoading: seasonsLoading } = useSeasons()
  const { data: earliestBooking, isLoading: earliestLoading } = useEarliestBookingDate()
  const { data: tags } = useTags()

  const activeTab = TABS.find((tab) => pathname.endsWith(`/${tab}`)) ?? 'overview'

  // once settled it stays settled, so a later refetch never takes the page away
  const [periodSettled, setPeriodSettled] = useState(false)
  if (!periodSettled && !seasonsLoading && !earliestLoading) setPeriodSettled(true)

  const from = searchParams.get('from')
  const to = searchParams.get('to')
  const tagList = searchParams.get('tags')
  const propertyList = searchParams.get('properties')
  const compare = searchParams.get('compare')

  // biome-ignore lint/correctness/useExhaustiveDependencies: from and to are all it reads from the URL
  const dateRange = useMemo(() => readDateRange(searchParams, getOpeningRange(seasons)), [from, to, seasons])
  const selectedTags = useMemo(
    () => readIds(tagList).map((id) => tags?.find((tag) => tag.id === id) ?? { id, name: '', type: 'custom' as const }),
    [tagList, tags],
  )
  const selectedProperties = useMemo(() => readIds(propertyList), [propertyList])
  const filters = useMemo(() => ({ dateRange, selectedTags, selectedProperties }), [dateRange, selectedTags, selectedProperties])

  const comparisonChoice = useMemo(() => readChoice(compare), [compare])
  const comparison = useMemo(
    () =>
      getComparison(dateRange, comparisonChoice, {
        season: seasons?.find((season) => season.isActive),
        earliestBooking,
        today: formatDateISO(new Date()),
      }),
    [dateRange, comparisonChoice, seasons, earliestBooking],
  )

  const updateDateRange = useCallback(
    (range: DateRange) =>
      update((params) => {
        params.set('from', range.from)
        params.set('to', range.to)
      }),
    [update],
  )

  const setComparison = useCallback((choice: ComparisonChoice) => update((params) => params.set('compare', writeChoice(choice))), [update])

  const toggleTag = useCallback(
    (tag: Tag) => update((params) => writeIds(params, 'tags', toggle(readIds(params.get('tags')), tag.id))),
    [update],
  )

  const toggleProperty = useCallback(
    (propertyId: string) => update((params) => writeIds(params, 'properties', toggle(readIds(params.get('properties')), propertyId))),
    [update],
  )

  const applyGroupSelection = useCallback(
    (propertyIds: string[], action: 'add' | 'remove') =>
      update((params) => {
        const others = readIds(params.get('properties')).filter((id) => !propertyIds.includes(id))
        writeIds(params, 'properties', action === 'add' ? [...others, ...propertyIds] : others)
      }),
    [update],
  )

  const clearFilters = useCallback(
    () =>
      update((params) => {
        params.delete('tags')
        params.delete('properties')
      }),
    [update],
  )

  return (
    <DashboardContext.Provider
      value={{
        activeTab,
        filters,
        comparison,
        comparisonChoice,
        setComparison,
        updateDateRange,
        toggleTag,
        toggleProperty,
        applyGroupSelection,
        clearFilters,
        periodSettled,
      }}
    >
      {children}
    </DashboardContext.Provider>
  )
}
