import { useCallback } from 'react'
import { useModal } from '@/contexts/modal'
import type { DateGranularity } from '@/utils/chart-helpers'

// opens the dialog for one point of a chart: a month, or the day or week that starts on the date
export const useOpenPeriod = (granularity: DateGranularity) => {
  const { openModal } = useModal()
  return useCallback(
    (date: string) => {
      const [year, month, day] = date.split('-')
      openModal({ type: 'period', year, month, day, granularity })
    },
    [granularity, openModal],
  )
}
