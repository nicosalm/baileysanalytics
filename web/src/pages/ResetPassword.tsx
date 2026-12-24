import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabaseAuth } from '@/lib/supabase'
import { CheckCircle, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LoadingState } from '@/components/LoadingState'
import { PasswordInput } from '@/components/PasswordInput'
import { PasswordRequirements } from '@/components/PasswordRequirements'
import { AuthLayout, AuthNotice, FormError } from '@/components/auth/AuthLayout'
import { usePageTitle } from '@/hooks/use-page-title'
import { validatePassword } from '@/utils/password'

export const ResetPassword = () => {
  usePageTitle('Reset password')
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [tokenValid, setTokenValid] = useState<boolean | null>(null)
  const [checkingToken, setCheckingToken] = useState(true)

  // check if we have a valid recovery session
  useEffect(() => {
    const checkRecoverySession = async () => {
      try {
        // validate user via server-side check (getUser validates the JWT
        // against the Auth server, unlike getSession which only reads local storage)
        const {
          data: { user },
          error: userError,
        } = await supabaseAuth.getUser()

        // check if we're in password recovery mode
        // only trust recovery_sent_at - don't accept any authenticated session
        if (!userError && user) {
          const isRecoverySession = !!user.recovery_sent_at

          if (isRecoverySession) {
            setTokenValid(true)
          } else {
            // we have a session but it's not a recovery session
            setTokenValid(false)
            setError('This link is for password recovery only. Please use the link from your email.')
          }
        } else {
          // no valid user, the link may have expired or been invalid
          setTokenValid(false)
          setError('Invalid or expired reset link. Please request a new one.')
        }
      } catch {
        setTokenValid(false)
        setError('Invalid reset link')
      } finally {
        setCheckingToken(false)
      }
    }

    checkRecoverySession()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    // client-side validation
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

    try {
      const { error: updateError } = await supabaseAuth.updateUser({
        password: password,
      })

      if (updateError) {
        // handle specific error cases
        if (updateError.message.includes('expired')) {
          setError('Your reset link has expired. Please request a new one.')
          setTimeout(() => navigate('/forgot-password'), 3000)
        } else {
          setError(updateError.message)
        }
        return
      }

      setSuccess(true)

      // sign out to ensure clean state
      await supabaseAuth.signOut()

      setTimeout(() => navigate('/login'), 2000)
    } catch (err) {
      setError('Failed to reset password. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <AuthNotice icon={CheckCircle} iconClassName="text-success" title="Password reset">
        <p className="text-muted-foreground">Taking you to login...</p>
      </AuthNotice>
    )
  }

  if (checkingToken) return <LoadingState fullScreen message="Checking your reset link" />

  if (tokenValid === false) {
    return (
      <AuthNotice icon={Lock} iconClassName="text-danger" title="This reset link no longer works">
        <p className="text-muted-foreground mb-6">{error}</p>
        <Button asChild>
          <Link to="/forgot-password">Request a new link</Link>
        </Button>
      </AuthNotice>
    )
  }

  return (
    <AuthLayout title="Choose a new password" back={{ to: '/login', label: 'Back to login' }}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <PasswordInput
            id="password"
            label="New password"
            autoComplete="new-password"
            className="h-11"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={loading}
          />
          {password && (
            <div className="mt-3 p-3 bg-muted/40 rounded-lg border border-border">
              <PasswordRequirements password={password} />
            </div>
          )}
        </div>
        <PasswordInput
          id="confirmPassword"
          label="Confirm new password"
          autoComplete="new-password"
          className="h-11"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          disabled={loading}
        />
        {error && <FormError>{error}</FormError>}
        <Button type="submit" loading={loading} loadingText="Resetting..." className="w-full h-11">
          Reset password
        </Button>
      </form>
    </AuthLayout>
  )
}
