import { useEffect, useMemo } from 'react'
import { useToast } from '@/contexts/toast'
import { useDashboard } from '@/contexts/dashboard'

/**
 * Extracts tag IDs from selected tags with memoization
 */
export function useTagIds() {
  const { filters } = useDashboard()
  return useMemo(() => filters.selectedTags.map((t) => t.id), [filters.selectedTags])
}

/**
 * Extracts selected property IDs with memoization
 */
export function usePropertyIds() {
  const { filters } = useDashboard()
  return useMemo(() => filters.selectedProperties, [filters.selectedProperties])
}

/**
 * Handles error display with consistent toast notifications
 */
export function useErrorToast(error: Error | undefined, messagePrefix: string = 'Error') {
  const { addToast } = useToast()

  useEffect(() => {
    if (error) {
      const message = error.message ? `${messagePrefix}: ${error.message}` : `${messagePrefix}: An unexpected error occurred`
      addToast('error', message)
    }
  }, [error?.message, addToast, messagePrefix])
}

/**
 * Computes a short formatted date range string for comparison periods
 */
