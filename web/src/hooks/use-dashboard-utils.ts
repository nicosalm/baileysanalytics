import { useMemo } from 'react'
import { useDashboard } from '@/contexts/dashboard'

export function useTagIds() {
  const { filters } = useDashboard()
  return useMemo(() => filters.selectedTags.map((t) => t.id), [filters.selectedTags])
}

export function usePropertyIds() {
  return useDashboard().filters.selectedProperties
}
