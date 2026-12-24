import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, type LucideIcon } from 'lucide-react'
import { Wordmark } from '@/components/Wordmark'
import { CARD_FLAT, NOTICE_INSET } from '@/lib/layout'
import { cn } from '@/lib/utils'

interface AuthPageProps {
  back?: { to: string; label: string }
  children: ReactNode
}

// the card hangs from a fixed point below the top, so a message appearing in it only pushes down
const AuthPage = ({ back, children }: AuthPageProps) => (
  <main className="min-h-dvh bg-tint px-4 pb-12 pt-10 sm:pt-[12vh]">
    <div className="mx-auto w-full max-w-md">
      <Link to="/" className="mx-auto mb-8 block w-fit" aria-label="Baileys Analytics home">
        <Wordmark className="w-54" />
      </Link>
      <div className={cn(CARD_FLAT, NOTICE_INSET, 'shadow-float')}>{children}</div>
      {back && (
        <Link
          to={back.to}
          className="mx-auto mt-6 flex w-fit items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {back.label}
        </Link>
      )}
    </div>
  </main>
)

interface AuthLayoutProps extends AuthPageProps {
  title: string
  description?: string
}

export const AuthLayout = ({ title, description, children, ...page }: AuthLayoutProps) => (
  <AuthPage {...page}>
    <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
    {description && <p className="mt-2 text-muted-foreground">{description}</p>}
    <div className="mt-6">{children}</div>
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
    <Icon className={cn('mb-4 size-6 text-muted-foreground', iconClassName)} aria-hidden />
    <h1 className="mb-2 text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
    {children}
  </AuthPage>
)

export const FormError = ({ children }: { children: ReactNode }) => (
  <div role="alert" className="rounded-lg border border-danger/30 bg-danger-subtle px-4 py-3 text-sm text-danger-fg">
    {children}
  </div>
)
