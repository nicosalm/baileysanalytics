import { useState, useEffect, useRef } from 'react'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/contexts/auth'
import { hasAccount, isDemoSession } from '@/lib/session'
import { useToast } from '@/contexts/toast'
import { Button } from '@/components/ui/button'
import { PasswordInput } from '@/components/PasswordInput'
import { AuthLayout, FormError } from '@/components/auth/AuthLayout'
import { EmailField } from '@/components/auth/EmailField'
import { OAuthButtons } from '@/components/auth/OAuthButtons'
import { ResendConfirmation } from '@/components/auth/ResendConfirmation'
import { usePageTitle } from '@/hooks/use-page-title'

export const Login = () => {
  usePageTitle('Log In')
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { login, signInAsDemo, logout, state } = useAuth()
  const { addToast } = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<'invalid' | 'unconfirmed' | null>(null)
  const [demoLoading, setDemoLoading] = useState(false)
  const hasShownSuccessToast = useRef(false)
  const hasShownOAuthSuccess = useRef(false)
  const endedDemo = useRef(false)

  // check for oauth success message
  useEffect(() => {
    if (searchParams.get('oauth') === 'success' && !hasShownOAuthSuccess.current) {
      addToast('success', 'OwnerRez connected successfully!')
      hasShownOAuthSuccess.current = true
      // If user is authenticated, they just connected OwnerRez, trigger sync
      if (hasAccount(state)) {
        navigate('/dashboard/overview?sync=initial', { replace: true })
      }
    }
  }, [searchParams, addToast, state, navigate])

  // an account goes straight to the dashboard; a demo visitor came here to sign in, so the
  // demo session quietly ends instead
  useEffect(() => {
    if (hasAccount(state)) {
      navigate('/dashboard/overview', { replace: true })
    } else if (isDemoSession(state) && !endedDemo.current) {
      endedDemo.current = true
      logout()
    }
  }, [state, navigate, logout])

  // handle success toast separately
  useEffect(() => {
    if (state.status === 'authenticated' && loading && !hasShownSuccessToast.current) {
      addToast('success', 'Welcome back!')
      hasShownSuccessToast.current = true
      setLoading(false)
    }
  }, [state.status, loading, addToast])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    setError(null)
    setLoading(true)
    hasShownSuccessToast.current = false
    const result = await login(email, password)

    if (!result.success) {
      setLoading(false)
      setError(result.reason)
    }
    // if success, the useEffect above will handle navigation
  }

  const handleTryDemo = async () => {
    setDemoLoading(true)
    // this demo session is wanted, so the effect above must not end it
    endedDemo.current = true
    const success = await signInAsDemo()
    if (success) {
      navigate('/dashboard/overview', { replace: true })
    } else {
      setDemoLoading(false)
      addToast('error', 'Failed to start demo. Please try again.')
    }
  }

  return (
    <AuthLayout title="Welcome back" back={{ to: '/', label: 'Back to home' }}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <EmailField value={email} onChange={(e) => setEmail(e.target.value)} />
        <PasswordInput
          id="password"
          label="Password"
          autoComplete="current-password"
          className="h-11"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm text-primary hover:text-primary/90 font-medium">
            Forgot password?
          </Link>
        </div>
        {error === 'invalid' && <FormError>That email and password don't match. Check them and try again.</FormError>}
        {error === 'unconfirmed' && (
          <FormError>
            <p className="mb-3">Confirm your email first. The link is in the message we sent when you signed up.</p>
            <ResendConfirmation email={email} />
          </FormError>
        )}
        <Button type="submit" loading={loading} loadingText="Signing in..." className="w-full h-11">
          Sign in
        </Button>
      </form>

      <OAuthButtons />

      <div className="mt-6 text-center">
        <button
          type="button"
          onClick={handleTryDemo}
          disabled={demoLoading}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50 cursor-pointer"
        >
          {demoLoading ? 'Opening demo...' : 'Or explore the demo with sample data'}
        </button>
      </div>

      <p className="mt-4 text-center text-muted-foreground">
        Don't have an account?{' '}
        <Link to="/signup" className="font-medium text-primary underline-offset-4 hover:underline">
          Sign up
        </Link>
      </p>
    </AuthLayout>
  )
}
