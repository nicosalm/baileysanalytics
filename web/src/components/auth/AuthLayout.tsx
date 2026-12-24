import '@/styles/newsreader.css'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, type LucideIcon } from 'lucide-react'
import { BRAND } from '@/constants'
import { Logo } from '@/components/Logo'
import { cn } from '@/lib/utils'

const AuthPage = ({ children }: { children: ReactNode }) => (
  <main className="min-h-screen bg-background flex flex-col justify-center px-6 py-8 sm:px-8">
    <div className="max-w-md w-full mx-auto">{children}</div>
  </main>
)

interface AuthLayoutProps {
  title: string
  description?: string
  back: { to: string; label: string }
  children: ReactNode
}

export const AuthLayout = ({ title, description, back, children }: AuthLayoutProps) => (
  <AuthPage>
    <Link to={back.to} className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors mb-8">
      <ArrowLeft className="w-4 h-4 mr-1" aria-hidden />
      {back.label}
    </Link>
    <div className="flex items-center mb-8">
      <Logo />
      <p className="text-xl font-semibold text-foreground ml-3">{BRAND.name}</p>
    </div>
    <div className="mb-8">
      <h1 className="landing-serif text-3xl font-semibold text-foreground">{title}</h1>
      {description && <p className="mt-2 text-muted-foreground">{description}</p>}
    </div>
    {children}
  </AuthPage>
)

interface AuthNoticeProps {
  icon: LucideIcon
  iconClassName?: string
  title: string
  children: ReactNode
}

// a finished or blocked step: check your email, password reset, expired link
export const AuthNotice = ({ icon: Icon, iconClassName, title, children }: AuthNoticeProps) => (
  <AuthPage>
    <div className="bg-card rounded-xl shadow-sm border border-border p-8 text-center">
      <Icon className={cn('mx-auto mb-4 size-6 text-muted-foreground', iconClassName)} aria-hidden />
      <h1 className="text-xl font-semibold text-foreground mb-2">{title}</h1>
      {children}
    </div>
  </AuthPage>
)

export const FormError = ({ children }: { children: ReactNode }) => (
  <div role="alert" className="bg-danger-subtle border border-danger/30 text-danger-fg px-4 py-3 rounded-lg text-sm">
    {children}
  </div>
)
