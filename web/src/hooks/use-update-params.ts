import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

// changes the query string in place. it starts from the address bar rather than the last render,
// so two quick changes both count
export const useUpdateParams = () => {
  const navigate = useNavigate()
  return useCallback(
    (change: (params: URLSearchParams) => void) => {
      const params = new URLSearchParams(window.location.search)
      change(params)
      navigate({ search: params.toString() }, { replace: true })
    },
    [navigate],
  )
}
