import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useUpdateParams } from './use-update-params'

const PARAM = 'view'

// the open tab inside a dashboard, kept in the URL so a refresh or a shared link opens the same one.
// the first view is the default and leaves the URL clean
export const useViewParam = <T extends string>(views: readonly T[]) => {
  const [searchParams] = useSearchParams()
  const update = useUpdateParams()
  const view = views.find((name) => name === searchParams.get(PARAM)) ?? views[0]

  const setView = useCallback(
    (next: string) =>
      update((params) => {
        if (next === views[0]) params.delete(PARAM)
        else params.set(PARAM, next)
      }),
    [update, views],
  )

  return [view, setView] as const
}

// a link to another dashboard keeps the dates and filters. its tabs are its own
export const dashboardLink = (tab: string, search: string) => {
  const params = new URLSearchParams(search)
  params.delete(PARAM)
  const query = params.toString()
  return `/dashboard/${tab}${query ? `?${query}` : ''}`
}
