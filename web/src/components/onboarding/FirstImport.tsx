import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { Spinner } from '@/components/Spinner'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { CARD, NOTICE_INSET } from '@/lib/layout'
import { SUPPORT_EMAIL, TEXT_LINK } from '@/lib/site'
import { cn } from '@/lib/utils'
import { IMPORT_STEPS, importData, type ImportProgress } from './import-data'
import { OnboardingShell } from './OnboardingGate'

const LABELS = { properties: 'Properties', bookings: 'Bookings', guests: 'Guests' }

interface FirstImportProps {
  // an owner who syncs everything again has set up long ago, so there are no steps to show
  isSetup: boolean
  onComplete: () => void
}

// the browser asks for the data part by part, so the page has to stay open
export const FirstImport = ({ isSetup, onComplete }: FirstImportProps) => {
  const [{ step, counts }, setProgress] = useState<ImportProgress>({ step: 'properties', counts: {} })
  const [hasStopped, setHasStopped] = useState(false)
  const hasStarted = useRef(false)

  const start = () => {
    setHasStopped(false)
    importData((path, options) => api.request(path, options), setProgress)
      .then(onComplete)
      .catch(() => setHasStopped(true))
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: it starts once, when the page opens
  useEffect(() => {
    if (hasStarted.current) return
    hasStarted.current = true
    start()
  }, [])

  const current = IMPORT_STEPS.indexOf(step)

  return (
    <OnboardingShell step={isSetup ? 'import' : null}>
      <div className={cn(CARD, NOTICE_INSET)}>
        {hasStopped ? (
          <>
            <h1 className="text-xl font-semibold text-foreground">The import stopped</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Some of your data hasn't arrived yet. Try again. If it stops again, reconnect OwnerRez in Settings or email{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className={TEXT_LINK}>
                {SUPPORT_EMAIL}
              </a>
              .
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Button asChild variant="outline" className="max-sm:order-last">
                <Link to="/settings?tab=integrations">Go to Settings</Link>
              </Button>
              <Button onClick={start}>Try again</Button>
            </div>
          </>
        ) : (
          <>
            <h1 className="text-xl font-semibold text-foreground">Importing from OwnerRez</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              This usually takes 2 to 5 minutes. Keep this page open until it finishes.
            </p>
            <ul className="mt-6 divide-y divide-border border-t border-border" aria-live="polite">
              {IMPORT_STEPS.map((name, i) => (
                <li
                  key={name}
                  className={cn(
                    'flex h-12 items-center gap-3 text-sm',
                    i > current ? 'text-muted-foreground' : 'font-medium text-foreground',
                  )}
                >
                  {LABELS[name]}
                  <span className="ml-auto tabular-nums">{counts[name]?.toLocaleString()}</span>
                  <span className="grid size-5 place-items-center">
                    {i < current && <Check className="size-4 text-success-fg" aria-label="Done" />}
                    {i === current && <Spinner size="control" />}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </OnboardingShell>
  )
}
