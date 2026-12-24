import type { ComponentProps } from 'react'
import { Link, useLocation } from 'react-router-dom'

// one link for every kind of address: a page, a section of the landing page, or another site
export const SiteLink = ({ to, onClick, ...props }: { to: string } & Omit<ComponentProps<'a'>, 'href'>) => {
  const { pathname } = useLocation()
  if (/^(https?|mailto):/.test(to)) {
    const external = to.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {}
    return <a href={to} onClick={onClick} {...external} {...props} />
  }

  const [path, hash] = to.split('#')
  return (
    <Link
      to={to}
      onClick={(e) => {
        onClick?.(e)
        // the router does nothing when the address is already this one
        if (pathname !== path) return
        if (hash) document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' })
        else window.scrollTo({ top: 0 })
      }}
      {...props}
    />
  )
}
