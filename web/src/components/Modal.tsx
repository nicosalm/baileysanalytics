import type { ReactNode } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { dialogStyles } from '@/components/ui/dialog-styles'
import { focusDialog } from '@/lib/focus-dialog'
import { cn } from '@/lib/utils'

const SIZES = {
  md: 'sm:max-w-3xl',
  lg: 'sm:max-w-4xl',
}

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  subtitle?: string
  // buttons that stay in view under the scrolling content
  footer: ReactNode
  children: ReactNode
  size?: keyof typeof SIZES
}

// a dialog that asks for something. one that shows a record uses RecordDialog
export const Modal = ({ isOpen, onClose, title, subtitle, footer, children, size = 'lg' }: ModalProps) => (
  <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
    <DialogContent className={cn('flex max-h-[90dvh] flex-col', dialogStyles.sheet, SIZES[size])} onOpenAutoFocus={focusDialog}>
      <DialogHeader>
        <DialogTitle className="pr-10">{title}</DialogTitle>
        {subtitle && <DialogDescription>{subtitle}</DialogDescription>}
      </DialogHeader>
      <div className="-mx-4 min-h-0 flex-1 overflow-y-auto px-4 pb-1 sm:-mx-6 sm:px-6">{children}</div>
      <DialogFooter className="max-sm:rounded-b-none">{footer}</DialogFooter>
    </DialogContent>
  </Dialog>
)
