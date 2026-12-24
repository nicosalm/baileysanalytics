import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/auth'
import { useToast } from '@/contexts/toast'
import { Button } from '@/components/ui/button'

// Supabase accepts one confirmation email per address each minute
const COOLDOWN_SECONDS = 60

export const ResendConfirmation = ({ email, justSent = false }: { email: string; justSent?: boolean }) => {
  const { resendConfirmation } = useAuth()
  const { addToast } = useToast()
  const [secondsLeft, setSecondsLeft] = useState(justSent ? COOLDOWN_SECONDS : 0)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (secondsLeft === 0) return
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [secondsLeft])

  const handleResend = async () => {
    setSending(true)
    const sent = await resendConfirmation(email)
    setSending(false)
    if (sent) {
      setSecondsLeft(COOLDOWN_SECONDS)
      addToast('success', 'Confirmation email sent')
    } else {
      addToast('error', 'Could not send the email. Try again in a minute.')
    }
  }

  return (
    <Button type="button" variant="outline" size="sm" onClick={handleResend} disabled={secondsLeft > 0} loading={sending}>
      {secondsLeft > 0 ? `Resend email in ${secondsLeft}s` : 'Resend email'}
    </Button>
  )
}
