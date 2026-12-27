import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabaseAuth } from '@/lib/supabase'
import { Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AuthLayout, AuthNotice, FormError } from '@/components/auth/AuthLayout'
import { EmailField } from '@/components/auth/EmailField'
import { usePageTitle } from '@/hooks/use-page-title'

export const ForgotPassword = () => {
  usePageTitle('Reset password')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address')
      return
    }

    setLoading(true)

    try {
      const { error: resetError } = await supabaseAuth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?type=recovery`,
      })

      if (resetError) {
        if (resetError.message.includes('rate') || resetError.message.includes('limit')) {
          setError('Too many requests. Please try again in a few minutes.')
        } else {
          // always show success for security (don't reveal if email exists)
          setSuccess(true)
        }
        return
      }

      setSuccess(true)
    } catch (err) {
      setError("The email wasn't sent. Try again in a moment.")
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <AuthNotice icon={Mail} title="Check your email">
        <p className="text-muted-foreground">If an account exists for this address, we sent it a reset link:</p>
        <p className="mt-1 mb-6 font-medium text-foreground break-words">{email}</p>
        <p className="text-sm text-muted-foreground mb-6">If it isn't there, check your spam folder.</p>
        <Link to="/login" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
          Back to login
        </Link>
      </AuthNotice>
    )
  }

  return (
    <AuthLayout
      title="Reset your password"
      description="Enter your email and we'll send you a reset link."
      back={{ to: '/login', label: 'Back to login' }}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <EmailField value={email} onChange={(e) => setEmail(e.target.value)} disabled={loading} />
        {error && <FormError>{error}</FormError>}
        <Button type="submit" loading={loading} loadingText="Sending" size="lg" className="w-full">
          Send reset link
        </Button>
      </form>
    </AuthLayout>
  )
}
