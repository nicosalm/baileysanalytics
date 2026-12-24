import { useLayoutEffect, useRef } from 'react'

// centers the current tab in a tab row that scrolls sideways, so it is visible when the page opens on it
export const useCurrentInView = <T extends HTMLElement>(current: string) => {
  const ref = useRef<T>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: the marked tab changes with current
  useLayoutEffect(() => {
    const row = ref.current
    const tab = row?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!row || !tab) return
    const offset = tab.getBoundingClientRect().left - row.getBoundingClientRect().left
    row.scrollLeft += offset - (row.clientWidth - tab.offsetWidth) / 2
  }, [current])
  return ref
}
