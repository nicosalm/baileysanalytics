import type { ReactNode } from 'react'
import { XIcon } from 'lucide-react'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { dialogStyles } from '@/components/ui/dialog-styles'
import { focusDialog } from '@/lib/focus-dialog'
import { CARD_INSET, CARD_X } from '@/lib/layout'
import { cn } from '@/lib/utils'

const NAVY = 'dark on-harbor bg-harbor text-foreground'

const SIZES = {
  md: 'sm:max-w-2xl',
  lg: 'sm:max-w-4xl',
}

interface RecordDialogProps {
  onClose: () => void
  title: string
  subtitle?: ReactNode
  // a link beside the subtitle, such as the same record in OwnerRez
  action?: ReactNode
  // the figures the record opens with. they scroll away with the content, and the title stays
  lead?: ReactNode
  // one height for a dialog with tabs, so choosing a tab doesn't resize it
  isTabbed?: boolean
  children: ReactNode
  size?: keyof typeof SIZES
}

// a property, guest, booking or period. it opens on the brand navy like the Overview, with the name and main figures
export const RecordDialog = ({ onClose, title, subtitle, action, lead, isTabbed = false, children, size = 'lg' }: RecordDialogProps) => (
  <Dialog open onOpenChange={(open) => !open && onClose()}>
    <DialogContent
      showCloseButton={false}
      className={cn(
        'flex max-h-[90dvh] flex-col gap-0 overflow-hidden border-0 p-0 sm:p-0',
        dialogStyles.sheet,
        isTabbed && 'h-[min(90dvh,50rem)]',
        SIZES[size],
      )}
      onOpenAutoFocus={focusDialog}
    >
      {/* the one pixel overlap keeps a seam from showing in the navy at fractional heights */}
      <DialogHeader className={cn(NAVY, CARD_X, 'relative z-10 -mb-px pt-4 pb-4 sm:pt-5')}>
        <div className="flex items-start justify-between gap-4">
          <DialogTitle className="text-2xl">{title}</DialogTitle>
          <DialogClose className={cn(dialogStyles.close, '-mr-2')}>
            <XIcon aria-hidden />
            <span className="sr-only">Close</span>
          </DialogClose>
        </div>
        {(subtitle || action) && (
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
            {subtitle ? <DialogDescription>{subtitle}</DialogDescription> : <span />}
            {action}
          </div>
        )}
      </DialogHeader>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-none bg-background">
        {lead && <div className={cn(NAVY, 'pb-2')}>{lead}</div>}
        <div className={CARD_INSET}>{children}</div>
      </div>
    </DialogContent>
  </Dialog>
)
