import { CircleCheckIcon, InfoIcon, CircleAlertIcon, TriangleAlertIcon } from 'lucide-react'
import { Spinner } from '@/components/Spinner'
import { Toaster as Sonner, type ToasterProps } from 'sonner'
import { useTheme } from '@/contexts/theme'

const Toaster = ({ ...props }: ToasterProps) => {
  const { resolvedTheme } = useTheme()

  return (
    <Sonner
      theme={resolvedTheme}
      className="toaster group"
      // every toast sits on the popover surface; only the icon carries the status color
      icons={{
        success: <CircleCheckIcon className="size-4 text-success" />,
        info: <InfoIcon className="size-4 text-info" />,
        warning: <TriangleAlertIcon className="size-4 text-warning" />,
        error: <CircleAlertIcon className="size-4 text-danger" />,
        loading: <Spinner size="control" className="text-muted-foreground" />,
      }}
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--border-radius': 'var(--radius)',
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
