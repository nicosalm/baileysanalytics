import { useState } from 'react'
import { Info } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

// a tooltip alone never opens on a touch screen, so a tap opens this one too
export const InfoTip = ({ label, children }: { label: string; children: React.ReactNode }) => {
  const [open, setOpen] = useState(false)

  return (
    <TooltipProvider>
      <Tooltip open={open} onOpenChange={setOpen}>
        <TooltipTrigger
          type="button"
          aria-label={label}
          className="relative z-10 cursor-help rounded-full after:absolute after:-inset-2.5"
          onClick={(e) => {
            e.preventDefault()
            setOpen(true)
          }}
        >
          <Info className="size-3.5" aria-hidden />
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs">
          {children}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
