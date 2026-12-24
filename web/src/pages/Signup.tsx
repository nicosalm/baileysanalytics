import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/contexts/auth'
import { isDemoSession } from '@/lib/session'
import { Button } from '@/components/ui/button'
import { PasswordInput } from '@/components/PasswordInput'
import { PasswordRequirements } from '@/components/PasswordRequirements'
import { AuthLayout, AuthNotice, FormError } from '@/components/auth/AuthLayout'
import { EmailField } from '@/components/auth/EmailField'
import { OAuthButtons } from '@/components/auth/OAuthButtons'
import { ResendConfirmation } from '@/components/auth/ResendConfirmation'
import { Mail } from 'lucide-react'
import { validatePassword } from '@/utils/password'
import { usePageTitle } from '@/hooks/use-page-title'

export const Signup = () => {
  usePageTitle('Sign up')
  const { signup, logout, state } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [signupSuccess, setSignupSuccess] = useState(false)

  // a demo visitor signing up gets a real account, so the demo session quietly ends here
  const endedDemo = useRef(false)
  useEffect(() => {
    if (isDemoSession(state) && !endedDemo.current) {
      endedDemo.current = true
      logout()
    }
  }, [state, logout])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    const validation = validatePassword(password)
    if (!validation.isValid) {
      setError(validation.errors[0])
      return
    }

    setLoading(true)
    const result = await signup(email, password)
    setLoading(false)

    if (result.success) {
      // Show confirmation message instead of auto-navigating since email confirmation is required
      setSignupSuccess(true)
    } else {
      setError(result.error || 'Failed to create account')
    }
  }

  if (signupSuccess) {
    return (
      <AuthNotice icon={Mail} title="Check your email">
        <p className="text-muted-foreground">We sent a confirmation link to</p>
        <p className="mt-1 mb-6 font-medium text-foreground break-words">{email}</p>
        <p className="text-sm text-muted-foreground mb-4">Open it to activate your account. If it isn't there, check your spam folder.</p>
        <ResendConfirmation email={email} justSent />
        <p className="mt-6 text-sm">
          <Link to="/login" className="font-medium text-primary underline-offset-4 hover:underline">
            Back to login
          </Link>
        </p>
      </AuthNotice>
    )
  }

  return (
    <AuthLayout title="Create your account" back={{ to: '/', label: 'Back to home' }}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <EmailField value={email} onChange={(e) => setEmail(e.target.value)} />
        <div>
          <PasswordInput
            id="password"
            label="Password"
            autoComplete="new-password"
            className="h-11"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {password && (
            <div className="mt-3 p-3 bg-muted/40 rounded-lg border border-border">
              <PasswordRequirements password={password} />
            </div>
          )}
        </div>
        <PasswordInput
          id="confirmPassword"
          label="Confirm password"
          autoComplete="new-password"
          className="h-11"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />
        {error && <FormError>{error}</FormError>}
        <Button type="submit" loading={loading} loadingText="Creating account..." className="w-full h-11">
          Create account
        </Button>
      </form>

      <OAuthButtons />

      <p className="mt-6 text-center text-sm text-muted-foreground">
        By creating an account, you agree to our{' '}
        <Link to="/terms" className="text-primary underline underline-offset-4">
          Terms of Service
        </Link>{' '}
        and{' '}
        <Link to="/privacy" className="text-primary underline underline-offset-4">
          Privacy Policy
        </Link>
        .
      </p>
      <p className="mt-6 text-center text-muted-foreground">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-primary underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  )
}
