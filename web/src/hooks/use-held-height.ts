import { useLayoutEffect, useRef } from 'react'

// keeps a paginated list as tall as its tallest page, so a short last page doesn't pull the pager
// out from under the pointer. a new set of rows starts over
export const useHeldHeight = <T extends HTMLElement>(page: number, isPaginated: boolean, rows: unknown) => {
  const ref = useRef<T>(null)
  const tallest = useRef(0)

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new set of rows is what starts it over
  useLayoutEffect(() => {
    tallest.current = 0
    if (ref.current) ref.current.style.minHeight = ''
  }, [rows])

  // biome-ignore lint/correctness/useExhaustiveDependencies: every page is measured once it is drawn
  useLayoutEffect(() => {
    if (!ref.current || !isPaginated) return
    tallest.current = Math.max(tallest.current, ref.current.offsetHeight)
    ref.current.style.minHeight = `${tallest.current}px`
  }, [page, isPaginated, rows])

  return ref
}
