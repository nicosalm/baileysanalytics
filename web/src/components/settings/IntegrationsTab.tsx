import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { RefreshCw, Link2 } from 'lucide-react'
import { useAuth } from '@/contexts/auth'
import { useToast } from '@/contexts/toast'
import { useSyncStatus, useWebhookHealth } from '@/hooks/use-api'
import { api } from '@/lib/api'
import { formatDateDisplay } from '@baileys/utils'
import { LoadingState } from '@/components/LoadingState'
import { ConfirmModal } from '@/components/ConfirmModal'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { SettingsSection, SettingsRow } from './SettingsSection'
import { OwnerRezLogo } from '@/components/OwnerRezLogo'

const formatAgo = (hours: number) => {
  if (hours < 1) return 'less than an hour ago'
  if (hours < 48) return `${Math.round(hours)} ${Math.round(hours) === 1 ? 'hour' : 'hours'} ago`
  return `${Math.round(hours / 24)} days ago`
}

const QUIET_AFTER_HOURS = 24
const BROKEN_AFTER_HOURS = 72

// when the last update came in, with a badge only when they seem to have stopped
const LastUpdate = ({ hours }: { hours: number | null }) => {
  if (hours === null) return <>No updates yet</>
  return (
    <>
      {hours >= BROKEN_AFTER_HOURS ? (
        <Badge variant="danger">Not working</Badge>
      ) : (
        hours >= QUIET_AFTER_HOURS && <Badge variant="warning">No updates today</Badge>
      )}
      Last update {formatAgo(hours)}
    </>
  )
}

export const IntegrationsTab = () => {
  const { state, refreshUser } = useAuth()
  const { addToast } = useToast()
  const navigate = useNavigate()
  const [disconnectModalOpen, setDisconnectModalOpen] = useState(false)
  const [isDisconnecting, setIsDisconnecting] = useState(false)

  const { data: syncStatus, isLoading, mutate } = useSyncStatus()
  const { data: webhookHealth, error: webhookHealthError } = useWebhookHealth()

  if (state.status === 'loading' || isLoading) {
    return <LoadingState />
  }

  if (state.status !== 'authenticated') {
    return null
  }

  const isConnected = state.user.hasOwnerRezConnection

  const handleConnect = async () => {
    try {
      const result = await api.initiateOAuth()
      if (result.success) {
        window.location.href = result.data.authUrl
      } else {
        addToast('error', "OwnerRez didn't open. Try again in a moment.")
      }
    } catch {
      addToast('error', "OwnerRez didn't open. Try again in a moment.")
    }
  }

  const handleDisconnect = async () => {
    setIsDisconnecting(true)
    try {
      const result = await api.disconnectOwnerRez()
      if (result.success) {
        addToast('success', 'OwnerRez disconnected')
        await refreshUser()
        mutate()
      } else {
        addToast('error', "OwnerRez wasn't disconnected. Try again in a moment.")
      }
    } catch {
      addToast('error', "OwnerRez wasn't disconnected. Try again in a moment.")
    } finally {
      setIsDisconnecting(false)
      setDisconnectModalOpen(false)
    }
  }

  const handleResync = async () => {
    try {
      const result = await api.request('/sync/reset', { method: 'POST' })
      if (result.success) {
        navigate('/dashboard/overview?sync=again')
      } else {
        addToast('error', "The sync didn't start. Try again in a moment.")
      }
    } catch {
      addToast('error', "The sync didn't start. Try again in a moment.")
    }
  }

  const lastSync = syncStatus?.lastBookingSync ?? syncStatus?.lastPropertySync

  return (
    <div className="space-y-6">
      <SettingsSection
        title={<OwnerRezLogo className="-my-2 -ml-1.5" />}
        description="Your properties, bookings, guests, and inquiries update automatically from OwnerRez."
        action={
          isConnected ? (
            <Button variant="ghost" size="sm" onClick={() => setDisconnectModalOpen(true)} className="text-muted-foreground">
              Disconnect
            </Button>
          ) : (
            <Button onClick={handleConnect}>
              <Link2 className="size-4" />
              Connect
            </Button>
          )
        }
      >
        {isConnected && syncStatus && (
          <>
            <SettingsRow label="Automatic updates">
              {webhookHealth ? <LastUpdate hours={webhookHealth.lastWebhookHoursAgo} /> : webhookHealthError && "This didn't load"}
            </SettingsRow>
            <SettingsRow label="Imported">
              <span className="tabular-nums">
                {syncStatus.propertyCount.toLocaleString()} properties, {syncStatus.bookingCount.toLocaleString()} bookings,{' '}
                {syncStatus.guestCount.toLocaleString()} guests
              </span>
            </SettingsRow>
            <SettingsRow label="Last full sync">
              {lastSync && <span className="text-muted-foreground font-normal">{formatDateDisplay(lastSync)}</span>}
              <Button variant="outline" size="sm" onClick={handleResync}>
                <RefreshCw className="size-3.5" />
                Sync all data
              </Button>
            </SettingsRow>
            <p className="pt-3 text-xs text-muted-foreground">
              OwnerRez does not share the fees guests pay to platforms, so we estimate them. We use 8% for Vrbo. For Airbnb, we use 14.2%
              for bookings made before October 27, 2025, and 0% for later bookings.
            </p>
          </>
        )}
      </SettingsSection>

      <ConfirmModal
        isOpen={disconnectModalOpen}
        onClose={() => setDisconnectModalOpen(false)}
        onConfirm={handleDisconnect}
        title="Disconnect OwnerRez?"
        message="Your data will stay in Baileys, but it will not update until you reconnect."
        confirmText="Disconnect"
        isLoading={isDisconnecting}
      />
    </div>
  )
}
